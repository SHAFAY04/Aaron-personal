import * as dotenv from 'dotenv';
dotenv.config();
import { NestFactory, Reflector } from '@nestjs/core';
import { ClassSerializerInterceptor, ValidationPipe } from '@nestjs/common';
import { json, urlencoded } from 'express';
import { AppModule } from './app.module';
import { AppEnv } from './helpers/env.helper';
import { SwaggerInitializer } from './helpers/swagger.helper';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  console.log('Current Working Directory:', process.cwd());

  // App Customization

  // Increase payload size limit (Express defaults to 100KB)
  app.use(json({ limit: '10mb' }));
  app.use(urlencoded({ extended: true, limit: '10mb' }));

  // Enable CORS
  app.enableCors();

  // To exclude password like fields from responses
  app.useGlobalInterceptors(new ClassSerializerInterceptor(app.get(Reflector)));

  // Apply the ValidationPipe globally
  app.useGlobalPipes(new ValidationPipe({ transform: true }));

  // Swagger
  const swaggerPath = AppEnv('SWAGGER_PATH', 'api');
  SwaggerInitializer(app, swaggerPath);

  const appPort = parseInt(AppEnv('APP_PORT', '3000'));
  await app.listen(appPort);

  console.log(`Running On Port: ${appPort}`);
  console.log(`Swagger Running At: http://localhost:${appPort}/${swaggerPath}`);
}

bootstrap().catch((err) => {
  console.error('Error during bootstrap', err);
  process.exit(1);
});
