import { IsIn, IsOptional } from 'class-validator';
import { EstadoPartida } from '../entities/partida.entity.js';

export class FiltroPartidaDto {
  @IsOptional()
  @IsIn(Object.values(EstadoPartida), {
    message: `estado debe ser uno de: ${Object.values(EstadoPartida).join(', ')}`,
  })
  estado?: EstadoPartida;
}
