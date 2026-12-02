import { SetMetadata } from '@nestjs/common';
import type { Perfil } from '../../domain/tipos.js';

export const Perfis = (...perfis: Perfil[]) => SetMetadata('perfis', perfis);
