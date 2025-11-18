import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { ItemsModule } from './items/items.module';
import { CheckoutModule } from './checkout/checkout.module';

@Module({
  imports: [ItemsModule, CheckoutModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}

