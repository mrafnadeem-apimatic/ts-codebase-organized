import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { PaypalService, CreateOrderDto } from './paypal.service';

@Controller('paypal')
export class PaypalController {
  constructor(private readonly paypalService: PaypalService) {}

  @Post('orders')
  createOrder(@Body() body: CreateOrderDto) {
    return this.paypalService.createOrder(body);
  }

  @Post('orders/:id/capture')
  captureOrder(@Param('id') id: string) {
    return this.paypalService.captureOrder(id);
  }

  @Get('orders/:id')
  getOrder(@Param('id') id: string) {
    return this.paypalService.getOrder(id);
  }
}


