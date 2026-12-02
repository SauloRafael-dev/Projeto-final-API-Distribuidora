import { describe, expect, it } from 'vitest';
import {
  ConflitoError,
  DadosInvalidosError,
  NaoEncontradoError,
  RegraNegocioError,
} from '../../src/domain/errors.js';
import { criarCenario, estoquista, expedicao, supervisor, vendedor } from './fakes.js';

/** Cria um pedido de 4 unidades no depósito A e separa 3 delas. */
async function pedidoSeparado() {
  const cenario = await criarCenario();
  const pedido = await cenario.pedidos.criar(vendedor, {
    aceitaParcial: false,
    itens: [{ produtoId: cenario.produtoId, quantidade: 4, depositoId: 'A' }],
  });
  const itemId = pedido.itens[0].id;
  await cenario.pedidos.separar(estoquista, pedido.id, { itemId, depositoId: 'A', quantidade: 3 });
  return { ...cenario, pedido, itemId };
}

describe('RemessaService - RN6 e RN7 (baixa física e idempotência)', () => {
  it('RN6: confirmar remessa baixa o físico e consome a reserva', async () => {
    const { remessas, saldos, pedido, itemId, produtoId } = await pedidoSeparado();

    const { remessa, repetida } = await remessas.confirmar(expedicao, {
      identificacao: 'REM-001',
      pedidoId: pedido.id,
      itens: [{ itemId, depositoId: 'A', quantidade: 3 }],
    });

    expect(repetida).toBe(false);
    expect(remessa.identificacao).toBe('REM-001');
    expect(await saldos.calcular(produtoId, 'A')).toMatchObject({ fisico: 3, reservado: 1, disponivel: 2 });
  });

  it('RN7: reenvio com a mesma identificação devolve repetida=true sem nova baixa', async () => {
    const { remessas, saldos, movimentosLista, pedido, itemId, produtoId } = await pedidoSeparado();
    const payload = {
      identificacao: 'REM-001',
      pedidoId: pedido.id,
      itens: [{ itemId, depositoId: 'A', quantidade: 3 }],
    };
    await remessas.confirmar(expedicao, payload);
    const movimentosAntes = movimentosLista.length;

    const reenvio = await remessas.confirmar(expedicao, payload);

    expect(reenvio.repetida).toBe(true);
    expect(movimentosLista.length).toBe(movimentosAntes);
    expect(await saldos.calcular(produtoId, 'A')).toMatchObject({ fisico: 3 });
  });

  it('RN7: mesma identificação com dados diferentes gera ConflitoError (409)', async () => {
    const { remessas, pedido, itemId } = await pedidoSeparado();
    await remessas.confirmar(expedicao, {
      identificacao: 'REM-001',
      pedidoId: pedido.id,
      itens: [{ itemId, depositoId: 'A', quantidade: 3 }],
    });

    await expect(
      remessas.confirmar(expedicao, {
        identificacao: 'REM-001',
        pedidoId: pedido.id,
        itens: [{ itemId, depositoId: 'A', quantidade: 2 }],
      }),
    ).rejects.toBeInstanceOf(ConflitoError);
  });

  it('RN6: expedir mais do que o separado gera RegraNegocioError (422)', async () => {
    const { remessas, pedido, itemId } = await pedidoSeparado();

    await expect(
      remessas.confirmar(expedicao, {
        identificacao: 'REM-002',
        pedidoId: pedido.id,
        itens: [{ itemId, depositoId: 'A', quantidade: 4 }],
      }),
    ).rejects.toBeInstanceOf(RegraNegocioError);
  });

  it('remessa com item inexistente gera NaoEncontradoError e pedido inexistente também', async () => {
    const { remessas, pedido } = await pedidoSeparado();

    await expect(
      remessas.confirmar(expedicao, {
        identificacao: 'REM-003',
        pedidoId: pedido.id,
        itens: [{ itemId: 999, depositoId: 'A', quantidade: 1 }],
      }),
    ).rejects.toBeInstanceOf(NaoEncontradoError);

    await expect(
      remessas.confirmar(expedicao, {
        identificacao: 'REM-004',
        pedidoId: 999,
        itens: [{ itemId: 1, depositoId: 'A', quantidade: 1 }],
      }),
    ).rejects.toBeInstanceOf(NaoEncontradoError);
  });
});

