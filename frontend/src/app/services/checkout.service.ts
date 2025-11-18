import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import {
  PaypalOrder,
  UpdateOrderShippingRequest,
} from '../models/paypal-order.model';

@Injectable({
  providedIn: 'root',
})
export class CheckoutService {
  private readonly baseUrl = 'http://localhost:3000/checkout/orders';

  constructor(private readonly http: HttpClient) {}

  createOrder(itemId: number): Observable<PaypalOrder> {
    return this.http.post<PaypalOrder>(this.baseUrl, { itemId });
  }

  captureOrder(orderId: string): Observable<PaypalOrder> {
    return this.http.post<PaypalOrder>(`${this.baseUrl}/${orderId}/capture`, {});
  }

  getOrder(orderId: string): Observable<PaypalOrder> {
    return this.http.get<PaypalOrder>(`${this.baseUrl}/${orderId}`);
  }

  updateOrderShipping(
    orderId: string,
    payload: UpdateOrderShippingRequest,
  ): Observable<PaypalOrder> {
    return this.http.patch<PaypalOrder>(
      `${this.baseUrl}/${orderId}/shipping`,
      payload,
    );
  }
}


