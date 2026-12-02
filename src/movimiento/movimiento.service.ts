import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { Square } from 'chess.js';
import { DataSource, Repository } from 'typeorm';
import { CambiosService } from '../cambios/cambios.service.js';
import {
  color,
  CORONACIONES,
  finDePartida,
  LETRA_CORONACION,
  NOMBRE_PIEZA,
  reconstruir,
} from '../common/ajedrez.util.js';
import { EstadoPartida, Partida } from '../partida/entities/partida.entity.js';
import { armarRespuesta, PartidaRespuesta } from '../partida/partida-respuesta.js';
import { CreateMovimientoDto } from './dto/create-movimiento.dto.js';
import { Movimiento } from './entities/movimiento.entity.js';

function esDuplicado(error: unknown): boolean {
  const e = error as { code?: string; driverError?: { code?: string } };
  return e?.code === 'ER_DUP_ENTRY' || e?.driverError?.code === 'ER_DUP_ENTRY';
}

@Injectable()
export class MovimientoService {
  constructor(
    @InjectRepository(Movimiento)
    private readonly movimientoRepo: Repository<Movimiento>,
    private readonly dataSource: DataSource,
    private readonly cambios: CambiosService,
  ) {}

  async create(dto: CreateMovimientoDto): Promise<PartidaRespuesta> {
    if (dto.desde === dto.hasta) {
      throw new BadRequestException('desde y hasta no pueden ser la misma casilla');
    }

    const respuesta = await this.dataSource.transaction(async (manager) => {
      const partida = await manager.findOne(Partida, {
        where: { id: dto.partidaId },
        lock: { mode: 'pessimistic_write' },
      });
      if (!partida) {
        throw new NotFoundException(`No existe la partida ${dto.partidaId}`);
      }

      if (partida.estado !== EstadoPartida.EN_CURSO) {
        throw new ConflictException(
          `La partida ${partida.id} ya terminó; no se aceptan más jugadas`,
        );
      }

      let colorJugador: 'blancas' | 'negras';
      if (dto.jugadorId === partida.jugadorBlancasId) colorJugador = 'blancas';
      else if (dto.jugadorId === partida.jugadorNegrasId) colorJugador = 'negras';
      else {
        throw new BadRequestException(
          `El jugador ${dto.jugadorId} no está en la partida ${partida.id}`,
        );
      }

      const movimientos = await manager.find(Movimiento, {
        where: { partidaId: partida.id },
        order: { numero: 'ASC' },
      });
      const ajedrez = reconstruir(movimientos);

      const enTurno = color(ajedrez.turn());
      if (colorJugador !== enTurno) {
        throw new ConflictException(`No es tu turno: les toca a las ${enTurno}`);
      }

      const pieza = ajedrez.get(dto.desde as Square);
      if (!pieza) {
        throw new ConflictException(`No hay ninguna pieza en ${dto.desde}`);
      }
      if (color(pieza.color) !== colorJugador) {
        throw new ConflictException(`La pieza en ${dto.desde} no es tuya`);
      }

      const candidatas = ajedrez
        .moves({ square: dto.desde as Square, verbose: true })
        .filter((m) => m.to === dto.hasta);
      if (candidatas.length === 0) {
        const extra = ajedrez.inCheck() ? ' (estás en jaque)' : '';
        throw new ConflictException(
          `Jugada ilegal: el ${NOMBRE_PIEZA[pieza.type]} no puede ir de ${dto.desde} a ${dto.hasta}${extra}`,
        );
      }

      const esCoronacion = candidatas.some((m) => m.promotion);
      if (esCoronacion && !dto.coronacion) {
        throw new BadRequestException(
          `El peón llega a la última fila: falta coronacion (${CORONACIONES.join(', ')})`,
        );
      }
      if (!esCoronacion && dto.coronacion) {
        throw new BadRequestException('coronacion solo se manda cuando un peón llega a la última fila');
      }

      const jugada = ajedrez.move({
        from: dto.desde,
        to: dto.hasta,
        promotion: dto.coronacion ? LETRA_CORONACION[dto.coronacion] : undefined,
      });

      const nuevo = manager.create(Movimiento, {
        partidaId: partida.id,
        jugadorId: dto.jugadorId,
        numero: movimientos.length + 1,
        desde: dto.desde,
        hasta: dto.hasta,
        coronacion: dto.coronacion ?? null,
        san: jugada.san,
      });
      try {
        await manager.save(nuevo);
      } catch (error) {
        if (esDuplicado(error)) {
          throw new ConflictException(
            'Esa jugada choca con otra que llegó al mismo tiempo (doble clic). Recarga la partida.',
          );
        }
        throw error;
      }
      movimientos.push(nuevo);

      const fin = finDePartida(ajedrez);
      if (fin) {
        partida.estado = EstadoPartida.TERMINADA;
        partida.resultado = fin.resultado;
        partida.motivo = fin.motivo;
        partida.ganadorId =
          fin.resultado === 'blancas'
            ? partida.jugadorBlancasId
            : fin.resultado === 'negras'
              ? partida.jugadorNegrasId
              : null;
      }
      partida.version += 1;
      await manager.save(partida);

      return armarRespuesta(partida, movimientos);
    });

    this.cambios.notificar(respuesta.id);
    return respuesta;
  }

  findAll(partidaId: number): Promise<Movimiento[]> {
    return this.movimientoRepo.find({
      where: { partidaId },
      order: { numero: 'ASC' },
    });
  }

  async findOne(id: number): Promise<Movimiento> {
    const movimiento = await this.movimientoRepo.findOneBy({ id });
    if (!movimiento) {
      throw new NotFoundException(`No existe la jugada ${id}`);
    }
    return movimiento;
  }
}
