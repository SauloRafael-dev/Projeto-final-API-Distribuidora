import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import type {
  Ajuste,
  Movimento,
  Pedido,
  Produto,
  Remessa,
  Separacao,
  Usuario,
} from '../../../domain/entities.js';
import type {
  AjusteRepository,
  MovimentoRepository,
  PedidoRepository,
  ProdutoRepository,
  RemessaRepository,
  UsuarioRepository,
} from '../../../domain/repositories/distribuidora.repository.js';
import { AjusteEntity } from '../entities/ajuste.entity.js';
import { MovimentoEntity } from '../entities/movimento.entity.js';
import { PedidoEntity, SeparacaoEntity } from '../entities/pedido.entity.js';
import { ProdutoEntity } from '../entities/produto.entity.js';
import { RemessaEntity } from '../entities/remessa.entity.js';
import { UsuarioEntity } from '../entities/usuario.entity.js';
import { DatabaseMapper } from '../mappers/database.mapper.js';

@Injectable()
export class TypeOrmUsuarioRepository implements UsuarioRepository {
  constructor(
    @InjectRepository(UsuarioEntity)
    private readonly repo: Repository<UsuarioEntity>,
  ) {}

  async buscarPorToken(token: string): Promise<Usuario | null> {
    const encontrado = await this.repo.findOneBy({ token });
    return encontrado ? DatabaseMapper.usuarioParaDominio(encontrado) : null;
  }

  async listar(): Promise<Usuario[]> {
    const todos = await this.repo.find();
    return todos.map(DatabaseMapper.usuarioParaDominio);
  }

  async salvarTodos(usuarios: Omit<Usuario, 'id'>[]): Promise<void> {
    await this.repo.save(this.repo.create(usuarios));
  }
}

@Injectable()
export class TypeOrmProdutoRepository implements ProdutoRepository {
  constructor(
    @InjectRepository(ProdutoEntity)
    private readonly repo: Repository<ProdutoEntity>,
  ) {}

  async criar(dados: Omit<Produto, 'id'>): Promise<Produto> {
    const salvo = await this.repo.save(this.repo.create(dados));
    return DatabaseMapper.produtoParaDominio(salvo);
  }

  async listar(): Promise<Produto[]> {
    const todos = await this.repo.find();
    return todos.map(DatabaseMapper.produtoParaDominio);
  }

  async buscarPorId(id: number): Promise<Produto | null> {
    const encontrado = await this.repo.findOneBy({ id });
    return encontrado ? DatabaseMapper.produtoParaDominio(encontrado) : null;
  }

  async atualizar(id: number, dados: Partial<Omit<Produto, 'id'>>): Promise<Produto> {
    await this.repo.update(id, dados);
    const atualizado = await this.repo.findOneByOrFail({ id });
    return DatabaseMapper.produtoParaDominio(atualizado);
  }

  async remover(id: number): Promise<void> {
    await this.repo.delete(id);
  }
}

@Injectable()
export class TypeOrmMovimentoRepository implements MovimentoRepository {
  constructor(
    @InjectRepository(MovimentoEntity)
    private readonly repo: Repository<MovimentoEntity>,
  ) {}

  async registrar(dados: Omit<Movimento, 'id'>): Promise<Movimento> {
    const salvo = await this.repo.save(this.repo.create(dados));
    return DatabaseMapper.movimentoParaDominio(salvo);
  }

  async listarPorProdutoEDeposito(produtoId: number, depositoId: string): Promise<Movimento[]> {
    const lista = await this.repo.find({
      where: { produtoId, depositoId },
      order: { id: 'ASC' },
    });
    return lista.map(DatabaseMapper.movimentoParaDominio);
  }

  async listarFiltrado(
    depositosPermitidos: string[],
    filtros: { produtoId?: number; depositoId?: string },
  ): Promise<Movimento[]> {
    if (depositosPermitidos.length === 0) return [];
    const where: Record<string, unknown> = {
      depositoId: filtros.depositoId ? filtros.depositoId : In(depositosPermitidos),
    };
    if (filtros.produtoId !== undefined) {
      where.produtoId = filtros.produtoId;
    }
    const lista = await this.repo.find({ where, order: { id: 'ASC' } });
    return lista.map(DatabaseMapper.movimentoParaDominio);
  }

  async contar(): Promise<number> {
    return this.repo.count();
  }
}

@Injectable()
export class TypeOrmPedidoRepository implements PedidoRepository {
  constructor(
    @InjectRepository(PedidoEntity)
    private readonly repo: Repository<PedidoEntity>,
    @InjectRepository(SeparacaoEntity)
    private readonly sepRepo: Repository<SeparacaoEntity>,
  ) {}

  async criar(dados: Omit<Pedido, 'id'>): Promise<Pedido> {
    const entity = DatabaseMapper.pedidoParaPersistencia(dados);
    const salvo = await this.repo.save(entity);
    const completo = await this.repo.findOneByOrFail({ id: salvo.id });
    return DatabaseMapper.pedidoParaDominio(completo);
  }

  async buscarPorId(id: number): Promise<Pedido | null> {
    const encontrado = await this.repo.findOneBy({ id });
    return encontrado ? DatabaseMapper.pedidoParaDominio(encontrado) : null;
  }

  async atualizar(pedido: Pedido): Promise<Pedido> {
    const entity = DatabaseMapper.pedidoParaPersistencia(pedido);
    await this.repo.save(entity);
    const atualizado = await this.repo.findOneByOrFail({ id: pedido.id });
    return DatabaseMapper.pedidoParaDominio(atualizado);
  }

  async registrarSeparacao(dados: Omit<Separacao, 'id'>): Promise<Separacao> {
    const salvo = await this.sepRepo.save(this.sepRepo.create(dados));
    return DatabaseMapper.separacaoParaDominio(salvo);
  }
}

@Injectable()
export class TypeOrmRemessaRepository implements RemessaRepository {
  constructor(
    @InjectRepository(RemessaEntity)
    private readonly repo: Repository<RemessaEntity>,
  ) {}

  async buscarPorIdentificacao(identificacao: string): Promise<Remessa | null> {
    const encontrada = await this.repo.findOneBy({ identificacao });
    return encontrada ? DatabaseMapper.remessaParaDominio(encontrada) : null;
  }

  async criar(dados: Omit<Remessa, 'id'>): Promise<Remessa> {
    const salva = await this.repo.save(this.repo.create(dados));
    return DatabaseMapper.remessaParaDominio(salva);
  }
}

@Injectable()
export class TypeOrmAjusteRepository implements AjusteRepository {
  constructor(
    @InjectRepository(AjusteEntity)
    private readonly repo: Repository<AjusteEntity>,
  ) {}

  async criar(dados: Omit<Ajuste, 'id'>): Promise<Ajuste> {
    const salvo = await this.repo.save(this.repo.create(dados));
    return DatabaseMapper.ajusteParaDominio(salvo);
  }
}
