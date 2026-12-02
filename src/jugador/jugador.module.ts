import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Partida } from '../partida/entities/partida.entity.js';
import { Jugador } from './entities/jugador.entity.js';
import { JugadorController } from './jugador.controller.js';
import { JugadorService } from './jugador.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([Jugador, Partida])],
  controllers: [JugadorController],
  providers: [JugadorService],
})
export class JugadorModule {}
