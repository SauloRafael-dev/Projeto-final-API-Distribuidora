import { Controller, Get, ParseIntPipe, Query } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiQuery,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { MovimentoService } from '../../application/services/movimento.service.js';
import type { Usuario } from '../../domain/entities.js';
import { ErroResponseDto, MovimentoResponseDto } from '../dto/respostas.dto.js';
import { Perfis } from '../guards/perfis.decorator.js';
import { UsuarioAtual } from '../guards/usuario-atual.decorator.js';

@ApiTags('Movimentos (Auditoria)')
@ApiBearerAuth()
@ApiUnauthorizedResponse({ description: 'Token ausente ou inválido', type: ErroResponseDto })
@Controller({ path: 'movimentos', version: '1' })
export class MovimentoController {
  constructor(private readonly movimentoService: MovimentoService) {}

  @Get()
  @Perfis('SUPERVISOR')
  @ApiOperation({ summary: 'Consultar histórico imutável de movimentos de estoque (RN10 - Apenas SUPERVISOR)' })
  @ApiQuery({ name: 'produtoId', required: false, type: Number, example: 1 })
  @ApiQuery({ name: 'depositoId', required: false, type: String, example: 'A' })
  @ApiOkResponse({
    description: 'Lista cronológica de movimentos',
    type: MovimentoResponseDto,
    isArray: true,
  })
  @ApiBadRequestResponse({ description: 'produtoId inválido', type: ErroResponseDto })
  @ApiForbiddenResponse({ description: 'Perfil sem permissão', type: ErroResponseDto })
  @ApiNotFoundResponse({ description: 'Depósito sem vínculo com o usuário', type: ErroResponseDto })
  listar(
    @UsuarioAtual() usuario: Usuario,
    @Query('produtoId', new ParseIntPipe({ optional: true })) produtoId?: number,
    @Query('depositoId') depositoId?: string,
  ) {
    return this.movimentoService.listar(usuario, { produtoId, depositoId });
  }
}
