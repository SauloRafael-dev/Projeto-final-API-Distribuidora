import type {
  Ajuste,
  Movimento,
  Pedido,
  Produto,
  Remessa,
  Separacao,
  Usuario,
} from '../entities.js';

export const USUARIO_REPOSITORY = Symbol('USUARIO_REPOSITORY');
export interface UsuarioRepository {
  buscarPorToken(token: string): Promise<Usuario | null>;
  listar(): Promise<Usuario[]>;
  salvarTodos(usuarios: Omit<Usuario, 'id'>[]): Promise<void>;
}

export const PRODUTO_REPOSITORY = Symbol('PRODUTO_REPOSITORY');
export interface ProdutoRepository {
  criar(dados: Omit<Produto, 'id'>): Promise<Produto>;
  listar(): Promise<Produto[]>;
  buscarPorId(id: number): Promise<Produto | null>;
  atualizar(id: number, dados: Partial<Omit<Produto, 'id'>>): Promise<Produto>;
  remover(id: number): Promise<void>;
}

export const MOVIMENTO_REPOSITORY = Symbol('MOVIMENTO_REPOSITORY');
export interface MovimentoRepository {
  registrar(dados: Omit<Movimento, 'id'>): Promise<Movimento>;
  listarPorProdutoEDeposito(produtoId: number, depositoId: string): Promise<Movimento[]>;
  listarFiltrado(depositosPermitidos: string[], filtros: { produtoId?: number; depositoId?: string }): Promise<Movimento[]>;
  contar(): Promise<number>;
}

export const PEDIDO_REPOSITORY = Symbol('PEDIDO_REPOSITORY');
export interface PedidoRepository {
  criar(dados: Omit<Pedido, 'id'>): Promise<Pedido>;
  buscarPorId(id: number): Promise<Pedido | null>;
  atualizar(pedido: Pedido): Promise<Pedido>;
  registrarSeparacao(dados: Omit<Separacao, 'id'>): Promise<Separacao>;
}

export const REMESSA_REPOSITORY = Symbol('REMESSA_REPOSITORY');
export interface RemessaRepository {
  buscarPorIdentificacao(identificacao: string): Promise<Remessa | null>;
  criar(dados: Omit<Remessa, 'id'>): Promise<Remessa>;
}

export const AJUSTE_REPOSITORY = Symbol('AJUSTE_REPOSITORY');
export interface AjusteRepository {
  criar(dados: Omit<Ajuste, 'id'>): Promise<Ajuste>;
}
