import { Type } from 'class-transformer';
import { IsInt, Min } from 'class-validator';

export class FiltroMovimientoDto {
  @Type(() => Number)
  @IsInt({ message: 'partidaId debe ser un número entero' })
  @Min(1, { message: 'partidaId debe ser mayor que 0' })
  partidaId: number;
}
