import { Controller, Get, Param, ParseIntPipe } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { SaldoService } from '../../application/services/saldo.service.js';
import type { Usuario } from '../../domain/entities.js';
import { ErroResponseDto, SaldoResponseDto } from '../dto/respostas.dto.js';
import { UsuarioAtual } from '../guards/usuario-atual.decorator.js';

@ApiTags('Saldos')
@ApiBearerAuth()
@ApiUnauthorizedResponse({ description: 'Token ausente ou inválido', type: ErroResponseDto })
@Controller({ version: '1' })
export class SaldoController {
  constructor(private readonly saldoService: SaldoService) {}

  @Get('produtos/:produtoId/saldos')
  @ApiOperation({
    summary: 'Consultar saldos (físico, reservado, disponível) de um produto nos depósitos permitidos (RN1)',
  })
  @ApiParam({ name: 'produtoId', type: Number, example: 1 })
  @ApiOkResponse({
    description: 'Saldos calculados por depósito',
    type: SaldoResponseDto,
    isArray: true,
  })
  @ApiBadRequestResponse({ description: 'ID inválido', type: ErroResponseDto })
  @ApiNotFoundResponse({ description: 'Produto não encontrado', type: ErroResponseDto })
  porProduto(@Param('produtoId', ParseIntPipe) produtoId: number, @UsuarioAtual() usuario: Usuario) {
    return this.saldoService.porProduto(produtoId, usuario);
  }

  @Get('depositos/:depositoId/saldos')
  @ApiOperation({ summary: 'Consultar saldos de todos os produtos de um depósito específico (RN1, RN9)' })
  @ApiParam({ name: 'depositoId', type: String, example: 'A' })
  @ApiOkResponse({
    description: 'Saldos dos produtos no depósito',
    type: SaldoResponseDto,
    isArray: true,
  })
  @ApiNotFoundResponse({
    description: 'Depósito não encontrado ou sem vínculo com o usuário',
    type: ErroResponseDto,
  })
  porDeposito(@Param('depositoId') depositoId: string, @UsuarioAtual() usuario: Usuario) {
    return this.saldoService.porDeposito(depositoId, usuario);
  }
}
