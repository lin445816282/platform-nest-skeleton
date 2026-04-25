import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe, Logger } from '@nestjs/common';
import { SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import compression from 'compression';
import { registerInstrumentations } from '@opentelemetry/instrumentation';
import { HttpInstrumentation } from '@opentelemetry/instrumentation-http';
import { NodeTracerProvider, BatchSpanProcessor, ConsoleSpanExporter } from '@opentelemetry/sdk-trace-node';
import { Resource } from '@opentelemetry/resources';
import { SemanticResourceAttributes } from '@opentelemetry/semantic-conventions';
import { swaggerConfig, swaggerCustomOptions } from './config/swagger.config';

async function bootstrap() {
  const provider = new NodeTracerProvider({
    resource: new Resource({ [SemanticResourceAttributes.SERVICE_NAME]: 'platform-api' }),
  });
  provider.addSpanProcessor(new BatchSpanProcessor(new ConsoleSpanExporter()));
  provider.register();
  registerInstrumentations({ instrumentations: [new HttpInstrumentation()] });

  const app = await NestFactory.create(AppModule, { 
    logger: ['error', 'warn', 'log', 'debug'],
    cors: true,
  });

  app.use(helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        scriptSrc: ["'self'", "'unsafe-inline'"],
      },
    },
  }));
  app.use(compression());

  app.useGlobalPipes(new ValidationPipe({ 
    whitelist: true, 
    forbidNonWhitelisted: true, 
    transform: true,
    transformOptions: {
      enableImplicitConversion: true,
    },
  }));

  app.setGlobalPrefix('api/v1');

  const allowedOrigins = process.env.CORS_ORIGINS?.split(',') || ['http://localhost:3000', 'http://localhost:8080'];
  app.enableCors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error('Not allowed by CORS'));
      }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'Accept', 'x-app-key', 'x-timestamp', 'x-nonce', 'x-signature', 'x-idempotency-key'],
    exposedHeaders: ['X-Request-Id', 'X-Response-Time'],
  });

  if (process.env.NODE_ENV !== 'production') {
    const document = SwaggerModule.createDocument(app, swaggerConfig);
    SwaggerModule.setup('api-docs', app, document, swaggerCustomOptions);
  }

  const port = process.env.PORT || 3000;
  await app.listen(port);
  
  Logger.log(`馃殌 Platform API 鍚姩鎴愬姛`, 'Bootstrap');
  Logger.log(`馃摎 鏂囨。鍦板潃: http://localhost:${port}/api-docs`, 'Bootstrap');
  Logger.log(`馃寪 鏈嶅姟鍦板潃: http://localhost:${port}/api/v1`, 'Bootstrap');
  Logger.log(`鈿欙笍  鐜: ${process.env.NODE_ENV || 'development'}`, 'Bootstrap');
}
bootstrap();