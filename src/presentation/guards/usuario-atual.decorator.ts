import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { RequisicaoAutenticada } from './requisicao-autenticada.js';

export const UsuarioAtual = createParamDecorator(
  (_dados: unknown, context: ExecutionContext) =>
    context.switchToHttp().getRequest<RequisicaoAutenticada>().usuario,
);
