import { Injectable } from '@nestjs/common';
import {
  CheckoutPaymentIntent,
  Client,
  Environment,
  LogLevel,
  OrdersController,
} from '@paypal/paypal-server-sdk';

export interface CreateOrderDto {
  amount: string;
  currencyCode?: string;
}

@Injectable()
export class PaypalService {
  private readonly client: Client;
  private readonly ordersController: OrdersController;

  constructor() {
    this.client = new Client({
      clientCredentialsAuthCredentials: {
        oAuthClientId: process.env.PAYPAL_CLIENT_ID ?? 'YOUR_PAYPAL_CLIENT_ID',
        oAuthClientSecret:
          process.env.PAYPAL_CLIENT_SECRET ?? 'YOUR_PAYPAL_CLIENT_SECRET',
      },
      environment:
        process.env.PAYPAL_ENV === 'live'
          ? Environment.Production
          : Environment.Sandbox,
      timeout: 0,
      logging: {
        logLevel: LogLevel.Info,
      },
    });

    this.ordersController = new OrdersController(this.client);
  }

  async createOrder(dto: CreateOrderDto) {
    const currencyCode = dto.currencyCode ?? 'USD';

    const request = {
      body: {
        intent: CheckoutPaymentIntent.Capture,
        purchaseUnits: [
          {
            amount: {
              currencyCode,
              value: dto.amount,
            },
          },
        ],
      },
      prefer: 'return=minimal',
    } as const;

    const response = await this.ordersController.createOrder(request);
    return response.result;
  }

  async captureOrder(orderId: string) {
    const request = {
      id: orderId,
      prefer: 'return=minimal',
    } as const;

    const response = await this.ordersController.captureOrder(request);
    return response.result;
  }

  async getOrder(orderId: string) {
    const request = {
      id: orderId,
    } as const;

    const response = await this.ordersController.getOrder(request);
    return response.result;
  }
}


