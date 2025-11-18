import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface CreateOrderRequest {
  itemId: number;
  returnUrl: string;
  cancelUrl: string;
}

export interface CreateOrderResponse {
  orderId: string;
  approvalUrl: string | null;
  status: string;
}

export interface CaptureOrderResponse {
  orderId: string;
  status: string;
  payer?: any;
  purchaseUnits?: any[];
}

export interface OrderDetailsResponse {
  orderId: string;
  status: string;
  intent?: string;
  payer?: any;
  purchaseUnits?: any[];
  links?: any[];
  createTime?: string;
  updateTime?: string;
}

@Injectable({
  providedIn: 'root',
})
export class PayPalService {
  private apiUrl = 'http://localhost:3000/paypal';

  constructor(private http: HttpClient) {}

  createOrder(request: CreateOrderRequest): Observable<CreateOrderResponse> {
    return this.http.post<CreateOrderResponse>(`${this.apiUrl}/orders`, request);
  }

  captureOrder(orderId: string): Observable<CaptureOrderResponse> {
    return this.http.post<CaptureOrderResponse>(
      `${this.apiUrl}/orders/${orderId}/capture`,
      {},
    );
  }

  getOrderDetails(orderId: string): Observable<OrderDetailsResponse> {
    return this.http.get<OrderDetailsResponse>(
      `${this.apiUrl}/orders/${orderId}`,
    );
  }
}

