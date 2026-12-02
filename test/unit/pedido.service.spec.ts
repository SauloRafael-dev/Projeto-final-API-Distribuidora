import { describe, expect, it } from 'vitest';
import {
  ConflitoError,
  NaoEncontradoError,
  RegraNegocioError,
} from '../../src/domain/errors.js';
import { criarCenario, estoquista, vendedor, vendedorSoA } from './fakes.js';

describe('PedidoService - RN2 e RN3 (reserva, disputa e atendimento parcial)', () => {
  it('RN2: reserva 4 unidades no depósito A e atualiza saldo reservado/disponível', async () => {
    const { pedidos, saldos, produtoId } = await criarCenario();

    const pedido = await pedidos.criar(vendedor, {
      aceitaParcial: false,
      itens: [{ produtoId, quantidade: 4, depositoId: 'A' }],
    });

    expect(pedido.itens[0].alocacoes).toHaveLength(1);
    expect(pedido.itens[0].alocacoes[0]).toMatchObject({ depositoId: 'A', reservada: 4 });
    expect(await saldos.calcular(produtoId, 'A')).toMatchObject({ reservado: 4, disponivel: 2 });
  });

  it('RN2: segundo pedido de 4 unidades sem aceitar parcial gera ConflitoError (409) e não reserva nada', async () => {
    const { pedidos, saldos, produtoId } = await criarCenario();
    await pedidos.criar(vendedor, {
      aceitaParcial: false,
      itens: [{ produtoId, quantidade: 4, depositoId: 'A' }],
    });

    // vendedorSoA só enxerga o depósito A (disponível = 2).
    await expect(
      pedidos.criar(vendedorSoA, {
        aceitaParcial: false,
        itens: [{ produtoId, quantidade: 4 }],
      }),
    ).rejects.toBeInstanceOf(ConflitoError);

    expect(await saldos.calcular(produtoId, 'A')).toMatchObject({ reservado: 4 });
  });

  it('RN3: sem aceitar parcial, não divide o item entre depósitos (A tem 2 e B tem 3 para 4 unidades)', async () => {
    const { pedidos, saldos, produtoId } = await criarCenario();
    await pedidos.criar(vendedor, {
      aceitaParcial: false,
      itens: [{ produtoId, quantidade: 4, depositoId: 'A' }],
    });

    await expect(
      pedidos.criar(vendedor, { aceitaParcial: false, itens: [{ produtoId, quantidade: 4 }] }),
    ).rejects.toBeInstanceOf(ConflitoError);

    expect(await saldos.calcular(produtoId, 'B')).toMatchObject({ reservado: 0 });
  });

  it('RN3: sem aceitar parcial, atende por inteiro em um único depósito que comporte a quantidade', async () => {
    const { pedidos, produtoId } = await criarCenario();
    await pedidos.criar(vendedor, {
      aceitaParcial: false,
      itens: [{ produtoId, quantidade: 4, depositoId: 'A' }],
    });

    // A tem 2 disponíveis; B tem 3 -> os 3 saem inteiros do depósito B.
    const pedido = await pedidos.criar(vendedor, {
      aceitaParcial: false,
      itens: [{ produtoId, quantidade: 3 }],
    });

    expect(pedido.itens[0].alocacoes).toHaveLength(1);
    expect(pedido.itens[0].alocacoes[0]).toMatchObject({ depositoId: 'B', reservada: 3 });
  });

  it('RN3: aceitando parcial, completa a reserva entre os depósitos A e B', async () => {
    const { pedidos, produtoId } = await criarCenario();
    await pedidos.criar(vendedor, {
      aceitaParcial: false,
      itens: [{ produtoId, quantidade: 4, depositoId: 'A' }],
    });

    const pedido = await pedidos.criar(vendedor, {
      aceitaParcial: true,
      itens: [{ produtoId, quantidade: 4, depositoId: 'A' }],
    });

    const alocacoes = pedido.itens[0].alocacoes;
    expect(alocacoes).toHaveLength(2);
    expect(alocacoes.find((a) => a.depositoId === 'A')?.reservada).toBe(2);
    expect(alocacoes.find((a) => a.depositoId === 'B')?.reservada).toBe(2);
  });

  it('RN3: aceitando parcial, reserva só o que existe quando falta estoque total', async () => {
    const { pedidos, produtoId } = await criarCenario();

    const pedido = await pedidos.criar(vendedor, {
      aceitaParcial: true,
      itens: [{ produtoId, quantidade: 20 }],
    });

    const totalReservado = pedido.itens[0].alocacoes.reduce((t, a) => t + a.reservada, 0);
    expect(totalReservado).toBe(9); // 6 (A) + 3 (B)
  });

  it('RN9: pedido com depósito preferencial não vinculado ao vendedor gera NaoEncontradoError', async () => {
    const { pedidos, produtoId } = await criarCenario();

    await expect(
      pedidos.criar(vendedorSoA, {
        aceitaParcial: false,
        itens: [{ produtoId, quantidade: 1, depositoId: 'B' }],
      }),
    ).rejects.toBeInstanceOf(NaoEncontradoError);
  });

  it('pedido com produto inexistente gera NaoEncontradoError', async () => {
    const { pedidos } = await criarCenario();

    await expect(
      pedidos.criar(vendedor, { aceitaParcial: false, itens: [{ produtoId: 999, quantidade: 1 }] }),
    ).rejects.toBeInstanceOf(NaoEncontradoError);
  });

  it('buscar: pedido de outro vendedor retorna NaoEncontradoError, mas o supervisor enxerga', async () => {
    const { pedidos, produtoId } = await criarCenario();
    const pedido = await pedidos.criar(vendedor, {
      aceitaParcial: false,
      itens: [{ produtoId, quantidade: 1 }],
    });

    await expect(pedidos.buscar(vendedorSoA, pedido.id)).rejects.toBeInstanceOf(NaoEncontradoError);
    await expect(
      pedidos.buscar({ ...vendedor, id: 99, perfil: 'SUPERVISOR' }, pedido.id),
    ).resolves.toMatchObject({ id: pedido.id });
  });
});

