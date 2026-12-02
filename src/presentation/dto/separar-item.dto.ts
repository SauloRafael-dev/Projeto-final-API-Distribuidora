import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsInt, Min } from 'class-validator';
import { DEPOSITOS } from '../../domain/tipos.js';

export class SepararItemDto {
  @ApiProperty({ description: 'ID do item dentro do pedido', example: 1 })
  @IsInt()
  @Min(1)
  itemId: number;

  @ApiProperty({ description: 'Depósito onde a separação ocorreu', example: 'A', enum: DEPOSITOS })
  @IsIn(DEPOSITOS)
  depositoId: string;

  @ApiProperty({ description: 'Quantidade separada na onda atual', example: 3 })
  @IsInt()
  @Min(1)
  quantidade: number;
}
