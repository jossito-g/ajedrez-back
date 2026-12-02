import { IsInt, Min } from 'class-validator';

export class CreatePartidaDto {
  @IsInt({ message: 'jugadorBlancasId debe ser un número entero' })
  @Min(1, { message: 'jugadorBlancasId debe ser mayor que 0' })
  jugadorBlancasId: number;

  @IsInt({ message: 'jugadorNegrasId debe ser un número entero' })
  @Min(1, { message: 'jugadorNegrasId debe ser mayor que 0' })
  jugadorNegrasId: number;
}
