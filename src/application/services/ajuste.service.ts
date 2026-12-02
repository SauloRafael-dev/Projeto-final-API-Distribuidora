import { Inject, Injectable } from '@nestjs/common';
import { exigirAcessoAoDeposito } from '../../domain/acesso.js';
import type { Ajuste, Usuario } from '../../domain/entities.js';
import { DadosInvalidosError, RegraNegocioError } from '../../domain/errors.js';
import {
  AJUSTE_REPOSITORY,
  type AjusteRepository,
} from '../../domain/repositories/distribuidora.repository.js';
import { MovimentoService } from './movimento.service.js';
import { SaldoService } from './saldo.service.js';

export interface NovoAjuste {
  produtoId: number;
  depositoId: string;
  quantidade: number;
  motivo: string;
}

@Injectable()
export class AjusteService {
  constructor(
    @Inject(AJUSTE_REPOSITORY) private readonly repo: AjusteRepository,
    private readonly saldos: SaldoService,
    private readonly movimentos: MovimentoService,
  ) {}

  async registrar(usuario: Usuario, dados: NovoAjuste): Promise<Ajuste> {
    exigirAcessoAoDeposito(usuario, dados.depositoId);
    await this.saldos.exigirProduto(dados.produtoId);

    if (!dados.motivo?.trim()) {
      throw new DadosInvalidosError('Motivo é obrigatório');
    }
    if (!Number.isInteger(dados.quantidade) || dados.quantidade === 0) {
      throw new DadosInvalidosError('A quantidade do ajuste deve ser um inteiro diferente de zero');
    }

    const saldo = await this.saldos.calcular(dados.produtoId, dados.depositoId);
    if (saldo.fisico + dados.quantidade < saldo.reservado) {
      throw new RegraNegocioError('O ajuste deixaria o saldo físico abaixo do reservado');
    }

    const ajuste = await this.repo.criar({
      produtoId: dados.produtoId,
      depositoId: dados.depositoId,
      quantidade: dados.quantidade,
      motivo: dados.motivo.trim(),
      autorId: usuario.id,
      criadoEm: new Date().toISOString(),
    });

    await this.movimentos.registrar({
      tipo: 'AJUSTE',
      produtoId: ajuste.produtoId,
      depositoId: ajuste.depositoId,
      quantidade: ajuste.quantidade,
      origemTipo: 'AJUSTE',
      origemId: ajuste.id,
      usuarioId: usuario.id,
    });

    return ajuste;
  }
}
