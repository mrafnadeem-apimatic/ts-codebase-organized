import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import {
  ApiError,
  CheckoutPaymentIntent,
  Client,
  Environment,
  LogLevel,
  OrdersController,
  PayeePaymentMethodPreference,
  PaypalExperienceLandingPage,
  PaypalExperienceUserAction,
  PaypalWalletContextShippingPreference,
} from '@paypal/paypal-server-sdk';
import { ItemsService } from '../items/items.service';

@Injectable()
export class CheckoutService {
  private readonly logger = new Logger(CheckoutService.name);
  private ordersController?: OrdersController;

  constructor(private readonly itemsService: ItemsService) {}

  async createOrder(itemId: number) {
    const item = this.itemsService.findOne(itemId);

    const returnUrl =
      process.env.PAYPAL_RETURN_URL ??
      `${this.getFrontendBaseUrl()}?checkoutStatus=success`;
    const cancelUrl =
      process.env.PAYPAL_CANCEL_URL ??
      `${this.getFrontendBaseUrl()}?checkoutStatus=cancelled`;

    const request = {
      body: {
        intent: CheckoutPaymentIntent.Capture,
        purchaseUnits: [
          {
            referenceId: `ITEM-${item.id}`,
            description: item.description,
            customId: item.id.toString(),
            amount: {
              currencyCode: 'USD',
              value: item.price.toFixed(2),
            },
          },
        ],
        paymentSource: {
          paypal: {
            experienceContext: {
              paymentMethodPreference:
                PayeePaymentMethodPreference.ImmediatePaymentRequired,
              brandName: process.env.PAYPAL_BRAND_NAME ?? 'TS Storefront',
              locale: 'en-US',
              landingPage: PaypalExperienceLandingPage.Login,
              userAction: PaypalExperienceUserAction.PayNow,
              returnUrl,
              cancelUrl,
              shippingPreference: PaypalWalletContextShippingPreference.NoShipping,
            },
          },
        },
      },
      prefer: 'return=representation' as const,
    };

    try {
      const response = await this.getOrdersController().createOrder(request);
      return response.result;
    } catch (error) {
      this.handleApiError(error);
    }
  }

  async captureOrder(orderId: string) {
    if (!orderId) {
      throw new BadRequestException('Order ID is required.');
    }

    try {
      const response = await this.getOrdersController().captureOrder({
        id: orderId,
        prefer: 'return=representation',
      });
      return response.result;
    } catch (error) {
      this.handleApiError(error);
    }
  }

  async getOrder(orderId: string) {
    if (!orderId) {
      throw new BadRequestException('Order ID is required.');
    }

    try {
      const response = await this.getOrdersController().getOrder({ id: orderId });
      return response.result;
    } catch (error) {
      this.handleApiError(error);
    }
  }

  private getFrontendBaseUrl(): string {
    return process.env.PAYPAL_FRONTEND_BASE_URL ?? 'http://localhost:4200/';
  }

  private getOrdersController(): OrdersController {
    if (this.ordersController) {
      return this.ordersController;
    }

    const clientId = process.env.PAYPAL_CLIENT_ID;
    const clientSecret = process.env.PAYPAL_CLIENT_SECRET;

    if (!clientId || !clientSecret) {
      this.logger.error(
        'Missing PayPal credentials. Set PAYPAL_CLIENT_ID and PAYPAL_CLIENT_SECRET.',
      );
      throw new InternalServerErrorException('PayPal is not configured.');
    }

    const environment =
      (process.env.PAYPAL_ENVIRONMENT ?? 'SANDBOX').toUpperCase() === 'LIVE'
        ? Environment.Production
        : Environment.Sandbox;

    const client = new Client({
      clientCredentialsAuthCredentials: {
        oAuthClientId: clientId,
        oAuthClientSecret: clientSecret,
      },
      environment,
      timeout: 0,
      logging: {
        logLevel: LogLevel.Info,
        logRequest: {
          logBody: false,
        },
        logResponse: {
          logBody: false,
        },
      },
    });

    this.ordersController = new OrdersController(client);
    return this.ordersController;
  }

  private handleApiError(error: unknown): never {
    if (error instanceof ApiError) {
      this.logger.error(
        `PayPal API error ${error.statusCode}`,
        JSON.stringify(error.body ?? {}),
      );
      throw new InternalServerErrorException(
        error.body ?? 'PayPal API request failed.',
      );
    }

    throw error;
  }
}


