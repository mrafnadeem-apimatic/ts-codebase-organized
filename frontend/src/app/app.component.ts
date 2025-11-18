import { Component, OnInit } from '@angular/core';
import { PayPalService } from './services/paypal.service';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css'],
})
export class AppComponent implements OnInit {
  selectedItemId: number | null = null;
  paymentStatus: 'success' | 'cancel' | null = null;
  paymentMessage: string = '';

  constructor(private paypalService: PayPalService) {}

  ngOnInit(): void {
    // Check if we're returning from PayPal
    const urlParams = new URLSearchParams(window.location.search);
    const token = urlParams.get('token');
    const payerId = urlParams.get('PayerID');

    // If we have a token and PayerID, it's a successful return
    // If we have only a token, it might be a cancel (PayPal behavior varies)
    if (token) {
      const isSuccess = !!payerId; // Success if PayerID is present
      this.handlePaymentReturn(token, isSuccess);
      
      // Clean up URL by removing query parameters
      if (window.history.replaceState) {
        const cleanUrl = window.location.pathname;
        window.history.replaceState({}, document.title, cleanUrl);
      }
    }
  }

  onItemSelected(itemId: number): void {
    this.selectedItemId = itemId;
    // Reset payment status when selecting a new item
    this.paymentStatus = null;
    this.paymentMessage = '';
  }

  private handlePaymentReturn(orderId: string, isSuccess: boolean): void {
    if (isSuccess) {
      // Step 2: Capture Order
      this.paymentStatus = 'success';
      this.paymentMessage = 'Processing your payment...';

      this.paypalService.captureOrder(orderId).subscribe({
        next: (response) => {
          this.paymentMessage = `Payment successful! Order ID: ${response.orderId}`;
          
          // Step 3: Get Order Details (optional, for confirmation)
          this.paypalService.getOrderDetails(orderId).subscribe({
            next: (orderDetails) => {
              console.log('Order details:', orderDetails);
            },
            error: (error) => {
              console.error('Error getting order details:', error);
            },
          });
        },
        error: (error) => {
          this.paymentStatus = null;
          this.paymentMessage = 'Failed to capture payment. Please contact support.';
          console.error('Error capturing order:', error);
        },
      });
    } else {
      // User cancelled
      this.paymentStatus = 'cancel';
      this.paymentMessage = 'Payment was cancelled.';
    }
  }
}

