import { Transform } from 'class-transformer';
import { IsInt, Min } from 'class-validator';

export class CambiosQueryDto {
  @Transform(({ value }) =>
    typeof value === 'string' && value.trim() !== '' ? Number(value) : value,
  )
  @IsInt({ message: 'version debe ser un número entero' })
  @Min(0, { message: 'version no puede ser negativa' })
  version: number;
}
