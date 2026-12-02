import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { crearBaseSiNoExiste } from './database/crear-base.js';

async function bootstrap() {
  await crearBaseSiNoExiste();

  const app = await NestFactory.create(AppModule);
  app.enableCors();
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  const puerto = Number(process.env.PORT ?? 3000);
  await app.listen(puerto);
  console.log(`ajedrez-back escuchando en http://localhost:${puerto}`);
}
await bootstrap();
