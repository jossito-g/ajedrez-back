import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Partida } from '../partida/entities/partida.entity.js';
import { Movimiento } from './entities/movimiento.entity.js';
import { MovimientoController } from './movimiento.controller.js';
import { MovimientoService } from './movimiento.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([Movimiento, Partida])],
  controllers: [MovimientoController],
  providers: [MovimientoService],
})
export class MovimientoModule {}
