import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';
import type { OrigemMovimento, TipoMovimento } from '../../../domain/tipos.js';

@Entity('movimentos')
export class MovimentoEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar' })
  tipo: TipoMovimento;

  @Column()
  produtoId: number;

  @Column()
  depositoId: string;

  @Column('int')
  quantidade: number;

  @Column({ type: 'varchar' })
  origemTipo: OrigemMovimento;

  @Column('int')
  origemId: number;

  @Column({ type: 'int', nullable: true })
  usuarioId: number | null;

  @Column()
  data: string;
}
