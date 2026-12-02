import { Inject, Injectable } from '@nestjs/common';
import type { Produto } from '../../domain/entities.js';
import { ConflitoError, DadosInvalidosError, NaoEncontradoError } from '../../domain/errors.js';
import {
  MOVIMENTO_REPOSITORY,
  type MovimentoRepository,
  PRODUTO_REPOSITORY,
  type ProdutoRepository,
} from '../../domain/repositories/distribuidora.repository.js';

@Injectable()
export class ProdutoService {
  constructor(
    @Inject(PRODUTO_REPOSITORY) private readonly repo: ProdutoRepository,
    @Inject(MOVIMENTO_REPOSITORY) private readonly movimentos: MovimentoRepository,
  ) {}

  async criar(dados: { nome: string; descricao?: string }): Promise<Produto> {
    if (!dados.nome?.trim()) {
      throw new DadosInvalidosError('Nome do produto é obrigatório');
    }
    return this.repo.criar({
      nome: dados.nome.trim(),
      descricao: dados.descricao?.trim(),
      ativo: true,
    });
  }

  async listar(): Promise<Produto[]> {
    return this.repo.listar();
  }

  async buscarPorId(id: number): Promise<Produto> {
    const produto = await this.repo.buscarPorId(id);
    if (!produto) {
      throw new NaoEncontradoError(`Produto ${id} não encontrado`);
    }
    return produto;
  }

  async atualizar(id: number, dados: { nome?: string; descricao?: string; ativo?: boolean }): Promise<Produto> {
    await this.buscarPorId(id);
    if (dados.nome !== undefined && !dados.nome.trim()) {
      throw new DadosInvalidosError('Nome do produto não pode ser vazio');
    }
    return this.repo.atualizar(id, {
      ...(dados.nome !== undefined ? { nome: dados.nome.trim() } : {}),
      ...(dados.descricao !== undefined ? { descricao: dados.descricao.trim() } : {}),
      ...(dados.ativo !== undefined ? { ativo: dados.ativo } : {}),
    });
  }

  async remover(id: number): Promise<void> {
    await this.buscarPorId(id);
    const movs = await this.movimentos.listarFiltrado(['A', 'B'], { produtoId: id });
    if (movs.length > 0) {
      throw new ConflitoError('Não é possível excluir produto que já possui movimentações de estoque');
    }
    await this.repo.remover(id);
  }
}
