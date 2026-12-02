import type {
  Ajuste,
  Alocacao,
  ItemPedido,
  Movimento,
  Pedido,
  Produto,
  Remessa,
  Separacao,
  Usuario,
} from '../../../domain/entities.js';
import { AjusteEntity } from '../entities/ajuste.entity.js';
import { MovimentoEntity } from '../entities/movimento.entity.js';
import {
  AlocacaoEntity,
  ItemPedidoEntity,
  PedidoEntity,
  SeparacaoEntity,
} from '../entities/pedido.entity.js';
import { ProdutoEntity } from '../entities/produto.entity.js';
import { RemessaEntity } from '../entities/remessa.entity.js';
import { UsuarioEntity } from '../entities/usuario.entity.js';

export class DatabaseMapper {
  static usuarioParaDominio(e: UsuarioEntity): Usuario {
    return { id: e.id, nome: e.nome, token: e.token, perfil: e.perfil, depositos: e.depositos };
  }

  static produtoParaDominio(e: ProdutoEntity): Produto {
    return { id: e.id, nome: e.nome, descricao: e.descricao, ativo: e.ativo };
  }

  static movimentoParaDominio(e: MovimentoEntity): Movimento {
    return {
      id: e.id,
      tipo: e.tipo,
      produtoId: e.produtoId,
      depositoId: e.depositoId,
      quantidade: e.quantidade,
      origemTipo: e.origemTipo,
      origemId: e.origemId,
      usuarioId: e.usuarioId,
      data: e.data,
    };
  }

  static separacaoParaDominio(e: SeparacaoEntity): Separacao {
    return {
      id: e.id,
      pedidoId: e.pedidoId,
      itemId: e.itemId,
      depositoId: e.depositoId,
      quantidade: e.quantidade,
      estoquistaId: e.estoquistaId,
      criadaEm: e.criadaEm,
    };
  }

  static pedidoParaDominio(e: PedidoEntity): Pedido {
    return {
      id: e.id,
      vendedorId: e.vendedorId,
      aceitaParcial: e.aceitaParcial,
      criadoEm: e.criadoEm,
      itens: (e.itens ?? []).map((item): ItemPedido => ({
        id: item.id,
        produtoId: item.produtoId,
        quantidade: item.quantidade,
        cancelado: item.cancelado,
        alocacoes: (item.alocacoes ?? []).map((a): Alocacao => ({
          id: a.id,
          depositoId: a.depositoId,
          reservada: a.reservada,
          separada: a.separada,
          expedida: a.expedida,
          liberada: a.liberada,
        })),
      })),
      separacoes: (e.separacoes ?? []).map(DatabaseMapper.separacaoParaDominio),
    };
  }

  static pedidoParaPersistencia(p: Omit<Pedido, 'id'> & { id?: number }): PedidoEntity {
    const entity = new PedidoEntity();
    if (p.id) entity.id = p.id;
    entity.vendedorId = p.vendedorId;
    entity.aceitaParcial = p.aceitaParcial;
    entity.criadoEm = p.criadoEm;
    entity.itens = p.itens.map((item) => {
      const itemEntity = new ItemPedidoEntity();
      if (item.id) itemEntity.id = item.id;
      itemEntity.produtoId = item.produtoId;
      itemEntity.quantidade = item.quantidade;
      itemEntity.cancelado = item.cancelado;
      itemEntity.alocacoes = item.alocacoes.map((a) => {
        const alocEntity = new AlocacaoEntity();
        if (a.id) alocEntity.id = a.id;
        alocEntity.depositoId = a.depositoId;
        alocEntity.reservada = a.reservada;
        alocEntity.separada = a.separada;
        alocEntity.expedida = a.expedida;
        alocEntity.liberada = a.liberada;
        return alocEntity;
      });
      return itemEntity;
    });
    return entity;
  }

  static remessaParaDominio(e: RemessaEntity): Remessa {
    return {
      id: e.id,
      identificacao: e.identificacao,
      pedidoId: e.pedidoId,
      itens: e.itens,
      confirmadaPor: e.confirmadaPor,
      criadaEm: e.criadaEm,
    };
  }

  static ajusteParaDominio(e: AjusteEntity): Ajuste {
    return {
      id: e.id,
      produtoId: e.produtoId,
      depositoId: e.depositoId,
      quantidade: e.quantidade,
      motivo: e.motivo,
      autorId: e.autorId,
      criadoEm: e.criadoEm,
    };
  }
}
