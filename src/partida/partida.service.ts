import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, FindOptionsWhere, In, Repository } from 'typeorm';
import { CambiosService } from '../cambios/cambios.service.js';
import { Jugador } from '../jugador/entities/jugador.entity.js';
import { Movimiento } from '../movimiento/entities/movimiento.entity.js';
import { AbandonarDto } from './dto/abandonar.dto.js';
import { CreatePartidaDto } from './dto/create-partida.dto.js';
import { FiltroPartidaDto } from './dto/filtro-partida.dto.js';
import { EstadoPartida, Partida } from './entities/partida.entity.js';
import { armarRespuesta, PartidaRespuesta } from './partida-respuesta.js';

@Injectable()
export class PartidaService {
  private readonly longPollMs: number;

  constructor(
    @InjectRepository(Partida)
    private readonly partidaRepo: Repository<Partida>,
    @InjectRepository(Movimiento)
    private readonly movimientoRepo: Repository<Movimiento>,
    @InjectRepository(Jugador)
    private readonly jugadorRepo: Repository<Jugador>,
    private readonly dataSource: DataSource,
    private readonly cambios: CambiosService,
    config: ConfigService,
  ) {
    this.longPollMs = Number(config.get('LONG_POLL_MS', 25000));
  }

  async create(dto: CreatePartidaDto): Promise<PartidaRespuesta> {
    const { jugadorBlancasId, jugadorNegrasId } = dto;

    if (jugadorBlancasId === jugadorNegrasId) {
      throw new BadRequestException('Blancas y negras tienen que ser jugadores distintos');
    }

    const [existeBlancas, existeNegras] = await Promise.all([
      this.jugadorRepo.existsBy({ id: jugadorBlancasId }),
      this.jugadorRepo.existsBy({ id: jugadorNegrasId }),
    ]);
    if (!existeBlancas) {
      throw new NotFoundException(`No existe el jugador ${jugadorBlancasId} (blancas)`);
    }
    if (!existeNegras) {
      throw new NotFoundException(`No existe el jugador ${jugadorNegrasId} (negras)`);
    }

    const enCurso = EstadoPartida.EN_CURSO;
    const ocupada = await this.partidaRepo.findOne({
      where: [
        { estado: enCurso, jugadorBlancasId },
        { estado: enCurso, jugadorNegrasId: jugadorBlancasId },
        { estado: enCurso, jugadorBlancasId: jugadorNegrasId },
        { estado: enCurso, jugadorNegrasId },
      ],
    });
    if (ocupada) {
      const quien = [ocupada.jugadorBlancasId, ocupada.jugadorNegrasId].includes(jugadorBlancasId)
        ? jugadorBlancasId
        : jugadorNegrasId;
      throw new ConflictException(
        `El jugador ${quien} ya está en la partida ${ocupada.id}, que sigue en curso`,
      );
    }

    const partida = await this.partidaRepo.save(
      this.partidaRepo.create({
        jugadorBlancasId,
        jugadorNegrasId,
        estado: EstadoPartida.EN_CURSO,
        resultado: null,
        motivo: null,
        ganadorId: null,
        version: 0,
      }),
    );
    return armarRespuesta(partida, []);
  }

  async findAll(filtro: FiltroPartidaDto): Promise<PartidaRespuesta[]> {
    const where: FindOptionsWhere<Partida> = {};
    if (filtro.estado) where.estado = filtro.estado;

    const partidas = await this.partidaRepo.find({ where, order: { id: 'ASC' } });
    if (partidas.length === 0) return [];

    const movimientos = await this.movimientoRepo.find({
      where: { partidaId: In(partidas.map((p) => p.id)) },
      order: { numero: 'ASC' },
    });
    const porPartida = new Map<number, Movimiento[]>();
    for (const m of movimientos) {
      const lista = porPartida.get(m.partidaId) ?? [];
      lista.push(m);
      porPartida.set(m.partidaId, lista);
    }

    return partidas.map((p) => armarRespuesta(p, porPartida.get(p.id) ?? []));
  }

  async findOne(id: number): Promise<PartidaRespuesta> {
    const partida = await this.partidaRepo.findOneBy({ id });
    if (!partida) {
      throw new NotFoundException(`No existe la partida ${id}`);
    }
    const movimientos = await this.movimientoRepo.find({
      where: { partidaId: id },
      order: { numero: 'ASC' },
    });
    return armarRespuesta(partida, movimientos);
  }

  async abandonar(id: number, dto: AbandonarDto): Promise<PartidaRespuesta> {
    const respuesta = await this.dataSource.transaction(async (manager) => {
      const partida = await manager.findOne(Partida, {
        where: { id },
        lock: { mode: 'pessimistic_write' },
      });
      if (!partida) {
        throw new NotFoundException(`No existe la partida ${id}`);
      }
      if (partida.estado !== EstadoPartida.EN_CURSO) {
        throw new ConflictException(`La partida ${id} ya terminó`);
      }

      let ganador: 'blancas' | 'negras';
      if (dto.jugadorId === partida.jugadorBlancasId) ganador = 'negras';
      else if (dto.jugadorId === partida.jugadorNegrasId) ganador = 'blancas';
      else {
        throw new BadRequestException(`El jugador ${dto.jugadorId} no está en la partida ${id}`);
      }

      partida.estado = EstadoPartida.TERMINADA;
      partida.resultado = ganador;
      partida.motivo = 'abandono';
      partida.ganadorId =
        ganador === 'blancas' ? partida.jugadorBlancasId : partida.jugadorNegrasId;
      partida.version += 1;
      await manager.save(partida);

      const movimientos = await manager.find(Movimiento, {
        where: { partidaId: id },
        order: { numero: 'ASC' },
      });
      return armarRespuesta(partida, movimientos);
    });

    this.cambios.notificar(id);
    return respuesta;
  }

  async remove(id: number) {
    const partida = await this.partidaRepo.findOneBy({ id });
    if (!partida) {
      throw new NotFoundException(`No existe la partida ${id}`);
    }

    const jugadasBorradas = await this.dataSource.transaction(async (manager) => {
      const resultado = await manager.delete(Movimiento, { partidaId: id });
      await manager.delete(Partida, { id });
      return resultado.affected ?? 0;
    });

    this.cambios.notificar(id);
    return { mensaje: `Partida ${id} borrada junto con sus jugadas`, id, jugadasBorradas };
  }

  async esperarCambios(
    id: number,
    version: number,
    cancelado: AbortSignal,
  ): Promise<{ cambio: boolean; partida: PartidaRespuesta }> {
    const suscripcion = this.cambios.suscribir(id, this.longPollMs);
    cancelado.addEventListener('abort', suscripcion.cancelar, { once: true });

    try {
      const actual = await this.findOne(id);
      if (actual.version !== version) {
        return { cambio: true, partida: actual };
      }

      const huboCambio = await suscripcion.promesa;
      if (!huboCambio) {
        return { cambio: false, partida: actual };
      }
      return { cambio: true, partida: await this.findOne(id) };
    } finally {
      suscripcion.cancelar();
      cancelado.removeEventListener('abort', suscripcion.cancelar);
    }
  }
}
