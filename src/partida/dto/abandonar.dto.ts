import { IsInt, Min } from 'class-validator';

export class AbandonarDto {
  @IsInt({ message: 'jugadorId debe ser un número entero' })
  @Min(1, { message: 'jugadorId debe ser mayor que 0' })
  jugadorId: number;
}
