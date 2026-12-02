import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';
import type { LinhaRemessa } from '../../../domain/entities.js';

@Entity('remessas')
export class RemessaEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ unique: true })
  identificacao: string;

  @Column('int')
  pedidoId: number;

  @Column('simple-json')
  itens: LinhaRemessa[];

  @Column('int')
  confirmadaPor: number;

  @Column()
  criadaEm: string;
}
