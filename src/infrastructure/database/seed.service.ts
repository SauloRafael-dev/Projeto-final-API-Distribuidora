import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import {
  MOVIMENTO_REPOSITORY,
  type MovimentoRepository,
  PRODUTO_REPOSITORY,
  type ProdutoRepository,
  USUARIO_REPOSITORY,
  type UsuarioRepository,
} from '../../domain/repositories/distribuidora.repository.js';

@Injectable()
export class SeedService implements OnModuleInit {
  constructor(
    @Inject(USUARIO_REPOSITORY) private readonly usuarios: UsuarioRepository,
    @Inject(PRODUTO_REPOSITORY) private readonly produtos: ProdutoRepository,
    @Inject(MOVIMENTO_REPOSITORY) private readonly movimentos: MovimentoRepository,
  ) {}

  async onModuleInit(): Promise<void> {
    const usuariosExistentes = await this.usuarios.listar();
    if (usuariosExistentes.length === 0) {
      await this.usuarios.salvarTodos([
        { nome: 'Ana', token: 'token-vendedor', perfil: 'VENDEDOR', depositos: ['A', 'B'] },
        { nome: 'Bruno', token: 'token-vendedor2', perfil: 'VENDEDOR', depositos: ['A', 'B'] },
        { nome: 'Carlos', token: 'token-estoquista', perfil: 'ESTOQUISTA', depositos: ['A'] },
        { nome: 'Diana', token: 'token-expedicao', perfil: 'EXPEDICAO', depositos: ['A', 'B'] },
        { nome: 'Elisa', token: 'token-supervisor', perfil: 'SUPERVISOR', depositos: ['A', 'B'] },
      ]);
    }

    const produtosExistentes = await this.produtos.listar();
    let p1 = produtosExistentes[0];
    let p2 = produtosExistentes[1];

    if (produtosExistentes.length === 0) {
      p1 = await this.produtos.criar({
        nome: 'Caixa de parafusos',
        descricao: 'Caixa com 100 parafusos sextavados 1/4',
        ativo: true,
      });
      p2 = await this.produtos.criar({
        nome: 'Furadeira de impacto',
        descricao: 'Furadeira profissional 750W 220V',
        ativo: true,
      });
    }

    const totalMovimentos = await this.movimentos.contar();
    if (totalMovimentos === 0 && p1 && p2) {
      const estoqueInicial: [number, string, number][] = [
        [p1.id, 'A', 6],
        [p1.id, 'B', 3],
        [p2.id, 'A', 5],
        [p2.id, 'B', 5],
      ];

      for (const [produtoId, depositoId, quantidade] of estoqueInicial) {
        await this.movimentos.registrar({
          tipo: 'ENTRADA',
          produtoId,
          depositoId,
          quantidade,
          origemTipo: 'SEED',
          origemId: 0,
          usuarioId: null,
          data: new Date().toISOString(),
        });
      }
    }
  }
}
