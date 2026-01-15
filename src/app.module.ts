import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { TenantsModule } from './modules/tenants/tenants.module';
import { BillingModule } from './modules/billing/billing.module';
import { MailModule } from './modules/mail/mail.module';
import { CommonModule } from './common/common.module';
import { DatabaseModule } from './database/database.module';
import { appConfig, authConfig, databaseConfig, mailConfig } from './config';
import paymentConfig from './config/payment.config';
import { ConfigModule, ConfigService } from '@nestjs/config';
import {TypeOrmModule} from '@nestjs/typeorm';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal:true,
      load:[appConfig,databaseConfig,authConfig,mailConfig,paymentConfig],
      envFilePath:'.env'
    }),
    TypeOrmModule.forRootAsync({
      imports:[ConfigModule],
      inject:[ConfigService],
      useFactory: (configService:ConfigService) => ({
        type:'postgres',
        host: configService.get('database.host'),
        port: configService.get('database.port'),
        username: configService.get('database.username'),
        password: configService.get('database.password'),
        database: configService.get('database.database'),
        autoLoadEntities: true, // Automatically load entities
        synchronize: configService.get('app.nodeEnv') === 'development', // Auto-sync in dev only!
        logging: configService.get('app.nodeEnv') === 'development',
      }),
    }),
    AuthModule,
    UsersModule,
    TenantsModule,
    BillingModule,
    MailModule,
    CommonModule
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
