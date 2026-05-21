import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { INestApplication } from '@nestjs/common';
import { AUTHORIZATION_HEADER_KEY } from '../constants/api-header.constant';

export function SwaggerInitializer(app: INestApplication, swaggerPath: string) {
  const config = new DocumentBuilder()
    .setTitle('Landwise API')
    .setDescription("The Landwise API's Swagger documentation")
    .setVersion('1.0')
    .addSecurity(AUTHORIZATION_HEADER_KEY, {
      type: 'apiKey',
      description: 'Api Authorization',
      name: AUTHORIZATION_HEADER_KEY,
      in: 'header',
    })
    .build();
  const swaggerDocument = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup(swaggerPath, app, swaggerDocument);
}
