import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AjusteService } from './application/services/ajuste.service.js';
import { MovimentoService } from './application/services/movimento.service.js';
import { PedidoService } from './application/services/pedido.service.js';
import { ProdutoService } from './application/services/produto.service.js';
import { RemessaService } from './application/services/remessa.service.js';
import { SaldoService } from './application/services/saldo.service.js';
import {
  AJUSTE_REPOSITORY,
  MOVIMENTO_REPOSITORY,
  PEDIDO_REPOSITORY,
  PRODUTO_REPOSITORY,
  REMESSA_REPOSITORY,
  USUARIO_REPOSITORY,
} from './domain/repositories/distribuidora.repository.js';
import { AjusteEntity } from './infrastructure/database/entities/ajuste.entity.js';
import { MovimentoEntity } from './infrastructure/database/entities/movimento.entity.js';
import {
  AlocacaoEntity,
  ItemPedidoEntity,
  PedidoEntity,
  SeparacaoEntity,
} from './infrastructure/database/entities/pedido.entity.js';
import { ProdutoEntity } from './infrastructure/database/entities/produto.entity.js';
import { RemessaEntity } from './infrastructure/database/entities/remessa.entity.js';
import { UsuarioEntity } from './infrastructure/database/entities/usuario.entity.js';
import {
  TypeOrmAjusteRepository,
  TypeOrmMovimentoRepository,
  TypeOrmPedidoRepository,
  TypeOrmProdutoRepository,
  TypeOrmRemessaRepository,
  TypeOrmUsuarioRepository,
} from './infrastructure/database/repositories/typeorm.repositories.js';
import { SeedService } from './infrastructure/database/seed.service.js';
import { AjusteController } from './presentation/controllers/ajuste.controller.js';
import { MovimentoController } from './presentation/controllers/movimento.controller.js';
import { PedidoController } from './presentation/controllers/pedido.controller.js';
import { ProdutoController } from './presentation/controllers/produto.controller.js';
import { RemessaController } from './presentation/controllers/remessa.controller.js';
import { SaldoController } from './presentation/controllers/saldo.controller.js';
import { AutenticacaoGuard } from './presentation/guards/autenticacao.guard.js';
import { PerfisGuard } from './presentation/guards/perfis.guard.js';

@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: 'sqlite',
      database: process.env.DB_PATH || 'distribuidora.sqlite',
      entities: [
        UsuarioEntity,
        ProdutoEntity,
        MovimentoEntity,
        PedidoEntity,
        ItemPedidoEntity,
        AlocacaoEntity,
        SeparacaoEntity,
        RemessaEntity,
        AjusteEntity,
      ],
      synchronize: true,
    }),
    TypeOrmModule.forFeature([
      UsuarioEntity,
      ProdutoEntity,
      MovimentoEntity,
      PedidoEntity,
      ItemPedidoEntity,
      AlocacaoEntity,
      SeparacaoEntity,
      RemessaEntity,
      AjusteEntity,
    ]),
  ],
  controllers: [
    ProdutoController,
    SaldoController,
    PedidoController,
    RemessaController,
    AjusteController,
    MovimentoController,
  ],
  providers: [
    SeedService,
    ProdutoService,
    SaldoService,
    MovimentoService,
    PedidoService,
    RemessaService,
    AjusteService,
    { provide: USUARIO_REPOSITORY, useClass: TypeOrmUsuarioRepository },
    { provide: PRODUTO_REPOSITORY, useClass: TypeOrmProdutoRepository },
    { provide: MOVIMENTO_REPOSITORY, useClass: TypeOrmMovimentoRepository },
    { provide: PEDIDO_REPOSITORY, useClass: TypeOrmPedidoRepository },
    { provide: REMESSA_REPOSITORY, useClass: TypeOrmRemessaRepository },
    { provide: AJUSTE_REPOSITORY, useClass: TypeOrmAjusteRepository },
    { provide: APP_GUARD, useClass: AutenticacaoGuard },
    { provide: APP_GUARD, useClass: PerfisGuard },
  ],
})
export class AppModule {}
