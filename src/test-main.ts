// @ts-nocheck

import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';

import { TestAppModule } from './test-app.module';
import { testAppConfig } from './config/test.config';

async function bootstrap() {
  console.log('Starting test application');

  const app = await NestFactory.create(TestAppModule, {
    logger: ['log', 'error', 'warn'],
  });

  app.enableCors(testAppConfig.cors);

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  const port = testAppConfig.port;
  await app.listen(port);

  console.log(`Test application started on port ${port}`);
  console.log(`App name: ${testAppConfig.name}`);
  console.log(`App version: ${testAppConfig.version}`);
}

bootstrap().catch((err) => {
  console.error('Failed to start test application', err);
  process.exit(1);
});
