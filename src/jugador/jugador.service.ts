import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { EstadoPartida, Partida } from '../partida/entities/partida.entity.js';
import { CreateJugadorDto } from './dto/create-jugador.dto.js';
import { UpdateJugadorDto } from './dto/update-jugador.dto.js';
import { Jugador } from './entities/jugador.entity.js';

function esDuplicado(error: unknown): boolean {
  const e = error as { code?: string; driverError?: { code?: string } };
  return e?.code === 'ER_DUP_ENTRY' || e?.driverError?.code === 'ER_DUP_ENTRY';
}

function estaReferenciado(error: unknown): boolean {
  const e = error as { code?: string; driverError?: { code?: string } };
  const code = e?.code ?? e?.driverError?.code;
  return code === 'ER_ROW_IS_REFERENCED_2' || code === 'ER_ROW_IS_REFERENCED';
}

@Injectable()
export class JugadorService {
  constructor(
    @InjectRepository(Jugador)
    private readonly jugadorRepo: Repository<Jugador>,
    @InjectRepository(Partida)
    private readonly partidaRepo: Repository<Partida>,
  ) {}

  async create(dto: CreateJugadorDto): Promise<Jugador> {
    const existente = await this.jugadorRepo.findOneBy({ nombre: dto.nombre });
    if (existente) {
      throw new ConflictException(`Ya existe un jugador llamado "${existente.nombre}"`);
    }

    try {
      return await this.jugadorRepo.save(this.jugadorRepo.create({ nombre: dto.nombre }));
    } catch (error) {
      if (esDuplicado(error)) {
        throw new ConflictException(`Ya existe un jugador llamado "${dto.nombre}"`);
      }
      throw error;
    }
  }

  findAll(): Promise<Jugador[]> {
    return this.jugadorRepo.find({ order: { id: 'ASC' } });
  }

  async findOne(id: number): Promise<Jugador> {
    const jugador = await this.jugadorRepo.findOneBy({ id });
    if (!jugador) {
      throw new NotFoundException(`No existe el jugador ${id}`);
    }
    return jugador;
  }

  async update(id: number, dto: UpdateJugadorDto): Promise<Jugador> {
    const jugador = await this.findOne(id);

    const otro = await this.jugadorRepo.findOneBy({ nombre: dto.nombre });
    if (otro && otro.id !== id) {
      throw new ConflictException(`Ya existe un jugador llamado "${otro.nombre}"`);
    }

    jugador.nombre = dto.nombre;
    try {
      return await this.jugadorRepo.save(jugador);
    } catch (error) {
      if (esDuplicado(error)) {
        throw new ConflictException(`Ya existe un jugador llamado "${dto.nombre}"`);
      }
      throw error;
    }
  }

  async remove(id: number) {
    const jugador = await this.findOne(id);

    try {
      const partida = await this.partidaRepo.findOne({
        where: [{ jugadorBlancasId: id }, { jugadorNegrasId: id }],
      });
      if (partida) {
        throw new ConflictException(
          `No se puede borrar a "${jugador.nombre}": ya jugó partidas (por ejemplo, la ${partida.id})`,
        );
      }

      await this.jugadorRepo.delete(id);
    } catch (error) {
      if (error instanceof ConflictException) throw error;
      if (estaReferenciado(error)) {
        throw new ConflictException(
          `No se puede borrar a "${jugador.nombre}": el id ${id} está en uso`,
        );
      }
      throw error;
    }
    return { mensaje: `Jugador "${jugador.nombre}" borrado`, jugador };
  }

  async estadisticas(id: number) {
    const jugador = await this.findOne(id);

    const partidas = await this.partidaRepo.find({
      where: [
        { jugadorBlancasId: id, estado: EstadoPartida.TERMINADA },
        { jugadorNegrasId: id, estado: EstadoPartida.TERMINADA },
      ],
    });
    const ganadas = partidas.filter((p) => p.ganadorId === id).length;
    const tablas = partidas.filter((p) => p.resultado === 'tablas').length;

    return {
      jugadorId: jugador.id,
      nombre: jugador.nombre,
      jugadas: partidas.length,
      ganadas,
      perdidas: partidas.length - ganadas - tablas,
      tablas,
    };
  }
}
