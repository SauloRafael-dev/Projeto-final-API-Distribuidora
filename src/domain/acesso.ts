import type { Usuario } from './entities.js';
import { NaoEncontradoError } from './errors.js';

export function exigirAcessoAoDeposito(usuario: Usuario, depositoId: string): void {
  if (!usuario.depositos.includes(depositoId)) {
    throw new NaoEncontradoError(`Depósito ${depositoId} não encontrado`);
  }
}
