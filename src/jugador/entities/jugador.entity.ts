import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('jugador')
export class Jugador {
  @PrimaryGeneratedColumn()
  id: number;
  @Column({ length: 20, unique: true })
  nombre: string;
}
