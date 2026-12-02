import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Post,
  Query,
  Res,
} from '@nestjs/common';
import type { Response } from 'express';
import { AbandonarDto } from './dto/abandonar.dto.js';
import { CambiosQueryDto } from './dto/cambios-query.dto.js';
import { CreatePartidaDto } from './dto/create-partida.dto.js';
import { FiltroPartidaDto } from './dto/filtro-partida.dto.js';
import { PartidaService } from './partida.service.js';

@Controller('partida')
export class PartidaController {
  constructor(private readonly partidaService: PartidaService) {}

  @Post()
  create(@Body() createPartidaDto: CreatePartidaDto) {
    return this.partidaService.create(createPartidaDto);
  }

  @Get()
  findAll(@Query() filtro: FiltroPartidaDto) {
    return this.partidaService.findAll(filtro);
  }

  @Get(':id/cambios')
  cambios(
    @Param('id', ParseIntPipe) id: number,
    @Query() query: CambiosQueryDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const control = new AbortController();
    res.on('close', () => control.abort());
    return this.partidaService.esperarCambios(id, query.version, control.signal);
  }

  @Post(':id/abandonar')
  @HttpCode(200)
  abandonar(@Param('id', ParseIntPipe) id: number, @Body() dto: AbandonarDto) {
    return this.partidaService.abandonar(id, dto);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.partidaService.findOne(id);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.partidaService.remove(id);
  }
}
