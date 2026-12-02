import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('ajustes')
export class AjusteEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column('int')
  produtoId: number;

  @Column()
  depositoId: string;

  @Column('int')
  quantidade: number;

  @Column()
  motivo: string;

  @Column('int')
  autorId: number;

  @Column()
  criadoEm: string;
}
