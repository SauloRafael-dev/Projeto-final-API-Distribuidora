import { Inject, Injectable } from '@nestjs/common';
import { exigirAcessoAoDeposito } from '../../domain/acesso.js';
import type { Movimento, Usuario } from '../../domain/entities.js';
import {
  MOVIMENTO_REPOSITORY,
  type MovimentoRepository,
} from '../../domain/repositories/distribuidora.repository.js';

export type NovoMovimento = Omit<Movimento, 'id' | 'data'>;

@Injectable()
export class MovimentoService {
  constructor(
    @Inject(MOVIMENTO_REPOSITORY)
    private readonly repo: MovimentoRepository,
  ) {}

  async registrar(dados: NovoMovimento): Promise<Movimento> {
    return this.repo.registrar({
      ...dados,
      data: new Date().toISOString(),
    });
  }

  async listar(usuario: Usuario, filtros: { produtoId?: number; depositoId?: string }): Promise<Movimento[]> {
    if (filtros.depositoId) exigirAcessoAoDeposito(usuario, filtros.depositoId);
    return this.repo.listarFiltrado(usuario.depositos, filtros);
  }
}
