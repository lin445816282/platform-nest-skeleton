import { DocumentBuilder, SwaggerCustomOptions } from '@nestjs/swagger';

export const swaggerConfig = new DocumentBuilder()
  .setTitle('Enterprise Platform API')
  .setDescription('Enterprise platform API documentation')
  .setVersion('1.0.0')
  .setContact('Platform Team', 'https://platform.com', 'dev@platform.com')
  .setLicense('MIT', 'https://opensource.org/licenses/MIT')
  .addServer('https://api.platform.com/v1')
  .addServer('https://staging-api.platform.com/v1')
  .addServer('https://dev-api.platform.com/v1')
  .addServer('http://localhost:3000/api')
  .addBearerAuth(
    {
      type: 'http',
      scheme: 'bearer',
      bearerFormat: 'JWT',
      description: 'Access Token',
    },
    'BearerAuth',
  )
  .addApiKey(
    {
      type: 'apiKey',
      in: 'header',
      name: 'x-app-key',
      description: 'API key authentication',
    },
    'OpenApiHmac',
  )
  .addTag('Auth')
  .addTag('DynamicCRUD')
  .addTag('Dashboard')
  .addTag('OpenAPI')
  .addTag('Audit')
  .addTag('Governance')
  .build();

export const swaggerCustomOptions: SwaggerCustomOptions = {
  swaggerOptions: {
    persistAuthorization: true,
    docExpansion: 'none',
    filter: true,
    showRequestDuration: true,
    tryItOutEnabled: true,
    displayOperationId: true,
    defaultModelsExpandDepth: 2,
    defaultModelExpandDepth: 2,
  },
  customSiteTitle: 'Enterprise Platform API Documentation',
  customfavIcon: 'https://platform.com/favicon.ico',
  customCss: `
    .swagger-ui .topbar { display: none }
    .swagger-ui .info { margin: 20px 0 }
    .swagger-ui .scheme-container { margin: 20px 0 }
  `,
  customJs: '',
};
