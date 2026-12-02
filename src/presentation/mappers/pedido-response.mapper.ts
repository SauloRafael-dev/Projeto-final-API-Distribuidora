import type { Pedido } from '../../domain/entities.js';
import { quantidadePendente, reservaAtiva } from '../../domain/pedido.js';

export function paraRespostaPedido(pedido: Pedido) {
  return {
    id: pedido.id,
    vendedorId: pedido.vendedorId,
    aceitaParcial: pedido.aceitaParcial,
    criadoEm: pedido.criadoEm,
    itens: pedido.itens.map((item) => ({
      id: item.id,
      produtoId: item.produtoId,
      quantidade: item.quantidade,
      pendente: quantidadePendente(item),
      cancelado: item.cancelado,
      alocacoes: item.alocacoes.map((a) => ({
        depositoId: a.depositoId,
        reservada: a.reservada,
        separada: a.separada,
        expedida: a.expedida,
        liberada: a.liberada,
        reservaAtiva: reservaAtiva(a),
      })),
    })),
    separacoes: pedido.separacoes ?? [],
  };
}
