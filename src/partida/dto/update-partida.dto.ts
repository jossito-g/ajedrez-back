import { PartialType } from '@nestjs/mapped-types';
import { CreatePartidaDto } from './create-partida.dto.js';

export class UpdatePartidaDto extends PartialType(CreatePartidaDto) {}
