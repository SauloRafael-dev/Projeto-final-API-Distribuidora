import { Inject, Injectable } from '@nestjs/common';
import { exigirAcessoAoDeposito } from '../../domain/acesso.js';
import type { LinhaRemessa, Remessa, Usuario } from '../../domain/entities.js';
import { ConflitoError, NaoEncontradoError, RegraNegocioError } from '../../domain/errors.js';
import {
  PEDIDO_REPOSITORY,
  type PedidoRepository,
  REMESSA_REPOSITORY,
  type RemessaRepository,
} from '../../domain/repositories/distribuidora.repository.js';
import { MovimentoService } from './movimento.service.js';
import { PedidoService } from './pedido.service.js';

export interface NovaRemessa {
  identificacao: string;
  pedidoId: number;
  itens: LinhaRemessa[];
}

@Injectable()
export class RemessaService {
  constructor(
    @Inject(REMESSA_REPOSITORY) private readonly repo: RemessaRepository,
    @Inject(PEDIDO_REPOSITORY) private readonly pedidoRepo: PedidoRepository,
    private readonly pedidos: PedidoService,
    private readonly movimentos: MovimentoService,
  ) {}

  async confirmar(usuario: Usuario, dados: NovaRemessa): Promise<{ remessa: Remessa; repetida: boolean }> {
    const existente = await this.repo.buscarPorIdentificacao(dados.identificacao);

    if (existente) {
      if (this.assinatura(existente) !== this.assinatura(dados)) {
        throw new ConflitoError('Identificação já usada em uma remessa com dados diferentes');
      }
      return { remessa: existente, repetida: true };
    }

    const pedido = await this.pedidos.obter(dados.pedidoId);
    const totais = this.agruparLinhas(usuario, dados.itens);

    for (const linha of totais) {
      const item = pedido.itens.find((i) => i.id === linha.itemId);
      if (!item) {
        throw new NaoEncontradoError(`Item ${linha.itemId} não encontrado no pedido ${pedido.id}`);
      }

      const alocacao = item.alocacoes.find((a) => a.depositoId === linha.depositoId);
      if (!alocacao) {
        throw new RegraNegocioError('Não há reserva deste item no depósito informado');
      }

      const prontoParaSair = alocacao.separada - alocacao.expedida;
      if (linha.quantidade > prontoParaSair) {
        throw new RegraNegocioError(
          `Só há ${prontoParaSair} unidade(s) separada(s) para expedir do item ${linha.itemId}`,
        );
      }
    }

    const remessa = await this.repo.criar({
      identificacao: dados.identificacao,
      pedidoId: pedido.id,
      itens: dados.itens.map((l) => ({ ...l })),
      confirmadaPor: usuario.id,
      criadaEm: new Date().toISOString(),
    });

    for (const linha of totais) {
      const item = pedido.itens.find((i) => i.id === linha.itemId)!;
      const alocacao = item.alocacoes.find((a) => a.depositoId === linha.depositoId)!;
      alocacao.expedida += linha.quantidade;

      await this.movimentos.registrar({
        tipo: 'SAIDA',
        produtoId: item.produtoId,
        depositoId: linha.depositoId,
        quantidade: linha.quantidade,
        origemTipo: 'REMESSA',
        origemId: remessa.id,
        usuarioId: usuario.id,
      });
    }

    await this.pedidoRepo.atualizar(pedido);

    return { remessa, repetida: false };
  }

  private agruparLinhas(usuario: Usuario, linhas: LinhaRemessa[]): LinhaRemessa[] {
    const agrupadas = new Map<string, LinhaRemessa>();

    for (const linha of linhas) {
      exigirAcessoAoDeposito(usuario, linha.depositoId);

      const chave = `${linha.itemId}|${linha.depositoId}`;
      const atual = agrupadas.get(chave);
      agrupadas.set(chave, {
        ...linha,
        quantidade: (atual?.quantidade ?? 0) + linha.quantidade,
      });
    }

    return [...agrupadas.values()];
  }

  private assinatura(remessa: NovaRemessa): string {
    const itens = remessa.itens
      .map((l) => `${l.itemId}|${l.depositoId}|${l.quantidade}`)
      .sort();
    return JSON.stringify({ pedidoId: remessa.pedidoId, itens });
  }
}