describe('AjusteService - RN8 (ajuste manual com motivo)', () => {
  it('registra ajuste válido, gera movimento AJUSTE e altera o saldo físico', async () => {
    const { ajustes, saldos, movimentosLista, produtoId } = await criarCenario();

    const ajuste = await ajustes.registrar(supervisor, {
      produtoId,
      depositoId: 'A',
      quantidade: -1,
      motivo: '  Avaria no inventário  ',
    });

    expect(ajuste.motivo).toBe('Avaria no inventário');
    expect(movimentosLista.some((m) => m.tipo === 'AJUSTE' && m.origemId === ajuste.id)).toBe(true);
    expect(await saldos.calcular(produtoId, 'A')).toMatchObject({ fisico: 5 });
  });

  it('motivo vazio gera DadosInvalidosError (400)', async () => {
    const { ajustes, produtoId } = await criarCenario();

    await expect(
      ajustes.registrar(supervisor, { produtoId, depositoId: 'A', quantidade: 1, motivo: '   ' }),
    ).rejects.toBeInstanceOf(DadosInvalidosError);
  });

  it('quantidade zero ou fracionada gera DadosInvalidosError (400)', async () => {
    const { ajustes, produtoId } = await criarCenario();

    await expect(
      ajustes.registrar(supervisor, { produtoId, depositoId: 'A', quantidade: 0, motivo: 'Teste' }),
    ).rejects.toBeInstanceOf(DadosInvalidosError);
    await expect(
      ajustes.registrar(supervisor, { produtoId, depositoId: 'A', quantidade: 1.5, motivo: 'Teste' }),
    ).rejects.toBeInstanceOf(DadosInvalidosError);
  });

  it('ajuste que deixaria o físico abaixo do reservado gera RegraNegocioError (422)', async () => {
    const { ajustes, pedidos, produtoId } = await criarCenario();
    await pedidos.criar(vendedor, {
      aceitaParcial: false,
      itens: [{ produtoId, quantidade: 4, depositoId: 'A' }],
    });

    await expect(
      ajustes.registrar(supervisor, { produtoId, depositoId: 'A', quantidade: -3, motivo: 'Perda' }),
    ).rejects.toBeInstanceOf(RegraNegocioError);

    // Ajuste que mantém físico >= reservado (6 - 2 = 4) é aceito.
    await expect(
      ajustes.registrar(supervisor, { produtoId, depositoId: 'A', quantidade: -2, motivo: 'Perda' }),
    ).resolves.toMatchObject({ quantidade: -2 });
  });

  it('produto inexistente gera NaoEncontradoError (404)', async () => {
    const { ajustes } = await criarCenario();

    await expect(
      ajustes.registrar(supervisor, { produtoId: 999, depositoId: 'A', quantidade: 1, motivo: 'Teste' }),
    ).rejects.toBeInstanceOf(NaoEncontradoError);
  });
});

describe('ProdutoService - CRUD e integridade', () => {
  it('cria produto aplicando trim e ativo=true', async () => {
    const { produtos } = await criarCenario();

    const produto = await produtos.criar({ nome: '  Chave de fenda  ', descricao: ' aço ' });

    expect(produto).toMatchObject({ nome: 'Chave de fenda', descricao: 'aço', ativo: true });
  });

  it('nome vazio na criação ou na atualização gera DadosInvalidosError (400)', async () => {
    const { produtos, produtoId } = await criarCenario();

    await expect(produtos.criar({ nome: '   ' })).rejects.toBeInstanceOf(DadosInvalidosError);
    await expect(produtos.atualizar(produtoId, { nome: '  ' })).rejects.toBeInstanceOf(DadosInvalidosError);
  });

  it('atualiza parcialmente preservando os demais campos', async () => {
    const { produtos, produtoId } = await criarCenario();

    const atualizado = await produtos.atualizar(produtoId, { ativo: false });

    expect(atualizado).toMatchObject({ id: produtoId, nome: 'Produto 1', ativo: false });
  });

  it('atualizar ou buscar produto inexistente gera NaoEncontradoError (404)', async () => {
    const { produtos } = await criarCenario();

    await expect(produtos.atualizar(999, { ativo: false })).rejects.toBeInstanceOf(NaoEncontradoError);
    await expect(produtos.buscarPorId(999)).rejects.toBeInstanceOf(NaoEncontradoError);
  });

  it('remove produto sem movimentações, mas bloqueia produto com histórico (409)', async () => {
    const { produtos, produtoId } = await criarCenario();
    const novo = await produtos.criar({ nome: 'Sem movimento' });

    await expect(produtos.remover(novo.id)).resolves.toBeUndefined();
    await expect(produtos.buscarPorId(novo.id)).rejects.toBeInstanceOf(NaoEncontradoError);
    await expect(produtos.remover(produtoId)).rejects.toBeInstanceOf(ConflitoError);
  });
});
