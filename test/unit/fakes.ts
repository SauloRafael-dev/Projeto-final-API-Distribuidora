import type {
  Ajuste,
  Movimento,
  Pedido,
  Produto,
  Remessa,
  Separacao,
  Usuario,
} from '../../src/domain/entities.js';
import type {
  AjusteRepository,
  MovimentoRepository,
  PedidoRepository,
  ProdutoRepository,
  RemessaRepository,
} from '../../src/domain/repositories/distribuidora.repository.js';
import { AjusteService } from '../../src/application/services/ajuste.service.js';
import { MovimentoService } from '../../src/application/services/movimento.service.js';
import { PedidoService } from '../../src/application/services/pedido.service.js';
import { ProdutoService } from '../../src/application/services/produto.service.js';
import { RemessaService } from '../../src/application/services/remessa.service.js';
import { SaldoService } from '../../src/application/services/saldo.service.js';

export const vendedor: Usuario = {
  id: 1,
  nome: 'Ana',
  token: 'token-vendedor',
  perfil: 'VENDEDOR',
  depositos: ['A', 'B'],
};
export const vendedorSoA: Usuario = { ...vendedor, id: 2, nome: 'Bruno', depositos: ['A'] };
export const estoquista: Usuario = {
  id: 3,
  nome: 'Carlos',
  token: 'token-estoquista',
  perfil: 'ESTOQUISTA',
  depositos: ['A'],
};
export const expedicao: Usuario = {
  id: 4,
  nome: 'Diana',
  token: 'token-expedicao',
  perfil: 'EXPEDICAO',
  depositos: ['A', 'B'],
};
export const supervisor: Usuario = {
  id: 5,
  nome: 'Elisa',
  token: 'token-supervisor',
  perfil: 'SUPERVISOR',
  depositos: ['A', 'B'],
};

/** Monta todos os services com repositórios em memória e estoque inicial (produto 1: A=6, B=3). */
export async function criarCenario() {
  const movimentosLista: Movimento[] = [];
  let seqMov = 1;
  const movimentoRepo: MovimentoRepository = {
    registrar: async (dados) => {
      const mov: Movimento = { ...dados, id: seqMov++ };
      movimentosLista.push(mov);
      return mov;
    },
    listarPorProdutoEDeposito: async (produtoId, depositoId) =>
      movimentosLista.filter((m) => m.produtoId === produtoId && m.depositoId === depositoId),
    listarFiltrado: async (depositosPermitidos, filtros) =>
      movimentosLista.filter(
        (m) =>
          depositosPermitidos.includes(m.depositoId) &&
          (filtros.produtoId === undefined || m.produtoId === filtros.produtoId) &&
          (!filtros.depositoId || m.depositoId === filtros.depositoId),
      ),
    contar: async () => movimentosLista.length,
  };

  const produtosMapa = new Map<number, Produto>();
  let seqProd = 1;
  const produtoRepo: ProdutoRepository = {
    criar: async (dados) => {
      const produto: Produto = { ...dados, id: seqProd++ };
      produtosMapa.set(produto.id, produto);
      return produto;
    },
    listar: async () => [...produtosMapa.values()],
    buscarPorId: async (id) => produtosMapa.get(id) ?? null,
    atualizar: async (id, dados) => {
      const atualizado = { ...produtosMapa.get(id)!, ...dados };
      produtosMapa.set(id, atualizado);
      return atualizado;
    },
    remover: async (id) => {
      produtosMapa.delete(id);
    },
  };

  const pedidosMapa = new Map<number, Pedido>();
  let seqPedido = 1;
  let seqItem = 1;
  let seqSeparacao = 1;
  const pedidoRepo: PedidoRepository = {
    criar: async (dados) => {
      const pedido: Pedido = {
        ...dados,
        id: seqPedido++,
        separacoes: [],
        itens: dados.itens.map((item) => ({
          ...item,
          id: seqItem++,
          alocacoes: item.alocacoes.map((a) => ({ ...a })),
        })),
      };
      pedidosMapa.set(pedido.id, pedido);
      return pedido;
    },
    buscarPorId: async (id) => pedidosMapa.get(id) ?? null,
    atualizar: async (pedido) => {
      pedidosMapa.set(pedido.id, pedido);
      return pedido;
    },
    registrarSeparacao: async (dados) => {
      const separacao: Separacao = { ...dados, id: seqSeparacao++ };
      pedidosMapa.get(dados.pedidoId)?.separacoes?.push(separacao);
      return separacao;
    },
  };

  const remessasLista: Remessa[] = [];
  let seqRemessa = 1;
  const remessaRepo: RemessaRepository = {
    buscarPorIdentificacao: async (identificacao) =>
      remessasLista.find((r) => r.identificacao === identificacao) ?? null,
    criar: async (dados) => {
      const remessa: Remessa = { ...dados, id: seqRemessa++ };
      remessasLista.push(remessa);
      return remessa;
    },
  };

  const ajustesLista: Ajuste[] = [];
  let seqAjuste = 1;
  const ajusteRepo: AjusteRepository = {
    criar: async (dados) => {
      const ajuste: Ajuste = { ...dados, id: seqAjuste++ };
      ajustesLista.push(ajuste);
      return ajuste;
    },
  };

  const movimentos = new MovimentoService(movimentoRepo);
  const saldos = new SaldoService(movimentoRepo, produtoRepo);
  const produtos = new ProdutoService(produtoRepo, movimentoRepo);
  const pedidos = new PedidoService(pedidoRepo, saldos, movimentos);
  const remessas = new RemessaService(remessaRepo, pedidoRepo, pedidos, movimentos);
  const ajustes = new AjusteService(ajusteRepo, saldos, movimentos);

  // Estoque inicial: produto 1 com 6 no depósito A e 3 no B.
  const produto = await produtoRepo.criar({ nome: 'Produto 1', ativo: true });
  await movimentos.registrar({
    tipo: 'ENTRADA',
    produtoId: produto.id,
    depositoId: 'A',
    quantidade: 6,
    origemTipo: 'SEED',
    origemId: 0,
    usuarioId: null,
  });
  await movimentos.registrar({
    tipo: 'ENTRADA',
    produtoId: produto.id,
    depositoId: 'B',
    quantidade: 3,
    origemTipo: 'SEED',
    origemId: 0,
    usuarioId: null,
  });

  return {
    produtoId: produto.id,
    movimentoRepo,
    produtos,
    saldos,
    pedidos,
    remessas,
    ajustes,
    movimentos,
    movimentosLista,
  };
}
