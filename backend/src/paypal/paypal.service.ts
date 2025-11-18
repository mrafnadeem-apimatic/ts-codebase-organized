import { Injectable, NotFoundException } from '@nestjs/common';
import {
  ApiError,
  CheckoutPaymentIntent,
  Client,
  Environment,
  LogLevel,
  OrdersController,
} from '@paypal/paypal-server-sdk';
import { ItemsService } from '../items/items.service';
import { CreateOrderDto } from './dto/create-order.dto';

@Injectable()
export class PayPalService {
  private ordersController: OrdersController;

  constructor(private itemsService: ItemsService) {
    const client = new Client({
      clientCredentialsAuthCredentials: {
        oAuthClientId: process.env.PAYPAL_CLIENT_ID || '',
        oAuthClientSecret: process.env.PAYPAL_CLIENT_SECRET || '',
      },
      timeout: 0,
      environment:
        process.env.NODE_ENV === 'production'
          ? Environment.Production
          : Environment.Sandbox,
      logging: {
        logLevel: LogLevel.Info,
        logRequest: {
          logBody: true,
        },
        logResponse: {
          logHeaders: true,
        },
      },
    });

    this.ordersController = new OrdersController(client);
  }

  async createOrder(createOrderDto: CreateOrderDto) {
    // Get item details
    const item = this.itemsService.findOne(createOrderDto.itemId);
    if (!item) {
      throw new NotFoundException(`Item with ID ${createOrderDto.itemId} not found`);
    }

    const itemPrice = item.price.toFixed(2);
    
    const collect = {
      body: {
        intent: CheckoutPaymentIntent.Capture,
        purchaseUnits: [
          {
            amount: {
              currencyCode: 'USD',
              value: itemPrice,
              breakdown: {
                itemTotal: {
                  currencyCode: 'USD',
                  value: itemPrice,
                },
              },
            },
            description: item.name,
            items: [
              {
                name: item.name,
                description: item.description,
                quantity: '1',
                unitAmount: {
                  currencyCode: 'USD',
                  value: itemPrice,
                },
              },
            ],
          },
        ],
        applicationContext: {
          returnUrl: createOrderDto.returnUrl,
          cancelUrl: createOrderDto.cancelUrl,
        },
      },
      prefer: 'return=minimal',
    };

    try {
      const { result } = await this.ordersController.createOrder(collect);
      
      // Extract approval URL from links
      const approvalUrl = result.links?.find(
        (link) => link.rel === 'approve',
      )?.href;

      return {
        orderId: result.id,
        approvalUrl: approvalUrl || null,
        status: result.status,
      };
    } catch (error) {
      if (error instanceof ApiError) {
        throw new Error(
          `PayPal API Error: ${JSON.stringify(error.result)}`,
        );
      }
      throw error;
    }
  }

  async captureOrder(orderId: string) {
    const collect = {
      id: orderId,
      prefer: 'return=minimal',
    };

    try {
      const { result } = await this.ordersController.captureOrder(collect);
      return {
        orderId: result.id,
        status: result.status,
        payer: result.payer,
        purchaseUnits: result.purchaseUnits,
      };
    } catch (error) {
      if (error instanceof ApiError) {
        throw new Error(
          `PayPal API Error: ${JSON.stringify(error.result)}`,
        );
      }
      throw error;
    }
  }

  async getOrderDetails(orderId: string) {
    const collect = {
      id: orderId,
    };

    try {
      const { result } = await this.ordersController.getOrder(collect);
      return {
        orderId: result.id,
        status: result.status,
        intent: result.intent,
        payer: result.payer,
        purchaseUnits: result.purchaseUnits,
        links: result.links,
        createTime: result.createTime,
        updateTime: result.updateTime,
      };
    } catch (error) {
      if (error instanceof ApiError) {
        throw new Error(
          `PayPal API Error: ${JSON.stringify(error.result)}`,
        );
      }
      throw error;
    }
  }
}

