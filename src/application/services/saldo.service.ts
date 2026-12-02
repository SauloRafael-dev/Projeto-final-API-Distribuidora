import { Inject, Injectable } from '@nestjs/common';
import { exigirAcessoAoDeposito } from '../../domain/acesso.js';
import type { Saldo, Usuario } from '../../domain/entities.js';
import { NaoEncontradoError } from '../../domain/errors.js';
import {
  MOVIMENTO_REPOSITORY,
  type MovimentoRepository,
  PRODUTO_REPOSITORY,
  type ProdutoRepository,
} from '../../domain/repositories/distribuidora.repository.js';

@Injectable()
export class SaldoService {
  constructor(
    @Inject(MOVIMENTO_REPOSITORY) private readonly movimentos: MovimentoRepository,
    @Inject(PRODUTO_REPOSITORY) private readonly produtos: ProdutoRepository,
  ) {}

  async calcular(produtoId: number, depositoId: string): Promise<Saldo> {
    const lista = await this.movimentos.listarPorProdutoEDeposito(produtoId, depositoId);
    let fisico = 0;
    let reservado = 0;

    for (const m of lista) {
      switch (m.tipo) {
        case 'ENTRADA':
        case 'AJUSTE':
          fisico += m.quantidade;
          break;
        case 'RESERVA':
          reservado += m.quantidade;
          break;
        case 'LIBERACAO':
          reservado -= m.quantidade;
          break;
        case 'SAIDA':
          fisico -= m.quantidade;
          reservado -= m.quantidade;
          break;
      }
    }

    return { produtoId, depositoId, fisico, reservado, disponivel: fisico - reservado };
  }

  async porProduto(produtoId: number, usuario: Usuario): Promise<Saldo[]> {
    await this.exigirProduto(produtoId);
    const saldos: Saldo[] = [];
    for (const depositoId of usuario.depositos) {
      saldos.push(await this.calcular(produtoId, depositoId));
    }
    return saldos;
  }

  async porDeposito(depositoId: string, usuario: Usuario): Promise<Saldo[]> {
    exigirAcessoAoDeposito(usuario, depositoId);
    const todosProdutos = await this.produtos.listar();
    const saldos: Saldo[] = [];
    for (const p of todosProdutos) {
      saldos.push(await this.calcular(p.id, depositoId));
    }
    return saldos;
  }

  async exigirProduto(produtoId: number): Promise<void> {
    const produto = await this.produtos.buscarPorId(produtoId);
    if (!produto) {
      throw new NaoEncontradoError(`Produto ${produtoId} não encontrado`);
    }
  }
}
