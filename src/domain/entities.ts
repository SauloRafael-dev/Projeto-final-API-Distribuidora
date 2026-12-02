import type { OrigemMovimento, Perfil, TipoMovimento } from './tipos.js';

export interface Usuario {
  id: number;
  nome: string;
  token: string;
  perfil: Perfil;
  depositos: string[];
}

export interface Produto {
  id: number;
  nome: string;
  descricao?: string;
  ativo: boolean;
}

export interface Movimento {
  id: number;
  tipo: TipoMovimento;
  produtoId: number;
  depositoId: string;
  quantidade: number;
  origemTipo: OrigemMovimento;
  origemId: number;
  usuarioId: number | null;
  data: string;
}

export interface Alocacao {
  id?: number;
  depositoId: string;
  reservada: number;
  separada: number;
  expedida: number;
  liberada: number;
}

export interface Separacao {
  id: number;
  pedidoId: number;
  itemId: number;
  depositoId: string;
  quantidade: number;
  estoquistaId: number;
  criadaEm: string;
}

export interface ItemPedido {
  id: number;
  produtoId: number;
  quantidade: number;
  cancelado: boolean;
  alocacoes: Alocacao[];
}

export interface Pedido {
  id: number;
  vendedorId: number;
  aceitaParcial: boolean;
  itens: ItemPedido[];
  separacoes?: Separacao[];
  criadoEm: string;
}

export interface LinhaRemessa {
  itemId: number;
  depositoId: string;
  quantidade: number;
}

export interface Remessa {
  id: number;
  identificacao: string;
  pedidoId: number;
  itens: LinhaRemessa[];
  confirmadaPor: number;
  criadaEm: string;
}

export interface Ajuste {
  id: number;
  produtoId: number;
  depositoId: string;
  quantidade: number;
  motivo: string;
  autorId: number;
  criadoEm: string;
}

export interface Saldo {
  produtoId: number;
  depositoId: string;
  fisico: number;
  reservado: number;
  disponivel: number;
}
