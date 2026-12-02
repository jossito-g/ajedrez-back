import { Global, Module } from '@nestjs/common';
import { CambiosService } from './cambios.service.js';

@Global()
@Module({
  providers: [CambiosService],
  exports: [CambiosService],
})
export class CambiosModule {}
