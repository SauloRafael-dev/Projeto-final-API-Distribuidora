import { Column, Entity, ManyToOne, OneToMany, PrimaryGeneratedColumn } from 'typeorm';

@Entity('pedidos')
export class PedidoEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column('int')
  vendedorId: number;

  @Column({ default: false })
  aceitaParcial: boolean;

  @Column()
  criadoEm: string;

  @OneToMany(() => ItemPedidoEntity, (item) => item.pedido, { cascade: true, eager: true })
  itens: ItemPedidoEntity[];

  @OneToMany(() => SeparacaoEntity, (sep) => sep.pedido, { eager: true })
  separacoes: SeparacaoEntity[];
}

@Entity('itens_pedido')
export class ItemPedidoEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column('int')
  produtoId: number;

  @Column('int')
  quantidade: number;

  @Column({ default: false })
  cancelado: boolean;

  @ManyToOne(() => PedidoEntity, (pedido) => pedido.itens, { onDelete: 'CASCADE' })
  pedido: PedidoEntity;

  @OneToMany(() => AlocacaoEntity, (alocacao) => alocacao.item, { cascade: true, eager: true })
  alocacoes: AlocacaoEntity[];
}

@Entity('alocacoes_item')
export class AlocacaoEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  depositoId: string;

  @Column('int')
  reservada: number;

  @Column('int', { default: 0 })
  separada: number;

  @Column('int', { default: 0 })
  expedida: number;

  @Column('int', { default: 0 })
  liberada: number;

  @ManyToOne(() => ItemPedidoEntity, (item) => item.alocacoes, { onDelete: 'CASCADE' })
  item: ItemPedidoEntity;
}

@Entity('separacoes')
export class SeparacaoEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column('int')
  pedidoId: number;

  @Column('int')
  itemId: number;

  @Column()
  depositoId: string;

  @Column('int')
  quantidade: number;

  @Column('int')
  estoquistaId: number;

  @Column()
  criadaEm: string;

  @ManyToOne(() => PedidoEntity, (pedido) => pedido.separacoes, { onDelete: 'CASCADE' })
  pedido: PedidoEntity;
}
