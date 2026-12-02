import { Body, Controller, Get, HttpCode, Param, ParseIntPipe, Post } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';
import { PedidoService } from '../../application/services/pedido.service.js';
import type { Usuario } from '../../domain/entities.js';
import { CriarPedidoDto } from '../dto/criar-pedido.dto.js';
import { ErroResponseDto, PedidoResponseDto } from '../dto/respostas.dto.js';
import { SepararItemDto } from '../dto/separar-item.dto.js';
import { Perfis } from '../guards/perfis.decorator.js';
import { UsuarioAtual } from '../guards/usuario-atual.decorator.js';
import { paraRespostaPedido } from '../mappers/pedido-response.mapper.js';

@ApiTags('Pedidos e Separações')
@ApiBearerAuth()
@ApiUnauthorizedResponse({ description: 'Token ausente ou inválido', type: ErroResponseDto })
@Controller({ path: 'pedidos', version: '1' })
export class PedidoController {
  constructor(private readonly pedidoService: PedidoService) {}

  @Post()
  @Perfis('VENDEDOR')
  @ApiOperation({ summary: 'Criar pedido e reservar estoque (RN2, RN3 - Apenas VENDEDOR)' })
  @ApiCreatedResponse({ description: 'Pedido criado e estoque reservado', type: PedidoResponseDto })
  @ApiBadRequestResponse({ description: 'Dados inválidos', type: ErroResponseDto })
  @ApiForbiddenResponse({ description: 'Perfil sem permissão', type: ErroResponseDto })
  @ApiNotFoundResponse({ description: 'Produto ou depósito não encontrado', type: ErroResponseDto })
  @ApiConflictResponse({ description: 'Estoque disponível insuficiente', type: ErroResponseDto })
  async criar(@Body() dto: CriarPedidoDto, @UsuarioAtual() usuario: Usuario) {
    const pedido = await this.pedidoService.criar(usuario, dto);
    return paraRespostaPedido(pedido);
  }

  @Get(':id')
  @Perfis('VENDEDOR', 'SUPERVISOR')
  @ApiOperation({ summary: 'Consultar detalhes do pedido (Dono ou SUPERVISOR)' })
  @ApiParam({ name: 'id', type: Number, example: 1 })
  @ApiOkResponse({ description: 'Detalhes do pedido', type: PedidoResponseDto })
  @ApiBadRequestResponse({ description: 'ID inválido', type: ErroResponseDto })
  @ApiForbiddenResponse({ description: 'Perfil sem permissão', type: ErroResponseDto })
  @ApiNotFoundResponse({
    description: 'Pedido não encontrado ou pertence a outro vendedor',
    type: ErroResponseDto,
  })
  async buscar(@Param('id', ParseIntPipe) id: number, @UsuarioAtual() usuario: Usuario) {
    const pedido = await this.pedidoService.buscar(usuario, id);
    return paraRespostaPedido(pedido);
  }

  @Post(':id/separacoes')
  @Perfis('ESTOQUISTA')
  @ApiOperation({ summary: 'Registrar separação de item por depósito (RN4, RN9 - Apenas ESTOQUISTA)' })
  @ApiParam({ name: 'id', type: Number, example: 1 })
  @ApiCreatedResponse({ description: 'Separação registrada com sucesso', type: PedidoResponseDto })
  @ApiBadRequestResponse({ description: 'ID ou dados inválidos', type: ErroResponseDto })
  @ApiForbiddenResponse({ description: 'Perfil sem permissão', type: ErroResponseDto })
  @ApiNotFoundResponse({
    description: 'Pedido, item ou depósito não encontrado/sem acesso',
    type: ErroResponseDto,
  })
  @ApiUnprocessableEntityResponse({
    description: 'Quantidade excede o saldo reservado',
    type: ErroResponseDto,
  })
  async separar(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: SepararItemDto,
    @UsuarioAtual() usuario: Usuario,
  ) {
    const pedido = await this.pedidoService.separar(usuario, id, dto);
    return paraRespostaPedido(pedido);
  }

  @Post(':id/itens/:itemId/cancelamento')
  @HttpCode(200)
  @Perfis('VENDEDOR')
  @ApiOperation({ summary: 'Cancelar item não expedido e liberar reserva (RN5 - Apenas VENDEDOR)' })
  @ApiParam({ name: 'id', type: Number, example: 1 })
  @ApiParam({ name: 'itemId', type: Number, example: 1 })
  @ApiOkResponse({ description: 'Item cancelado e reserva liberada', type: PedidoResponseDto })
  @ApiBadRequestResponse({ description: 'ID inválido', type: ErroResponseDto })
  @ApiForbiddenResponse({ description: 'Perfil sem permissão', type: ErroResponseDto })
  @ApiNotFoundResponse({ description: 'Pedido ou item não encontrado', type: ErroResponseDto })
  @ApiConflictResponse({ description: 'Item já cancelado ou já expedido', type: ErroResponseDto })
  async cancelarItem(
    @Param('id', ParseIntPipe) id: number,
    @Param('itemId', ParseIntPipe) itemId: number,
    @UsuarioAtual() usuario: Usuario,
  ) {
    const pedido = await this.pedidoService.cancelarItem(usuario, id, itemId);
    return paraRespostaPedido(pedido);
  }
}
