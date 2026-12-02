import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Jugador } from '../jugador/entities/jugador.entity.js';
import { Movimiento } from '../movimiento/entities/movimiento.entity.js';
import { Partida } from './entities/partida.entity.js';
import { PartidaController } from './partida.controller.js';
import { PartidaService } from './partida.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([Partida, Movimiento, Jugador])],
  controllers: [PartidaController],
  providers: [PartidaService],
})
export class PartidaModule {}
