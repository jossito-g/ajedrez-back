import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Query,
} from '@nestjs/common';
import { CreateMovimientoDto } from './dto/create-movimiento.dto.js';
import { FiltroMovimientoDto } from './dto/filtro-movimiento.dto.js';
import { MovimientoService } from './movimiento.service.js';

@Controller('movimiento')
export class MovimientoController {
  constructor(private readonly movimientoService: MovimientoService) {}

  @Post()
  create(@Body() createMovimientoDto: CreateMovimientoDto) {
    return this.movimientoService.create(createMovimientoDto);
  }

  @Get()
  findAll(@Query() filtro: FiltroMovimientoDto) {
    return this.movimientoService.findAll(filtro.partidaId);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.movimientoService.findOne(id);
  }
}
