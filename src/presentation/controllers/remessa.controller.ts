import { Body, Controller, Post, Res } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';
import { RemessaService } from '../../application/services/remessa.service.js';
import type { Usuario } from '../../domain/entities.js';
import { ConfirmarRemessaDto } from '../dto/confirmar-remessa.dto.js';
import { ErroResponseDto, RemessaResponseDto } from '../dto/respostas.dto.js';
import { Perfis } from '../guards/perfis.decorator.js';
import { UsuarioAtual } from '../guards/usuario-atual.decorator.js';

@ApiTags('Remessas (Expedição)')
@ApiBearerAuth()
@ApiUnauthorizedResponse({ description: 'Token ausente ou inválido', type: ErroResponseDto })
@Controller({ path: 'remessas', version: '1' })
export class RemessaController {
  constructor(private readonly remessaService: RemessaService) {}

  @Post()
  @Perfis('EXPEDICAO')
  @ApiOperation({ summary: 'Confirmar remessa de saída com idempotência (RN6, RN7 - Apenas EXPEDICAO)' })
  @ApiCreatedResponse({
    description: 'Remessa confirmada e estoque físico baixado',
    type: RemessaResponseDto,
  })
  @ApiOkResponse({
    description: 'Reenvio idempotente: retorna a remessa original sem nova baixa (repetida = true)',
    type: RemessaResponseDto,
  })
  @ApiBadRequestResponse({ description: 'Dados inválidos', type: ErroResponseDto })
  @ApiForbiddenResponse({ description: 'Perfil sem permissão', type: ErroResponseDto })
  @ApiNotFoundResponse({
    description: 'Pedido, item ou depósito não encontrado/sem acesso',
    type: ErroResponseDto,
  })
  @ApiConflictResponse({
    description: 'Mesma identificação usada com payload divergente',
    type: ErroResponseDto,
  })
  @ApiUnprocessableEntityResponse({
    description: 'Quantidade superior ao volume separado',
    type: ErroResponseDto,
  })
  async confirmar(
    @Body() dto: ConfirmarRemessaDto,
    @UsuarioAtual() usuario: Usuario,
    @Res({ passthrough: true }) resposta: { status(codigo: number): unknown },
  ) {
    const { remessa, repetida } = await this.remessaService.confirmar(usuario, dto);
    if (repetida) resposta.status(200);

    return { ...remessa, repetida };
  }
}
