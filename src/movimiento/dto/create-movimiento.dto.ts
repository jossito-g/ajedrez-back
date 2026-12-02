import { IsIn, IsInt, IsOptional, IsString, Matches, Min } from 'class-validator';
import { CORONACIONES } from '../../common/ajedrez.util.js';
import type { Coronacion } from '../../common/ajedrez.util.js';

const CASILLA = /^[a-h][1-8]$/;

export class CreateMovimientoDto {
  @IsInt({ message: 'partidaId debe ser un número entero' })
  @Min(1, { message: 'partidaId debe ser mayor que 0' })
  partidaId: number;

  @IsInt({ message: 'jugadorId debe ser un número entero' })
  @Min(1, { message: 'jugadorId debe ser mayor que 0' })
  jugadorId: number;

  @IsString({ message: 'desde debe ser texto' })
  @Matches(CASILLA, { message: 'desde debe ser una casilla de a1 a h8 (por ejemplo e2)' })
  desde: string;

  @IsString({ message: 'hasta debe ser texto' })
  @Matches(CASILLA, { message: 'hasta debe ser una casilla de a1 a h8 (por ejemplo e4)' })
  hasta: string;

  @IsOptional()
  @IsIn(CORONACIONES, { message: `coronacion debe ser una de: ${CORONACIONES.join(', ')}` })
  coronacion?: Coronacion;
}
