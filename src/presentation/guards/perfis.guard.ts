import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Perfil } from '../../domain/tipos.js';
import type { RequisicaoAutenticada } from './requisicao-autenticada.js';

@Injectable()
export class PerfisGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const perfis = this.reflector.getAllAndOverride<Perfil[] | undefined>('perfis', [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!perfis) return true;

    const { usuario } = context.switchToHttp().getRequest<RequisicaoAutenticada>();
    if (!usuario || !perfis.includes(usuario.perfil)) {
      throw new ForbiddenException('Perfil sem permissão para esta operação');
    }

    return true;
  }
}