describe('PedidoService - RN4 (separação limitada à reserva)', () => {
  it('registra separação dentro do limite reservado', async () => {
    const { pedidos, produtoId } = await criarCenario();
    const pedido = await pedidos.criar(vendedor, {
      aceitaParcial: false,
      itens: [{ produtoId, quantidade: 4, depositoId: 'A' }],
    });
    const itemId = pedido.itens[0].id;

    const atualizado = await pedidos.separar(estoquista, pedido.id, { itemId, depositoId: 'A', quantidade: 3 });

    expect(atualizado.itens[0].alocacoes[0].separada).toBe(3);
    expect(atualizado.separacoes).toHaveLength(1);
  });

  it('RN4: separar mais do que o reservado gera RegraNegocioError (422)', async () => {
    const { pedidos, produtoId } = await criarCenario();
    const pedido = await pedidos.criar(vendedor, {
      aceitaParcial: false,
      itens: [{ produtoId, quantidade: 4, depositoId: 'A' }],
    });
    const itemId = pedido.itens[0].id;
    await pedidos.separar(estoquista, pedido.id, { itemId, depositoId: 'A', quantidade: 3 });

    await expect(
      pedidos.separar(estoquista, pedido.id, { itemId, depositoId: 'A', quantidade: 2 }),
    ).rejects.toBeInstanceOf(RegraNegocioError);
  });

  it('RN4/RN9: estoquista não separa em depósito sem vínculo (404)', async () => {
    const { pedidos, produtoId } = await criarCenario();
    const pedido = await pedidos.criar(vendedor, {
      aceitaParcial: false,
      itens: [{ produtoId, quantidade: 2, depositoId: 'B' }],
    });

    await expect(
      pedidos.separar(estoquista, pedido.id, { itemId: pedido.itens[0].id, depositoId: 'B', quantidade: 1 }),
    ).rejects.toBeInstanceOf(NaoEncontradoError);
  });

  it('separar em depósito sem reserva do item gera RegraNegocioError', async () => {
    const { pedidos, produtoId } = await criarCenario();
    const pedido = await pedidos.criar(vendedor, {
      aceitaParcial: false,
      itens: [{ produtoId, quantidade: 2, depositoId: 'B' }],
    });

    await expect(
      pedidos.separar(estoquista, pedido.id, { itemId: pedido.itens[0].id, depositoId: 'A', quantidade: 1 }),
    ).rejects.toBeInstanceOf(RegraNegocioError);
  });
});

describe('PedidoService - RN5 (cancelamento libera apenas reserva não expedida)', () => {
  it('cancelar item libera a reserva e restaura o disponível', async () => {
    const { pedidos, saldos, produtoId } = await criarCenario();
    const pedido = await pedidos.criar(vendedor, {
      aceitaParcial: false,
      itens: [{ produtoId, quantidade: 4, depositoId: 'A' }],
    });

    const cancelado = await pedidos.cancelarItem(vendedor, pedido.id, pedido.itens[0].id);

    expect(cancelado.itens[0].cancelado).toBe(true);
    expect(await saldos.calcular(produtoId, 'A')).toMatchObject({ reservado: 0, disponivel: 6 });
  });

  it('cancelar duas vezes o mesmo item gera ConflitoError (409)', async () => {
    const { pedidos, produtoId } = await criarCenario();
    const pedido = await pedidos.criar(vendedor, {
      aceitaParcial: false,
      itens: [{ produtoId, quantidade: 2, depositoId: 'A' }],
    });
    const itemId = pedido.itens[0].id;
    await pedidos.cancelarItem(vendedor, pedido.id, itemId);

    await expect(pedidos.cancelarItem(vendedor, pedido.id, itemId)).rejects.toBeInstanceOf(ConflitoError);
  });

  it('cancelar item inexistente gera NaoEncontradoError (404)', async () => {
    const { pedidos, produtoId } = await criarCenario();
    const pedido = await pedidos.criar(vendedor, {
      aceitaParcial: false,
      itens: [{ produtoId, quantidade: 1 }],
    });

    await expect(pedidos.cancelarItem(vendedor, pedido.id, 999)).rejects.toBeInstanceOf(NaoEncontradoError);
  });
});
