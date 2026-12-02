import { INestApplication, ValidationPipe, VersioningType } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { DominioExceptionFilter } from '../src/presentation/filters/dominio-exception.filter.js';

describe('API Distribuidora - Fluxo Completo e Regras de Negócio (RN1 a RN10)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    process.env.DB_PATH = ':memory:';
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api');
    app.enableVersioning({ type: VersioningType.URI });
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
    );
    app.useGlobalFilters(new DominioExceptionFilter());
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('RNF3: Deve retornar 401 quando requisição não envia token', async () => {
    await request(app.getHttpServer()).get('/api/v1/produtos/1/saldos').expect(401);
  });

  it('RN1: Deve consultar saldos iniciais do produto 1 (A=6, B=3)', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/produtos/1/saldos')
      .set('Authorization', 'Bearer token-vendedor')
      .expect(200);

    expect(res.body).toEqual([
      { produtoId: 1, depositoId: 'A', fisico: 6, reservado: 0, disponivel: 6 },
      { produtoId: 1, depositoId: 'B', fisico: 3, reservado: 0, disponivel: 3 },
    ]);
  });

  it('RN9: Estoquista vinculado apenas ao depósito A recebe 404 ao consultar depósito B', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/depositos/B/saldos')
      .set('Authorization', 'Bearer token-estoquista')
      .expect(404);
  });

  it('RN2 e RN3: Disputa de dois pedidos de 4 unidades para 6 disponíveis no depósito A', async () => {
    // Pedido 1: 4 unidades no depósito A -> sucesso (sobram 2 no A)
    const p1 = await request(app.getHttpServer())
      .post('/api/v1/pedidos')
      .set('Authorization', 'Bearer token-vendedor')
      .send({ aceitaParcial: false, itens: [{ produtoId: 1, quantidade: 4, depositoId: 'A' }] })
      .expect(201);

    expect(p1.body.itens[0].alocacoes[0].reservada).toBe(4);

    // Pedido 2 sem aceitar parcial: 4 unidades -> conflito 409
    await request(app.getHttpServer())
      .post('/api/v1/pedidos')
      .set('Authorization', 'Bearer token-vendedor2')
      .send({ aceitaParcial: false, itens: [{ produtoId: 1, quantidade: 4 }] })
      .expect(409);

    // Pedido 2 aceitando parcial: pega 2 do A e 2 do B
    const p2 = await request(app.getHttpServer())
      .post('/api/v1/pedidos')
      .set('Authorization', 'Bearer token-vendedor2')
      .send({ aceitaParcial: true, itens: [{ produtoId: 1, quantidade: 4, depositoId: 'A' }] })
      .expect(201);

    expect(p2.body.itens[0].alocacoes).toHaveLength(2);
  });

  it('RN4, RN5, RN6 e RN7: Separação, cancelamento parcial, remessa e reenvio idempotente', async () => {
    // Separa 3 unidades do Pedido 1 no depósito A
    await request(app.getHttpServer())
      .post('/api/v1/pedidos/1/separacoes')
      .set('Authorization', 'Bearer token-estoquista')
      .send({ itemId: 1, depositoId: 'A', quantidade: 3 })
      .expect(201);

    // Tentar separar mais 2 (só resta 1 reservada) -> 422
    await request(app.getHttpServer())
      .post('/api/v1/pedidos/1/separacoes')
      .set('Authorization', 'Bearer token-estoquista')
      .send({ itemId: 1, depositoId: 'A', quantidade: 2 })
      .expect(422);

    // Expedição confirma remessa de 3 unidades com identificação REM-001
    const rem1 = await request(app.getHttpServer())
      .post('/api/v1/remessas')
      .set('Authorization', 'Bearer token-expedicao')
      .send({
        identificacao: 'REM-001',
        pedidoId: 1,
        itens: [{ itemId: 1, depositoId: 'A', quantidade: 3 }],
      })
      .expect(201);

    expect(rem1.body.repetida).toBe(false);

    // Reenvio da mesma remessa REM-001 após queda de conexão -> 200 sem nova baixa
    const remReplay = await request(app.getHttpServer())
      .post('/api/v1/remessas')
      .set('Authorization', 'Bearer token-expedicao')
      .send({
        identificacao: 'REM-001',
        pedidoId: 1,
        itens: [{ itemId: 1, depositoId: 'A', quantidade: 3 }],
      })
      .expect(200);

    expect(remReplay.body.repetida).toBe(true);

    // Cancelar o restante do Pedido 1 libera apenas a 1 unidade não expedida
    await request(app.getHttpServer())
      .post('/api/v1/pedidos/1/itens/1/cancelamento')
      .set('Authorization', 'Bearer token-vendedor')
      .expect(200);
  });

  it('RN8 e RN10: Ajuste autorizado apenas para SUPERVISOR e auditoria de movimentos', async () => {
    // Vendedor tentando ajustar -> 403
    await request(app.getHttpServer())
      .post('/api/v1/ajustes')
      .set('Authorization', 'Bearer token-vendedor')
      .send({ produtoId: 2, depositoId: 'A', quantidade: -1, motivo: 'Quebra' })
      .expect(403);

    // Supervisor ajustando com motivo -> 201
    await request(app.getHttpServer())
      .post('/api/v1/ajustes')
      .set('Authorization', 'Bearer token-supervisor')
      .send({ produtoId: 2, depositoId: 'A', quantidade: -1, motivo: 'Avaria na movimentação' })
      .expect(201);

    // Histórico de movimentos
    const movs = await request(app.getHttpServer())
      .get('/api/v1/movimentos?produtoId=2&depositoId=A')
      .set('Authorization', 'Bearer token-supervisor')
      .expect(200);

    expect(movs.body.length).toBeGreaterThanOrEqual(2);
  });
});
