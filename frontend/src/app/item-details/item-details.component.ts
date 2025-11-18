import {
  Component,
  Input,
  OnInit,
  OnChanges,
  SimpleChanges,
} from '@angular/core';
import { Item } from '../models/item.model';
import { ItemService } from '../services/item.service';
import { CheckoutService } from '../services/checkout.service';
import { PaypalOrder } from '../models/paypal-order.model';

@Component({
  selector: 'app-item-details',
  templateUrl: './item-details.component.html',
  styleUrls: ['./item-details.component.css'],
})
export class ItemDetailsComponent implements OnInit, OnChanges {
  @Input() itemId: number | null = null;
  item: Item | null = null;
  loading = false;
  error: string | null = null;
  checkoutProcessing = false;
  checkoutMessage: string | null = null;
  checkoutError: string | null = null;
  lastOrderDetails: PaypalOrder | null = null;

  constructor(
    private readonly itemService: ItemService,
    private readonly checkoutService: CheckoutService,
  ) {}

  ngOnInit(): void {
    this.handlePaypalRedirect();
    if (this.itemId) {
      this.loadItem(this.itemId);
    }
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['itemId'] && this.itemId) {
      this.loadItem(this.itemId);
    } else if (!this.itemId) {
      this.item = null;
      this.error = null;
    }
  }

  loadItem(id: number): void {
    this.loading = true;
    this.error = null;
    this.item = null;
    this.checkoutMessage = null;
    this.checkoutError = null;

    this.itemService.getItemById(id).subscribe({
      next: (item) => {
        this.item = item;
        this.loading = false;
      },
      error: (serviceError) => {
        this.error = 'Failed to load item details. Please try again.';
        this.loading = false;
        console.error('Error loading item:', serviceError);
      },
    });
  }

  buyNow(): void {
    if (!this.item || this.checkoutProcessing) {
      return;
    }

    this.checkoutProcessing = true;
    this.checkoutError = null;
    this.checkoutMessage = 'Creating your PayPal order...';

    this.checkoutService.createOrder(this.item.id).subscribe({
      next: (order) => {
        const approvalLink = order.links?.find((link) => link.rel === 'approve');
        if (approvalLink?.href) {
          this.checkoutMessage = 'Redirecting you to PayPal for approval...';
          window.location.assign(approvalLink.href);
        } else {
          this.checkoutProcessing = false;
          this.checkoutError =
            'PayPal order created but no approval link was returned.';
        }
      },
      error: (error) => {
        this.checkoutProcessing = false;
        this.checkoutMessage = null;
        this.checkoutError =
          'Unable to start PayPal checkout. Please try again shortly.';
        console.error('Error creating PayPal order', error);
      },
    });
  }

  private handlePaypalRedirect(): void {
    const params = new URLSearchParams(window.location.search);
    const orderId = params.get('token');
    const checkoutStatus = params.get('checkoutStatus');

    if (orderId) {
      this.checkoutProcessing = true;
      this.checkoutMessage = 'Finalizing your PayPal payment...';
      this.checkoutError = null;
      this.checkoutService.captureOrder(orderId).subscribe({
        next: () => {
          this.checkoutService.getOrder(orderId).subscribe({
            next: (order) => {
              this.checkoutProcessing = false;
              this.lastOrderDetails = order;
              this.checkoutMessage = `Payment completed for order ${order.id}.`;
              this.checkoutError = null;
            },
            error: (getError) => {
              this.checkoutProcessing = false;
              this.checkoutError =
                'Payment captured but unable to load order details.';
              console.error('Error fetching PayPal order', getError);
            },
          });
        },
        error: (captureError) => {
          this.checkoutProcessing = false;
          this.checkoutError =
            'Unable to capture PayPal payment. Please contact support.';
          console.error('Error capturing PayPal order', captureError);
        },
      });
      this.clearPaypalQueryParams();
      return;
    }

    if (checkoutStatus === 'cancelled') {
      this.checkoutProcessing = false;
      this.checkoutMessage = null;
      this.checkoutError = 'You cancelled the PayPal checkout.';
      this.clearPaypalQueryParams();
    }
  }

  private clearPaypalQueryParams(): void {
    if (window && window.history) {
      const { protocol, host, pathname, hash } = window.location;
      const cleanUrl = `${protocol}//${host}${pathname}${hash ?? ''}`;
      window.history.replaceState({}, document.title, cleanUrl);
    }
  }
}

