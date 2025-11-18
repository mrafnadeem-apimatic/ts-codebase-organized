import { Controller, Post, Get, Body, Param } from '@nestjs/common';
import { PayPalService } from './paypal.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { CaptureOrderDto } from './dto/capture-order.dto';

@Controller('paypal')
export class PayPalController {
  constructor(private readonly paypalService: PayPalService) {}

  @Post('orders')
  async createOrder(@Body() createOrderDto: CreateOrderDto) {
    return this.paypalService.createOrder(createOrderDto);
  }

  @Post('orders/:orderId/capture')
  async captureOrder(@Param('orderId') orderId: string) {
    return this.paypalService.captureOrder(orderId);
  }

  @Get('orders/:orderId')
  async getOrderDetails(@Param('orderId') orderId: string) {
    return this.paypalService.getOrderDetails(orderId);
  }
}

