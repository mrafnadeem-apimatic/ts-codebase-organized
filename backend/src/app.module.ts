import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { ItemsModule } from './items/items.module';
import { PaypalModule } from './paypal/paypal.module';

@Module({
  imports: [ItemsModule, PaypalModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}

