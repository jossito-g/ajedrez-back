import { Chess } from 'chess.js';

export type Color = 'blancas' | 'negras';
export type Resultado = Color | 'tablas';
export type Motivo =
  | 'jaque_mate'
  | 'ahogado'
  | 'material_insuficiente'
  | 'triple_repeticion'
  | 'regla_50_movimientos'
  | 'abandono';
export type NombrePieza = 'peon' | 'caballo' | 'alfil' | 'torre' | 'dama' | 'rey';

export const CORONACIONES = ['dama', 'torre', 'alfil', 'caballo'] as const;
export type Coronacion = (typeof CORONACIONES)[number];

export const LETRA_CORONACION: Record<Coronacion, 'q' | 'r' | 'b' | 'n'> = {
  dama: 'q',
  torre: 'r',
  alfil: 'b',
  caballo: 'n',
};

export const NOMBRE_PIEZA: Record<string, NombrePieza> = {
  p: 'peon',
  n: 'caballo',
  b: 'alfil',
  r: 'torre',
  q: 'dama',
  k: 'rey',
};

export function color(letra: 'w' | 'b'): Color {
  return letra === 'w' ? 'blancas' : 'negras';
}

export interface JugadaGuardada {
  desde: string;
  hasta: string;
  coronacion: Coronacion | null;
}

export function reconstruir(jugadas: ReadonlyArray<JugadaGuardada>): Chess {
  const ajedrez = new Chess();
  for (const j of jugadas) {
    ajedrez.move({
      from: j.desde,
      to: j.hasta,
      promotion: j.coronacion ? LETRA_CORONACION[j.coronacion] : undefined,
    });
  }
  return ajedrez;
}

export function finDePartida(
  ajedrez: Chess,
): { resultado: Resultado; motivo: Motivo } | null {
  if (ajedrez.isCheckmate()) {
    return { resultado: ajedrez.turn() === 'w' ? 'negras' : 'blancas', motivo: 'jaque_mate' };
  }
  if (ajedrez.isStalemate()) return { resultado: 'tablas', motivo: 'ahogado' };
  if (ajedrez.isInsufficientMaterial()) {
    return { resultado: 'tablas', motivo: 'material_insuficiente' };
  }
  if (ajedrez.isThreefoldRepetition()) {
    return { resultado: 'tablas', motivo: 'triple_repeticion' };
  }
  if (ajedrez.isDrawByFiftyMoves()) {
    return { resultado: 'tablas', motivo: 'regla_50_movimientos' };
  }
  return null;
}
