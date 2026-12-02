import {
  CanActivate,
  ExecutionContext,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import {
  USUARIO_REPOSITORY,
  type UsuarioRepository,
} from '../../domain/repositories/distribuidora.repository.js';
import type { RequisicaoAutenticada } from './requisicao-autenticada.js';

@Injectable()
export class AutenticacaoGuard implements CanActivate {
  constructor(
    @Inject(USUARIO_REPOSITORY)
    private readonly usuarios: UsuarioRepository,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requisicao = context.switchToHttp().getRequest<RequisicaoAutenticada>();
    const [tipo, token] = (requisicao.headers.authorization ?? '').split(' ');
    const usuario = tipo === 'Bearer' && token ? await this.usuarios.buscarPorToken(token) : null;

    if (!usuario) {
      throw new UnauthorizedException('Token ausente ou inválido');
    }

    requisicao.usuario = usuario;
    return true;
  }
}
