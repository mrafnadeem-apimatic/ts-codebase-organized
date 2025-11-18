import { Controller, Post, Patch, Get, Body, Param, HttpCode, HttpStatus } from '@nestjs/common';
import { PayPalService } from './paypal.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateOrderDto } from './dto/update-order.dto';
import { AuthorizeOrderDto } from './dto/authorize-order.dto';
import { OrderDetailsDto } from './dto/order-details.dto';

@Controller('paypal')
export class PayPalController {
  constructor(private readonly paypalService: PayPalService) {}

  /**
   * Step 1: Create an order
   * POST /paypal/orders
   */
  @Post('orders')
  @HttpCode(HttpStatus.CREATED)
  async createOrder(@Body() createOrderDto: CreateOrderDto): Promise<OrderDetailsDto> {
    return this.paypalService.createOrder(createOrderDto);
  }

  /**
   * Step 2: Update an order
   * PATCH /paypal/orders/:orderId
   */
  @Patch('orders/:orderId')
  @HttpCode(HttpStatus.NO_CONTENT)
  async updateOrder(
    @Param('orderId') orderId: string,
    @Body() updateOrderDto: Omit<UpdateOrderDto, 'orderId'>,
  ): Promise<void> {
    return this.paypalService.updateOrder({
      orderId,
      ...updateOrderDto,
    });
  }

  /**
   * Step 3: Authorize an order
   * POST /paypal/orders/:orderId/authorize
   */
  @Post('orders/:orderId/authorize')
  @HttpCode(HttpStatus.OK)
  async authorizeOrder(
    @Param('orderId') orderId: string,
    @Body() authorizeOrderDto: Omit<AuthorizeOrderDto, 'orderId'>,
  ): Promise<OrderDetailsDto> {
    return this.paypalService.authorizeOrder({
      orderId,
      ...authorizeOrderDto,
    });
  }

  /**
   * Get order details
   * GET /paypal/orders/:orderId
   */
  @Get('orders/:orderId')
  async getOrder(@Param('orderId') orderId: string): Promise<OrderDetailsDto> {
    return this.paypalService.getOrder(orderId);
  }
}

