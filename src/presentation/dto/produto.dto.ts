import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CriarProdutoDto {
  @ApiProperty({ description: 'Nome do produto', example: 'Chave de fenda Philips' })
  @IsString()
  @IsNotEmpty()
  nome: string;

  @ApiPropertyOptional({ description: 'Descrição técnica do produto', example: 'Haste em aço cromo-vanádio' })
  @IsOptional()
  @IsString()
  descricao?: string;
}

export class AtualizarProdutoDto {
  @ApiPropertyOptional({ description: 'Novo nome do produto', example: 'Chave Philips 1/4' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  nome?: string;

  @ApiPropertyOptional({ description: 'Nova descrição do produto', example: 'Cabo emborrachado' })
  @IsOptional()
  @IsString()
  descricao?: string;

  @ApiPropertyOptional({ description: 'Status ativo do produto', example: true })
  @IsOptional()
  @IsBoolean()
  ativo?: boolean;
}
