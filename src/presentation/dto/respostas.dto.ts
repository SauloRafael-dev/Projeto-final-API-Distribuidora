import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ErroResponseDto {
  @ApiProperty({ example: 404 })
  statusCode: number;

  @ApiProperty({
    description: 'Mensagem de erro (em erros de validação pode vir uma lista de mensagens)',
    example: 'Produto não encontrado',
  })
  message: string;
}

export class ProdutoResponseDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ example: 'Caixa de parafusos' })
  nome: string;

  @ApiPropertyOptional({ example: 'Caixa com 100 parafusos sextavados 1/4' })
  descricao?: string;

  @ApiProperty({ example: true })
  ativo: boolean;
}

export class SaldoResponseDto {
  @ApiProperty({ example: 1 })
  produtoId: number;

  @ApiProperty({ enum: ['A', 'B'], example: 'A' })
  depositoId: string;

  @ApiProperty({ description: 'Quantidade física no depósito', example: 6 })
  fisico: number;

  @ApiProperty({ description: 'Quantidade reservada por pedidos', example: 4 })
  reservado: number;

  @ApiProperty({ description: 'disponivel = fisico - reservado (RN1)', example: 2 })
  disponivel: number;
}

export class AlocacaoResponseDto {
  @ApiProperty({ enum: ['A', 'B'], example: 'A' })
  depositoId: string;

  @ApiProperty({ example: 4 })
  reservada: number;

  @ApiProperty({ example: 0 })
  separada: number;

  @ApiProperty({ example: 0 })
  expedida: number;

  @ApiProperty({ example: 0 })
  liberada: number;

  @ApiProperty({ description: 'reservada - liberada - expedida', example: 4 })
  reservaAtiva: number;
}

export class ItemPedidoResponseDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ example: 1 })
  produtoId: number;

  @ApiProperty({ example: 4 })
  quantidade: number;

  @ApiProperty({ description: 'Quantidade solicitada ainda sem reserva', example: 0 })
  pendente: number;

  @ApiProperty({ example: false })
  cancelado: boolean;

  @ApiProperty({ type: [AlocacaoResponseDto] })
  alocacoes: AlocacaoResponseDto[];
}

export class SeparacaoResponseDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ example: 1 })
  pedidoId: number;

  @ApiProperty({ example: 1 })
  itemId: number;

  @ApiProperty({ enum: ['A', 'B'], example: 'A' })
  depositoId: string;

  @ApiProperty({ example: 3 })
  quantidade: number;

  @ApiProperty({ example: 3 })
  estoquistaId: number;

  @ApiProperty({ example: '2026-01-01T10:00:00.000Z' })
  criadaEm: string;
}

export class PedidoResponseDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ example: 1 })
  vendedorId: number;

  @ApiProperty({ example: false })
  aceitaParcial: boolean;

  @ApiProperty({ example: '2026-01-01T10:00:00.000Z' })
  criadoEm: string;

  @ApiProperty({ type: [ItemPedidoResponseDto] })
  itens: ItemPedidoResponseDto[];

  @ApiProperty({ type: [SeparacaoResponseDto] })
  separacoes: SeparacaoResponseDto[];
}

export class LinhaRemessaResponseDto {
  @ApiProperty({ example: 1 })
  itemId: number;

  @ApiProperty({ enum: ['A', 'B'], example: 'A' })
  depositoId: string;

  @ApiProperty({ example: 3 })
  quantidade: number;
}

export class RemessaResponseDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ example: 'REM-2026-001' })
  identificacao: string;

  @ApiProperty({ example: 1 })
  pedidoId: number;

  @ApiProperty({ type: [LinhaRemessaResponseDto] })
  itens: LinhaRemessaResponseDto[];

  @ApiProperty({ example: 4 })
  confirmadaPor: number;

  @ApiProperty({ example: '2026-01-01T10:00:00.000Z' })
  criadaEm: string;

  @ApiProperty({ description: 'true quando é um reenvio idempotente (RN7)', example: false })
  repetida: boolean;
}

export class AjusteResponseDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ example: 1 })
  produtoId: number;

  @ApiProperty({ enum: ['A', 'B'], example: 'A' })
  depositoId: string;

  @ApiProperty({ example: -1 })
  quantidade: number;

  @ApiProperty({ example: 'Avaria identificada no inventário rotativo' })
  motivo: string;

  @ApiProperty({ example: 5 })
  autorId: number;

  @ApiProperty({ example: '2026-01-01T10:00:00.000Z' })
  criadoEm: string;
}

export class MovimentoResponseDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ enum: ['ENTRADA', 'RESERVA', 'LIBERACAO', 'SAIDA', 'AJUSTE'], example: 'RESERVA' })
  tipo: string;

  @ApiProperty({ example: 1 })
  produtoId: number;

  @ApiProperty({ enum: ['A', 'B'], example: 'A' })
  depositoId: string;

  @ApiProperty({ example: 4 })
  quantidade: number;

  @ApiProperty({ enum: ['SEED', 'PEDIDO', 'REMESSA', 'AJUSTE'], example: 'PEDIDO' })
  origemTipo: string;

  @ApiProperty({ example: 1 })
  origemId: number;

  @ApiProperty({ type: Number, nullable: true, example: 1 })
  usuarioId: number | null;

  @ApiProperty({ example: '2026-01-01T10:00:00.000Z' })
  data: string;
}
