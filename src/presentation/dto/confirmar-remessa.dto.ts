import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ArrayNotEmpty, IsArray, IsIn, IsInt, IsNotEmpty, IsString, Min, ValidateNested } from 'class-validator';
import { DEPOSITOS } from '../../domain/tipos.js';

export class LinhaRemessaDto {
  @ApiProperty({ description: 'ID do item do pedido expedido', example: 1 })
  @IsInt()
  @Min(1)
  itemId: number;

  @ApiProperty({ description: 'Depósito de saída', example: 'A', enum: DEPOSITOS })
  @IsIn(DEPOSITOS)
  depositoId: string;

  @ApiProperty({ description: 'Quantidade efetivamente expedida', example: 3 })
  @IsInt()
  @Min(1)
  quantidade: number;
}

export class ConfirmarRemessaDto {
  @ApiProperty({ description: 'Chave única de idempotência da confirmação', example: 'REM-2026-001' })
  @IsString()
  @IsNotEmpty()
  identificacao: string;

  @ApiProperty({ description: 'ID do pedido relacionado à remessa', example: 1 })
  @IsInt()
  @Min(1)
  pedidoId: number;

  @ApiProperty({ description: 'Itens embarcados na remessa', type: [LinhaRemessaDto] })
  @IsArray()
  @ArrayNotEmpty()
  @ValidateNested({ each: true })
  @Type(() => LinhaRemessaDto)
  itens: LinhaRemessaDto[];
}
