import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
} from 'typeorm';
import type { Motivo, Resultado } from '../../common/ajedrez.util.js';

export enum EstadoPartida {
  EN_CURSO = 'en_curso',
  TERMINADA = 'terminada',
}

@Entity('partida')
export class Partida {
  @PrimaryGeneratedColumn()
  id: number;

  @Index()
  @Column()
  jugadorBlancasId: number;

  @Index()
  @Column()
  jugadorNegrasId: number;

  @Index()
  @Column({ type: 'enum', enum: EstadoPartida, default: EstadoPartida.EN_CURSO })
  estado: EstadoPartida;

  @Column({ type: 'enum', enum: ['blancas', 'negras', 'tablas'], nullable: true, default: null })
  resultado: Resultado | null;

  @Column({
    type: 'enum',
    enum: [
      'jaque_mate',
      'ahogado',
      'material_insuficiente',
      'triple_repeticion',
      'regla_50_movimientos',
      'abandono',
    ],
    nullable: true,
    default: null,
  })
  motivo: Motivo | null;

  @Column({ type: 'int', nullable: true, default: null })
  ganadorId: number | null;

  @Column({ type: 'int', default: 0 })
  version: number;

  @CreateDateColumn()
  creadaEn: Date;
}
