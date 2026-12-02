import type { Alocacao, ItemPedido } from './entities.js';

export const reservaAtiva = (alocacao: Alocacao): number =>
  alocacao.reservada - alocacao.liberada - alocacao.expedida;

export const quantidadePendente = (item: ItemPedido): number =>
  item.cancelado
    ? 0
    : item.quantidade - item.alocacoes.reduce((total, a) => total + a.reservada, 0);
