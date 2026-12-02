import { ValidationPipe, VersioningType } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module.js';
import { DominioExceptionFilter } from './presentation/filters/dominio-exception.filter.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Versionamento por URI: prefixo /api + versão do controller (v1) => /api/v1/...
  app.setGlobalPrefix('api');
  app.enableVersioning({ type: VersioningType.URI });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  app.useGlobalFilters(new DominioExceptionFilter());

 const config = new DocumentBuilder()
  .setTitle('API Distribuidora com Dois Depósitos (Caso 04A)')
  .setDescription(
  'Projeto Final - Desenvolvimento de APIs Back-End. Controle de saldo físico, reservado e disponível, separações, remessas idempotentes e auditoria de movimentos.',
)
  .setVersion('1.0.0')
  .addBearerAuth()
  .setLicense('MIT', 'https://opensource.org/licenses/MIT')
  .addServer('http://localhost:3000', 'Servidor local')
  .build();

  const document = SwaggerModule.createDocument(app, config, {
    operationIdFactory: (controllerKey, methodKey) =>
      `${controllerKey.replace('Controller', '')}_${methodKey}`,
  });
  SwaggerModule.setup('docs', app, document);

  await app.listen(process.env.PORT ?? 3000);
}
await bootstrap();