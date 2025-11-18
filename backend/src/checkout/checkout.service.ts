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
  Patch,
  PatchOp,
} from '@paypal/paypal-server-sdk';
import { ItemsService } from '../items/items.service';
import { UpdateOrderShippingDto } from './dto/update-order-shipping.dto';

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
            shipping: this.buildDefaultShipping(),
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
              shippingPreference:
                PaypalWalletContextShippingPreference.SetProvidedAddress,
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

  async updateOrderShipping(
    orderId: string,
    updateDto: UpdateOrderShippingDto,
  ) {
    if (!orderId) {
      throw new BadRequestException('Order ID is required.');
    }

    if (!updateDto?.referenceId) {
      throw new BadRequestException(
        'A purchase unit referenceId is required to update shipping.',
      );
    }

    let order;
    try {
      const orderResponse = await this.getOrdersController().getOrder({
        id: orderId,
      });
      order = orderResponse.result;
    } catch (error) {
      this.handleApiError(error);
    }

    if (!order) {
      throw new InternalServerErrorException(
        'Unable to load order details before updating shipping.',
      );
    }

    if (order.status?.toUpperCase() === 'COMPLETED') {
      throw new BadRequestException(
        'Shipping details cannot be updated after the order is completed.',
      );
    }

    const purchaseUnit = order.purchaseUnits?.find(
      (unit) => unit.referenceId === updateDto.referenceId,
    );

    if (!purchaseUnit) {
      throw new BadRequestException(
        `No purchase unit found for referenceId ${updateDto.referenceId}.`,
      );
    }

    const addressValue = this.normalizeAddress({
      addressLine1: updateDto.addressLine1,
      addressLine2: updateDto.addressLine2,
      adminArea1: updateDto.adminArea1,
      adminArea2: updateDto.adminArea2,
      postalCode: updateDto.postalCode,
      countryCode: updateDto.countryCode,
    });

    const patchOperations: Patch[] = [];

    if (purchaseUnit.shipping) {
      patchOperations.push({
        op: PatchOp.Replace,
        path: `/purchase_units/@reference_id=='${updateDto.referenceId}'/shipping`,
        value: {
          ...purchaseUnit.shipping,
          name:
            purchaseUnit.shipping.name ?? this.buildDefaultShipping().name,
          address: addressValue,
        },
      });
    } else {
      patchOperations.push({
        op: PatchOp.Add,
        path: `/purchase_units/@reference_id=='${updateDto.referenceId}'`,
        value: {
          ...purchaseUnit,
          shipping: {
            ...this.buildDefaultShipping(),
            address: addressValue,
          },
        },
      });
    }

    this.logger.debug(
      `Updating PayPal shipping for order ${orderId}`,
      JSON.stringify(patchOperations),
    );

    try {
      await this.getOrdersController().patchOrder({
        id: orderId,
        body: patchOperations,
      });
      return this.getOrder(orderId);
    } catch (error) {
      this.handleApiError(error);
    }
  }

  private buildDefaultShipping() {
    return {
      name: {
        fullName:
          process.env.PAYPAL_DEFAULT_SHIP_NAME ?? 'TS Storefront Customer',
      },
      address: this.normalizeAddress({
        addressLine1:
          process.env.PAYPAL_DEFAULT_SHIP_LINE1 ?? '123 Innovation Way',
        addressLine2: process.env.PAYPAL_DEFAULT_SHIP_LINE2 ?? undefined,
        adminArea2: process.env.PAYPAL_DEFAULT_SHIP_CITY ?? 'San Jose',
        adminArea1: process.env.PAYPAL_DEFAULT_SHIP_STATE ?? 'CA',
        postalCode: process.env.PAYPAL_DEFAULT_SHIP_POSTAL ?? '95131',
        countryCode: process.env.PAYPAL_DEFAULT_SHIP_COUNTRY ?? 'US',
      }),
    };
  }

  private normalizeAddress(address: {
    addressLine1: string;
    addressLine2?: string;
    adminArea1: string;
    adminArea2: string;
    postalCode: string;
    countryCode: string;
  }) {
    return {
      addressLine1: address.addressLine1.trim(),
      addressLine2: address.addressLine2?.trim() || undefined,
      adminArea1: address.adminArea1.trim(),
      adminArea2: address.adminArea2.trim(),
      postalCode: address.postalCode.trim(),
      countryCode: address.countryCode.trim().toUpperCase(),
    };
  }
}


