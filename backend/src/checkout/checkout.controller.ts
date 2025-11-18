import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import { CheckoutService } from './checkout.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateOrderShippingDto } from './dto/update-order-shipping.dto';

@Controller('checkout')
export class CheckoutController {
  constructor(private readonly checkoutService: CheckoutService) {}

  @Post('orders')
  createOrder(@Body() createOrderDto: CreateOrderDto) {
    const { itemId } = createOrderDto;
    const numericItemId = Number(itemId);
    if (Number.isNaN(numericItemId)) {
      throw new BadRequestException('A numeric itemId is required.');
    }
    return this.checkoutService.createOrder(numericItemId);
  }

  @Post('orders/:orderId/capture')
  captureOrder(@Param('orderId') orderId: string) {
    return this.checkoutService.captureOrder(orderId);
  }

  @Get('orders/:orderId')
  getOrder(@Param('orderId') orderId: string) {
    return this.checkoutService.getOrder(orderId);
  }

  @Patch('orders/:orderId/shipping')
  updateOrderShipping(
    @Param('orderId') orderId: string,
    @Body() updateDto: UpdateOrderShippingDto,
  ) {
    return this.checkoutService.updateOrderShipping(orderId, updateDto);
  }
}


