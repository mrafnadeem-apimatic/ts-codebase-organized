import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import {
  CreateOrderRequest,
  UpdateOrderRequest,
  AuthorizeOrderRequest,
  OrderDetails,
} from '../models/order.model';

@Injectable({
  providedIn: 'root',
})
export class PayPalService {
  private apiUrl = 'http://localhost:3000/paypal';

  constructor(private http: HttpClient) {}

  /**
   * Step 1: Create an order
   */
  createOrder(orderRequest: CreateOrderRequest): Observable<OrderDetails> {
    return this.http.post<OrderDetails>(`${this.apiUrl}/orders`, orderRequest);
  }

  /**
   * Step 2: Update an order
   */
  updateOrder(orderId: string, updateRequest: UpdateOrderRequest): Observable<void> {
    return this.http.patch<void>(`${this.apiUrl}/orders/${orderId}`, updateRequest);
  }

  /**
   * Step 3: Authorize an order
   */
  authorizeOrder(orderId: string, authorizeRequest?: AuthorizeOrderRequest): Observable<OrderDetails> {
    return this.http.post<OrderDetails>(
      `${this.apiUrl}/orders/${orderId}/authorize`,
      authorizeRequest || {}
    );
  }

  /**
   * Get order details
   */
  getOrder(orderId: string): Observable<OrderDetails> {
    return this.http.get<OrderDetails>(`${this.apiUrl}/orders/${orderId}`);
  }
}

