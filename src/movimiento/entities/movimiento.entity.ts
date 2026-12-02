import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
} from 'typeorm';
import type { Coronacion } from '../../common/ajedrez.util.js';

@Entity('movimiento')
@Index('UQ_movimiento_partida_numero', ['partidaId', 'numero'], { unique: true })
export class Movimiento {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  partidaId: number;

  @Column()
  jugadorId: number;

  @Column({ type: 'smallint' })
  numero: number;

  @Column({ length: 2 })
  desde: string;

  @Column({ length: 2 })
  hasta: string;

  @Column({ type: 'enum', enum: ['dama', 'torre', 'alfil', 'caballo'], nullable: true, default: null })
  coronacion: Coronacion | null;

  @Column({ length: 10 })
  san: string;

  @CreateDateColumn()
  creadoEn: Date;
}
