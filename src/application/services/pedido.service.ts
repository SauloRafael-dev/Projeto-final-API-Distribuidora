import { Inject, Injectable } from '@nestjs/common';
import { exigirAcessoAoDeposito } from '../../domain/acesso.js';
import type { Alocacao, ItemPedido, Pedido, Usuario } from '../../domain/entities.js';
import { ConflitoError, NaoEncontradoError, RegraNegocioError } from '../../domain/errors.js';
import { quantidadePendente, reservaAtiva } from '../../domain/pedido.js';
import {
  PEDIDO_REPOSITORY,
  type PedidoRepository,
} from '../../domain/repositories/distribuidora.repository.js';
import { MovimentoService } from './movimento.service.js';
import { SaldoService } from './saldo.service.js';

export interface NovoPedido {
  aceitaParcial: boolean;
  itens: { produtoId: number; quantidade: number; depositoId?: string }[];
}

export interface NovaSeparacao {
  itemId: number;
  depositoId: string;
  quantidade: number;
}

@Injectable()
export class PedidoService {
  private filaOperacoes: Promise<unknown> = Promise.resolve();

  constructor(
    @Inject(PEDIDO_REPOSITORY) private readonly repo: PedidoRepository,
    private readonly saldos: SaldoService,
    private readonly movimentos: MovimentoService,
  ) {}

  private serializar<T>(fn: () => Promise<T>): Promise<T> {
    const proxima = this.filaOperacoes.then(fn, fn);
    this.filaOperacoes = proxima.then(
      () => undefined,
      () => undefined,
    );
    return proxima;
  }

  async criar(usuario: Usuario, dados: NovoPedido): Promise<Pedido> {
    return this.serializar(async () => {
      const disponivel = new Map<string, number>();
      const chave = (produtoId: number, depositoId: string) => `${produtoId}|${depositoId}`;

      const disponivelAgora = async (produtoId: number, depositoId: string) => {
        const k = chave(produtoId, depositoId);
        if (!disponivel.has(k)) {
          const s = await this.saldos.calcular(produtoId, depositoId);
          disponivel.set(k, s.disponivel);
        }
        return disponivel.get(k)!;
      };

      const itens: Omit<ItemPedido, 'id'>[] = [];

      for (const entrada of dados.itens) {
        await this.saldos.exigirProduto(entrada.produtoId);
        if (entrada.depositoId) exigirAcessoAoDeposito(usuario, entrada.depositoId);

        const ordem = this.ordenarDepositos(usuario.depositos, entrada.depositoId);
        const alocacoes: Alocacao[] = [];
        let falta = entrada.quantidade;

        if (dados.aceitaParcial) {
          // RN3: aceitando parcial, reserva o que houver, completando entre os depósitos.
          for (const depositoId of ordem) {
            if (falta === 0) break;

            const saldoDisp = await disponivelAgora(entrada.produtoId, depositoId);
            const reservavel = Math.min(falta, Math.max(saldoDisp, 0));
            if (reservavel === 0) continue;

            disponivel.set(chave(entrada.produtoId, depositoId), saldoDisp - reservavel);
            alocacoes.push({ depositoId, reservada: reservavel, separada: 0, expedida: 0, liberada: 0 });
            falta -= reservavel;
          }
        } else {
          // RN2/RN3: sem aceitar parcial, o item é atendido por inteiro em um único depósito.
          for (const depositoId of ordem) {
            const saldoDisp = await disponivelAgora(entrada.produtoId, depositoId);
            if (saldoDisp < entrada.quantidade) continue;

            disponivel.set(chave(entrada.produtoId, depositoId), saldoDisp - entrada.quantidade);
            alocacoes.push({
              depositoId,
              reservada: entrada.quantidade,
              separada: 0,
              expedida: 0,
              liberada: 0,
            });
            falta = 0;
            break;
          }
        }

        if (falta > 0 && !dados.aceitaParcial) {
          throw new ConflitoError(
            `Estoque disponível insuficiente para o produto ${entrada.produtoId}`,
          );
        }

        itens.push({
          produtoId: entrada.produtoId,
          quantidade: entrada.quantidade,
          cancelado: false,
          alocacoes,
        });
      }

      if (itens.every((item) => item.alocacoes.length === 0)) {
        throw new ConflitoError('Nenhum item do pedido tem estoque disponível');
      }

      const pedido = await this.repo.criar({
        vendedorId: usuario.id,
        aceitaParcial: dados.aceitaParcial,
        itens: itens as ItemPedido[],
        criadoEm: new Date().toISOString(),
      });

      for (const item of pedido.itens) {
        for (const alocacao of item.alocacoes) {
          await this.movimentos.registrar({
            tipo: 'RESERVA',
            produtoId: item.produtoId,
            depositoId: alocacao.depositoId,
            quantidade: alocacao.reservada,
            origemTipo: 'PEDIDO',
            origemId: pedido.id,
            usuarioId: usuario.id,
          });
        }
      }

      return pedido;
    });
  }

