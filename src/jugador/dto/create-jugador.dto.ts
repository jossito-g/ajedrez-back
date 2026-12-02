import { Transform } from 'class-transformer';
import { IsString, Length } from 'class-validator';

export class CreateJugadorDto {
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : value,
  )
  @IsString({ message: 'nombre debe ser texto' })
  @Length(3, 20, {
    message: 'nombre debe tener de 3 a 20 caracteres (sin contar espacios de más)',
  })
  nombre: string;
}
