import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsInt, IsNotEmpty, IsString, Min } from 'class-validator';
import { DEPOSITOS } from '../../domain/tipos.js';

export class RegistrarAjusteDto {
  @ApiProperty({ description: 'ID do produto ajustado', example: 1 })
  @IsInt()
  @Min(1)
  produtoId: number;

  @ApiProperty({ description: 'Depósito do ajuste', example: 'A', enum: DEPOSITOS })
  @IsIn(DEPOSITOS)
  depositoId: string;

  @ApiProperty({ description: 'Quantidade do ajuste (positiva ou negativa, diferente de zero)', example: -1 })
  @IsInt()
  quantidade: number;

  @ApiProperty({ description: 'Justificativa obrigatória do ajuste', example: 'Avaria identificada no inventário rotativo' })
  @IsString()
  @IsNotEmpty()
  motivo: string;
}
