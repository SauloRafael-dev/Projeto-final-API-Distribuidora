import { ArgumentsHost, Catch, ExceptionFilter, HttpStatus } from '@nestjs/common';
import {
  ConflitoError,
  DadosInvalidosError,
  DominioError,
  NaoEncontradoError,
  RegraNegocioError,
} from '../../domain/errors.js';

interface RespostaHttp {
  status(codigo: number): { json(corpo: unknown): void };
}

@Catch(DominioError)
export class DominioExceptionFilter implements ExceptionFilter {
  catch(erro: DominioError, host: ArgumentsHost) {
    const resposta = host.switchToHttp().getResponse<RespostaHttp>();
    const status = this.statusDo(erro);

    resposta.status(status).json({ statusCode: status, message: erro.message });
  }

  private statusDo(erro: DominioError): number {
    if (erro instanceof NaoEncontradoError) return HttpStatus.NOT_FOUND;
    if (erro instanceof ConflitoError) return HttpStatus.CONFLICT;
    if (erro instanceof RegraNegocioError) return HttpStatus.UNPROCESSABLE_ENTITY;
    if (erro instanceof DadosInvalidosError) return HttpStatus.BAD_REQUEST;
    return HttpStatus.INTERNAL_SERVER_ERROR;
  }
}
