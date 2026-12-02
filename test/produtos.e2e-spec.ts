import { INestApplication, ValidationPipe, VersioningType } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { DominioExceptionFilter } from '../src/presentation/filters/dominio-exception.filter.js';

const SUPERVISOR = 'Bearer token-supervisor';
const VENDEDOR = 'Bearer token-vendedor';

describe('API Distribuidora - CRUD de Produtos, validações e códigos HTTP', () => {
  let app: INestApplication;

  beforeAll(async () => {
    process.env.DB_PATH = ':memory:';
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();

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

  it('401: token inválido é rejeitado', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/produtos')
      .set('Authorization', 'Bearer token-inexistente')
      .expect(401);
  });

  it('201: SUPERVISOR cadastra produto e a resposta traz o id gerado', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/v1/produtos')
      .set('Authorization', SUPERVISOR)
      .send({ nome: 'Chave de fenda Philips', descricao: 'Haste em aço' })
      .expect(201);

    expect(res.body).toMatchObject({ nome: 'Chave de fenda Philips', ativo: true });
    expect(typeof res.body.id).toBe('number');
  });

  it('403: VENDEDOR não pode cadastrar produto', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/produtos')
      .set('Authorization', VENDEDOR)
      .send({ nome: 'Produto proibido' })
      .expect(403);
  });

  it('400: nome ausente, tipo incorreto e atributo extra são rejeitados pelo ValidationPipe', async () => {
    const http = app.getHttpServer();

    await request(http).post('/api/v1/produtos').set('Authorization', SUPERVISOR).send({}).expect(400);
    await request(http)
      .post('/api/v1/produtos')
      .set('Authorization', SUPERVISOR)
      .send({ nome: 123 })
      .expect(400);
    await request(http)
      .post('/api/v1/produtos')
      .set('Authorization', SUPERVISOR)
      .send({ nome: 'Válido', campoExtra: 'x' })
      .expect(400);
  });

  it('200: lista e consulta produto por id; 404 para inexistente; 400 para id textual', async () => {
    const http = app.getHttpServer();

    const lista = await request(http).get('/api/v1/produtos').set('Authorization', VENDEDOR).expect(200);
    expect(Array.isArray(lista.body)).toBe(true);
    expect(lista.body.length).toBeGreaterThanOrEqual(2);

    await request(http).get('/api/v1/produtos/1').set('Authorization', VENDEDOR).expect(200);
    await request(http).get('/api/v1/produtos/9999').set('Authorization', VENDEDOR).expect(404);
    await request(http).get('/api/v1/produtos/abc').set('Authorization', VENDEDOR).expect(400);
  });

  it('200/404: atualiza produto (PUT) preservando campos não enviados', async () => {
    const http = app.getHttpServer();

    const res = await request(http)
      .put('/api/v1/produtos/1')
      .set('Authorization', SUPERVISOR)
      .send({ descricao: 'Descrição atualizada' })
      .expect(200);

    expect(res.body).toMatchObject({ id: 1, descricao: 'Descrição atualizada', ativo: true });
    expect(res.body.nome).toBeTruthy();

    await request(http)
      .put('/api/v1/produtos/9999')
      .set('Authorization', SUPERVISOR)
      .send({ descricao: 'x' })
      .expect(404);
  });

  it('204/404/409: remove produto sem movimentação; bloqueia produto com histórico de estoque', async () => {
    const http = app.getHttpServer();

    const criado = await request(http)
      .post('/api/v1/produtos')
      .set('Authorization', SUPERVISOR)
      .send({ nome: 'Produto descartável' })
      .expect(201);

    await request(http)
      .delete(`/api/v1/produtos/${criado.body.id}`)
      .set('Authorization', SUPERVISOR)
      .expect(204);
    await request(http)
      .get(`/api/v1/produtos/${criado.body.id}`)
      .set('Authorization', SUPERVISOR)
      .expect(404);

    // Produto 1 possui movimentos de ENTRADA do seed -> 409.
    await request(http).delete('/api/v1/produtos/1').set('Authorization', SUPERVISOR).expect(409);
  });

  it('403: apenas SUPERVISOR consulta o histórico de movimentos', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/movimentos')
      .set('Authorization', VENDEDOR)
      .expect(403);
  });
});
