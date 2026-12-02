import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ArrayNotEmpty, IsArray, IsBoolean, IsIn, IsInt, IsOptional, Min, ValidateNested } from 'class-validator';
import { DEPOSITOS } from '../../domain/tipos.js';

export class ItemPedidoDto {
  @ApiProperty({ description: 'Identificador do produto', example: 1 })
  @IsInt()
  @Min(1)
  produtoId: number;

  @ApiProperty({ description: 'Quantidade solicitada', example: 4 })
  @IsInt()
  @Min(1)
  quantidade: number;

  @ApiPropertyOptional({ description: 'Depósito preferencial (A ou B)', example: 'A', enum: DEPOSITOS })
  @IsOptional()
  @IsIn(DEPOSITOS)
  depositoId?: string;
}

export class CriarPedidoDto {
  @ApiProperty({ description: 'Indica se o cliente aceita atendimento parcial ou entre depósitos', example: false })
  @IsBoolean()
  aceitaParcial: boolean;

  @ApiProperty({ description: 'Lista de itens do pedido', type: [ItemPedidoDto] })
  @IsArray()
  @ArrayNotEmpty()
  @ValidateNested({ each: true })
  @Type(() => ItemPedidoDto)
  itens: ItemPedidoDto[];
}