  async buscar(usuario: Usuario, pedidoId: number): Promise<Pedido> {
    const pedido = await this.obter(pedidoId);
    const ehDono = pedido.vendedorId === usuario.id;

    if (!ehDono && usuario.perfil !== 'SUPERVISOR') {
      throw new NaoEncontradoError(`Pedido ${pedidoId} não encontrado`);
    }

    return pedido;
  }

  async separar(usuario: Usuario, pedidoId: number, dados: NovaSeparacao): Promise<Pedido> {
    return this.serializar(async () => {
      exigirAcessoAoDeposito(usuario, dados.depositoId);

      const pedido = await this.obter(pedidoId);
      const item = this.obterItem(pedido, dados.itemId);
      const alocacao = item.alocacoes.find((a) => a.depositoId === dados.depositoId);

      if (!alocacao) {
        throw new RegraNegocioError('Não há reserva deste item no depósito informado');
      }

      const separavel = alocacao.reservada - alocacao.liberada - alocacao.separada;
      if (dados.quantidade > separavel) {
        throw new RegraNegocioError(
          `Só é possível separar mais ${separavel} unidade(s) deste item neste depósito`,
        );
      }

      alocacao.separada += dados.quantidade;
      await this.repo.registrarSeparacao({
        pedidoId: pedido.id,
        itemId: item.id,
        depositoId: dados.depositoId,
        quantidade: dados.quantidade,
        estoquistaId: usuario.id,
        criadaEm: new Date().toISOString(),
      });

      return this.repo.atualizar(pedido);
    });
  }

  async cancelarItem(usuario: Usuario, pedidoId: number, itemId: number): Promise<Pedido> {
    return this.serializar(async () => {
      const pedido = await this.buscar(usuario, pedidoId);
      const item = this.obterItem(pedido, itemId);

      if (item.cancelado) {
        throw new ConflitoError('Item já cancelado');
      }

      const liberavel = item.alocacoes.reduce((total, a) => total + reservaAtiva(a), 0);
      if (liberavel === 0 && quantidadePendente(item) === 0) {
        throw new ConflitoError('Item já enviado: não há quantidade a cancelar');
      }

      for (const alocacao of item.alocacoes) {
        const quantidade = reservaAtiva(alocacao);
        if (quantidade === 0) continue;

        alocacao.liberada += quantidade;
        alocacao.separada = Math.min(alocacao.separada, alocacao.reservada - alocacao.liberada);

        await this.movimentos.registrar({
          tipo: 'LIBERACAO',
          produtoId: item.produtoId,
          depositoId: alocacao.depositoId,
          quantidade,
          origemTipo: 'PEDIDO',
          origemId: pedido.id,
          usuarioId: usuario.id,
        });
      }

      item.cancelado = true;
      return this.repo.atualizar(pedido);
    });
  }

  async obter(pedidoId: number): Promise<Pedido> {
    const pedido = await this.repo.buscarPorId(pedidoId);
    if (!pedido) throw new NaoEncontradoError(`Pedido ${pedidoId} não encontrado`);
    return pedido;
  }

  private obterItem(pedido: Pedido, itemId: number): ItemPedido {
    const item = pedido.itens.find((i) => i.id === itemId);
    if (!item) throw new NaoEncontradoError(`Item ${itemId} não encontrado no pedido ${pedido.id}`);
    return item;
  }

  private ordenarDepositos(depositos: string[], preferido?: string): string[] {
    if (!preferido) return depositos;
    return [preferido, ...depositos.filter((d) => d !== preferido)];
  }
}
