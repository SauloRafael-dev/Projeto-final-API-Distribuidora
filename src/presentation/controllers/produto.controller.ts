import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Post,
  Put,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { ProdutoService } from '../../application/services/produto.service.js';
import { AtualizarProdutoDto, CriarProdutoDto } from '../dto/produto.dto.js';
import { ErroResponseDto, ProdutoResponseDto } from '../dto/respostas.dto.js';
import { Perfis } from '../guards/perfis.decorator.js';

@ApiTags('Produtos')
@ApiBearerAuth()
@ApiUnauthorizedResponse({ description: 'Token ausente ou inválido', type: ErroResponseDto })
@Controller({ path: 'produtos', version: '1' })
export class ProdutoController {
  constructor(private readonly produtoService: ProdutoService) {}

  @Post()
  @Perfis('SUPERVISOR')
  @ApiOperation({ summary: 'Cadastrar novo produto no catálogo (Apenas SUPERVISOR)' })
  @ApiCreatedResponse({ description: 'Produto criado com sucesso', type: ProdutoResponseDto })
  @ApiBadRequestResponse({ description: 'Dados inválidos', type: ErroResponseDto })
  @ApiForbiddenResponse({ description: 'Perfil sem permissão', type: ErroResponseDto })
  criar(@Body() dto: CriarProdutoDto) {
    return this.produtoService.criar(dto);
  }

  @Get()
  @ApiOperation({ summary: 'Listar todos os produtos cadastrados' })
  @ApiOkResponse({
    description: 'Lista de produtos retornada com sucesso',
    type: ProdutoResponseDto,
    isArray: true,
  })
  listar() {
    return this.produtoService.listar();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Buscar detalhes de um produto por ID' })
  @ApiParam({ name: 'id', type: Number, example: 1 })
  @ApiOkResponse({ description: 'Produto encontrado', type: ProdutoResponseDto })
  @ApiBadRequestResponse({ description: 'ID inválido', type: ErroResponseDto })
  @ApiNotFoundResponse({ description: 'Produto não encontrado', type: ErroResponseDto })
  buscar(@Param('id', ParseIntPipe) id: number) {
    return this.produtoService.buscarPorId(id);
  }

  @Put(':id')
  @Perfis('SUPERVISOR')
  @ApiOperation({ summary: 'Atualizar cadastro de um produto (Apenas SUPERVISOR)' })
  @ApiParam({ name: 'id', type: Number, example: 1 })
  @ApiOkResponse({ description: 'Produto atualizado com sucesso', type: ProdutoResponseDto })
  @ApiBadRequestResponse({ description: 'ID ou dados inválidos', type: ErroResponseDto })
  @ApiForbiddenResponse({ description: 'Perfil sem permissão', type: ErroResponseDto })
  @ApiNotFoundResponse({ description: 'Produto não encontrado', type: ErroResponseDto })
  atualizar(@Param('id', ParseIntPipe) id: number, @Body() dto: AtualizarProdutoDto) {
    return this.produtoService.atualizar(id, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  @Perfis('SUPERVISOR')
  @ApiOperation({ summary: 'Remover produto sem movimentações (Apenas SUPERVISOR)' })
  @ApiParam({ name: 'id', type: Number, example: 3 })
  @ApiNoContentResponse({ description: 'Produto removido com sucesso (sem conteúdo)' })
  @ApiBadRequestResponse({ description: 'ID inválido', type: ErroResponseDto })
  @ApiForbiddenResponse({ description: 'Perfil sem permissão', type: ErroResponseDto })
  @ApiNotFoundResponse({ description: 'Produto não encontrado', type: ErroResponseDto })
  @ApiConflictResponse({
    description: 'Produto possui movimentações de estoque',
    type: ErroResponseDto,
  })
  remover(@Param('id', ParseIntPipe) id: number) {
    return this.produtoService.remover(id);
  }
}
