import { Injectable, Logger, BadRequestException, InternalServerErrorException } from '@nestjs/common';
import {
  Client,
  Environment,
  LogLevel,
  OrdersController,
  CheckoutPaymentIntent,
  PatchOp,
  ApiError,
  CustomError,
} from '@paypal/paypal-server-sdk';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateOrderDto } from './dto/update-order.dto';
import { AuthorizeOrderDto } from './dto/authorize-order.dto';
import { OrderDetailsDto } from './dto/order-details.dto';

@Injectable()
export class PayPalService {
  private readonly logger = new Logger(PayPalService.name);
  private readonly ordersController: OrdersController;
  private readonly client: Client;

  constructor() {
    // Initialize PayPal client with credentials from environment variables
    // For production, set these in your environment
    const clientId = process.env.PAYPAL_CLIENT_ID || 'YOUR_CLIENT_ID';
    const clientSecret = process.env.PAYPAL_CLIENT_SECRET || 'YOUR_CLIENT_SECRET';
    const environment = (process.env.PAYPAL_ENVIRONMENT || 'sandbox').toLowerCase() === 'production' 
      ? Environment.Production 
      : Environment.Sandbox;

    this.client = new Client({
      clientCredentialsAuthCredentials: {
        oAuthClientId: clientId,
        oAuthClientSecret: clientSecret,
      },
      timeout: 30000,
      environment: environment,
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

    this.ordersController = new OrdersController(this.client);
  }

  /**
   * Step 1: Create an order with purchase details, items, payment source, and return/cancel URLs
   */
  async createOrder(createOrderDto: CreateOrderDto): Promise<OrderDetailsDto> {
    try {
      const paymentIntent = createOrderDto.intent === 'CAPTURE' 
        ? CheckoutPaymentIntent.Capture 
        : CheckoutPaymentIntent.Authorize;

      const request = {
        body: {
          intent: paymentIntent,
          purchaseUnits: createOrderDto.purchaseUnits.map(unit => ({
            amount: unit.amount,
            description: unit.description,
            items: unit.items,
            referenceId: unit.referenceId || 'default',
          })),
          applicationContext: createOrderDto.applicationContext,
          paymentSource: createOrderDto.paymentSource,
        },
        prefer: 'return=representation',
      };

      const response = await this.ordersController.createOrder(request);
      
      if (response.result) {
        this.logger.log(`Order created successfully: ${response.result.id}`);
        return this.mapOrderToDto(response.result);
      }

      throw new InternalServerErrorException('Failed to create order: No result returned');
    } catch (error) {
      this.handlePayPalError(error, 'createOrder');
      throw error;
    }
  }

  /**
   * Step 2: Update an order in CREATED or APPROVED status by modifying attributes such as shipping address
   */
  async updateOrder(updateOrderDto: UpdateOrderDto): Promise<void> {
    try {
      const patches = updateOrderDto.patches.map(patch => {
        const patchOp = this.mapPatchOp(patch.op);
        return {
          op: patchOp,
          path: patch.path,
          value: patch.value,
          from: patch.from,
        };
      });

      const request = {
        id: updateOrderDto.orderId,
        body: patches,
      };

      await this.ordersController.patchOrder(request);
      this.logger.log(`Order updated successfully: ${updateOrderDto.orderId}`);
    } catch (error) {
      this.handlePayPalError(error, 'updateOrder');
      throw error;
    }
  }

  /**
   * Step 3: Authorize payment after buyer approval or with a valid payment source
   */
  async authorizeOrder(authorizeOrderDto: AuthorizeOrderDto): Promise<OrderDetailsDto> {
    try {
      const request: any = {
        id: authorizeOrderDto.orderId,
        prefer: 'return=representation',
      };

      // Add paymentSource to body if provided
      if (authorizeOrderDto.paymentSource) {
        request.body = {
          paymentSource: authorizeOrderDto.paymentSource,
        };
      }

      const response = await this.ordersController.authorizeOrder(request);
      
      if (response.result) {
        this.logger.log(`Order authorized successfully: ${response.result.id}`);
        return this.mapOrderToDto(response.result);
      }

      throw new InternalServerErrorException('Failed to authorize order: No result returned');
    } catch (error) {
      this.handlePayPalError(error, 'authorizeOrder');
      throw error;
    }
  }

  /**
   * Get order details by ID
   */
  async getOrder(orderId: string): Promise<OrderDetailsDto> {
    try {
      const request = {
        id: orderId,
      };

      const response = await this.ordersController.getOrder(request);
      
      if (response.result) {
        return this.mapOrderToDto(response.result);
      }

      throw new InternalServerErrorException('Failed to get order: No result returned');
    } catch (error) {
      this.handlePayPalError(error, 'getOrder');
      throw error;
    }
  }

  /**
   * Map patch operation string to PatchOp enum
   */
  private mapPatchOp(op: string): PatchOp {
    switch (op.toUpperCase()) {
      case 'ADD':
        return PatchOp.Add;
      case 'REMOVE':
        return PatchOp.Remove;
      case 'REPLACE':
        return PatchOp.Replace;
      case 'MOVE':
        return PatchOp.Move;
      case 'COPY':
        return PatchOp.Copy;
      case 'TEST':
        return PatchOp.Test;
      default:
        return PatchOp.Replace;
    }
  }

  /**
   * Map PayPal order response to DTO
   */
  private mapOrderToDto(order: any): OrderDetailsDto {
    return {
      id: order.id,
      intent: order.intent,
      status: order.status,
      purchaseUnits: order.purchaseUnits || [],
      payer: order.payer,
      createTime: order.createTime,
      updateTime: order.updateTime,
      links: order.links || [],
    };
  }

  /**
   * Handle PayPal API errors
   */
  private handlePayPalError(error: any, operation: string): void {
    if (error instanceof ApiError) {
      this.logger.error(`PayPal API Error in ${operation}:`, {
        statusCode: error.statusCode,
        body: error.body,
      });

      if (error instanceof CustomError) {
        this.logger.error(`PayPal Custom Error:`, {
          name: error.result?.name,
          message: error.result?.message,
          details: error.result?.details,
        });
      }

      // Convert to NestJS exceptions
      if (error.statusCode >= 400 && error.statusCode < 500) {
        throw new BadRequestException(
          `PayPal API Error: ${error.result?.message || error.message || 'Bad request'}`,
        );
      } else {
        throw new InternalServerErrorException(
          `PayPal API Error: ${error.result?.message || error.message || 'Internal server error'}`,
        );
      }
    } else {
      this.logger.error(`Unexpected error in ${operation}:`, error);
      throw new InternalServerErrorException(`Unexpected error: ${error.message || 'Unknown error'}`);
    }
  }
}

