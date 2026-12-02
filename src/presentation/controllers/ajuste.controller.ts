import { Body, Controller, Post } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';
import { AjusteService } from '../../application/services/ajuste.service.js';
import type { Usuario } from '../../domain/entities.js';
import { RegistrarAjusteDto } from '../dto/registrar-ajuste.dto.js';
import { AjusteResponseDto, ErroResponseDto } from '../dto/respostas.dto.js';
import { Perfis } from '../guards/perfis.decorator.js';
import { UsuarioAtual } from '../guards/usuario-atual.decorator.js';

@ApiTags('Ajustes de Inventário')
@ApiBearerAuth()
@ApiUnauthorizedResponse({ description: 'Token ausente ou inválido', type: ErroResponseDto })
@Controller({ path: 'ajustes', version: '1' })
export class AjusteController {
  constructor(private readonly ajusteService: AjusteService) {}

  @Post()
  @Perfis('SUPERVISOR')
  @ApiOperation({ summary: 'Registrar ajuste manual de saldo com motivo (RN8 - Apenas SUPERVISOR)' })
  @ApiCreatedResponse({ description: 'Ajuste registrado e movimento gerado', type: AjusteResponseDto })
  @ApiBadRequestResponse({ description: 'Motivo ausente ou quantidade inválida', type: ErroResponseDto })
  @ApiForbiddenResponse({ description: 'Apenas SUPERVISOR pode realizar ajustes', type: ErroResponseDto })
  @ApiNotFoundResponse({ description: 'Produto ou depósito não encontrado', type: ErroResponseDto })
  @ApiUnprocessableEntityResponse({
    description: 'Ajuste deixaria saldo físico menor que o reservado',
    type: ErroResponseDto,
  })
  registrar(@Body() dto: RegistrarAjusteDto, @UsuarioAtual() usuario: Usuario) {
    return this.ajusteService.registrar(usuario, dto);
  }
}
