import { describe, expect, it } from 'vitest';
import { exigirAcessoAoDeposito } from '../../src/domain/acesso.js';
import { NaoEncontradoError } from '../../src/domain/errors.js';
import { quantidadePendente, reservaAtiva } from '../../src/domain/pedido.js';
import { criarCenario, estoquista, vendedor } from './fakes.js';

describe('Domínio - funções puras', () => {
  it('reservaAtiva = reservada - liberada - expedida', () => {
    const alocacao = { depositoId: 'A', reservada: 5, separada: 2, expedida: 1, liberada: 1 };
    expect(reservaAtiva(alocacao)).toBe(3);
  });

  it('quantidadePendente desconta o que já foi reservado e zera item cancelado', () => {
    const item = {
      id: 1,
      produtoId: 1,
      quantidade: 4,
      cancelado: false,
      alocacoes: [{ depositoId: 'A', reservada: 3, separada: 0, expedida: 0, liberada: 0 }],
    };
    expect(quantidadePendente(item)).toBe(1);
    expect(quantidadePendente({ ...item, cancelado: true })).toBe(0);
  });

  it('RN9: exigirAcessoAoDeposito lança NaoEncontradoError para depósito não vinculado', () => {
    expect(() => exigirAcessoAoDeposito(estoquista, 'B')).toThrow(NaoEncontradoError);
    expect(() => exigirAcessoAoDeposito(estoquista, 'A')).not.toThrow();
  });
});

describe('SaldoService - RN1 e RN10 (saldo derivado dos movimentos)', () => {
  it('RN1: saldo inicial distingue físico, reservado e disponível', async () => {
    const { saldos, produtoId } = await criarCenario();

    expect(await saldos.calcular(produtoId, 'A')).toEqual({
      produtoId,
      depositoId: 'A',
      fisico: 6,
      reservado: 0,
      disponivel: 6,
    });
  });

  it('RN10: reserva, liberação e saída alteram o saldo apenas via movimentos', async () => {
    const { saldos, movimentos, produtoId } = await criarCenario();
    const base = { produtoId, depositoId: 'A', origemTipo: 'PEDIDO' as const, origemId: 1, usuarioId: 1 };

    await movimentos.registrar({ ...base, tipo: 'RESERVA', quantidade: 4 });
    expect(await saldos.calcular(produtoId, 'A')).toMatchObject({ fisico: 6, reservado: 4, disponivel: 2 });

    await movimentos.registrar({ ...base, tipo: 'LIBERACAO', quantidade: 1 });
    expect(await saldos.calcular(produtoId, 'A')).toMatchObject({ fisico: 6, reservado: 3, disponivel: 3 });

    await movimentos.registrar({ ...base, tipo: 'SAIDA', quantidade: 3 });
    expect(await saldos.calcular(produtoId, 'A')).toMatchObject({ fisico: 3, reservado: 0, disponivel: 3 });
  });

  it('RN1/RN9: porProduto retorna apenas os depósitos vinculados ao usuário', async () => {
    const { saldos, produtoId } = await criarCenario();

    const doVendedor = await saldos.porProduto(produtoId, vendedor);
    const doEstoquista = await saldos.porProduto(produtoId, estoquista);

    expect(doVendedor.map((s) => s.depositoId)).toEqual(['A', 'B']);
    expect(doEstoquista.map((s) => s.depositoId)).toEqual(['A']);
  });

  it('RN9: porDeposito rejeita depósito sem vínculo e produto inexistente gera 404', async () => {
    const { saldos } = await criarCenario();

    await expect(saldos.porDeposito('B', estoquista)).rejects.toBeInstanceOf(NaoEncontradoError);
    await expect(saldos.porProduto(999, vendedor)).rejects.toBeInstanceOf(NaoEncontradoError);
  });
});
