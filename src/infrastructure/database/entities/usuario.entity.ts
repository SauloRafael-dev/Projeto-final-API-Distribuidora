import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';
import type { Perfil } from '../../../domain/tipos.js';

@Entity('usuarios')
export class UsuarioEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  nome: string;

  @Column({ unique: true })
  token: string;

  @Column({ type: 'varchar' })
  perfil: Perfil;

  @Column('simple-json')
  depositos: string[];
}
