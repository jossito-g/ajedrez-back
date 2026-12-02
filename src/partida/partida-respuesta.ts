import {
  Color,
  color,
  Motivo,
  NOMBRE_PIEZA,
  NombrePieza,
  reconstruir,
  Resultado,
} from '../common/ajedrez.util.js';
import { Movimiento } from '../movimiento/entities/movimiento.entity.js';
import { EstadoPartida, Partida } from './entities/partida.entity.js';

export interface CasillaVista {
  casilla: string;
  pieza: { tipo: NombrePieza; color: Color } | null;
}

export interface PartidaRespuesta {
  id: number;
  jugadorBlancasId: number;
  jugadorNegrasId: number;
  estado: EstadoPartida;
  turno: Color | null;
  turnoJugadorId: number | null;
  jaque: boolean;
  resultado: Resultado | null;
  motivo: Motivo | null;
  ganadorId: number | null;
  tablero: CasillaVista[][];
  jugadasLegales: Record<string, string[]>;
  ultimaJugada: { desde: string; hasta: string; san: string } | null;
  historial: string[];
  fen: string;
  version: number;
  creadaEn: Date;
}

export function armarRespuesta(partida: Partida, movimientos: Movimiento[]): PartidaRespuesta {
  const ajedrez = reconstruir(movimientos);
  const enCurso = partida.estado === EstadoPartida.EN_CURSO;
  const turno = color(ajedrez.turn());

  const tablero = ajedrez.board().map((fila, i) =>
    fila.map((celda, j) => ({
      casilla: `${'abcdefgh'[j]}${8 - i}`,
      pieza: celda ? { tipo: NOMBRE_PIEZA[celda.type], color: color(celda.color) } : null,
    })),
  );

  const jugadasLegales: Record<string, string[]> = {};
  if (enCurso) {
    for (const m of ajedrez.moves({ verbose: true })) {
      const destinos = (jugadasLegales[m.from] ??= []);
      if (!destinos.includes(m.to)) destinos.push(m.to);
    }
  }

  const ultima = movimientos.at(-1);

  return {
    id: partida.id,
    jugadorBlancasId: partida.jugadorBlancasId,
    jugadorNegrasId: partida.jugadorNegrasId,
    estado: partida.estado,
    turno: enCurso ? turno : null,
    turnoJugadorId: enCurso
      ? turno === 'blancas'
        ? partida.jugadorBlancasId
        : partida.jugadorNegrasId
      : null,
    jaque: ajedrez.inCheck(),
    resultado: partida.resultado,
    motivo: partida.motivo,
    ganadorId: partida.ganadorId,
    tablero,
    jugadasLegales,
    ultimaJugada: ultima ? { desde: ultima.desde, hasta: ultima.hasta, san: ultima.san } : null,
    historial: movimientos.map((m) => m.san),
    fen: ajedrez.fen(),
    version: partida.version,
    creadaEn: partida.creadaEn,
  };
}
