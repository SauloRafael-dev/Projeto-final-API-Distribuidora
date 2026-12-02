import type { Usuario } from '../../domain/entities.js';

export interface RequisicaoAutenticada {
  headers: Record<string, string | undefined>;
  usuario?: Usuario;
}
