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
import {
  PaypalOrder,
  UpdateOrderShippingRequest,
} from '../models/paypal-order.model';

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
  pendingOrderDetails: PaypalOrder | null = null;
  pendingApprovalLink: string | null = null;
  shippingUpdate: UpdateOrderShippingRequest | null = null;
  updatingShipping = false;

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

    this.pendingOrderDetails = null;
    this.pendingApprovalLink = null;
    this.shippingUpdate = null;

    this.checkoutProcessing = true;
    this.checkoutError = null;
    this.checkoutMessage = 'Creating your PayPal order...';

    this.checkoutService.createOrder(this.item.id).subscribe({
      next: (order) => {
        const approvalLink = order.links?.find((link) => {
          const rel = link.rel?.toLowerCase();
          return rel === 'approve' || rel === 'payer-action';
        });
        if (approvalLink?.href) {
          this.checkoutProcessing = false;
          this.pendingOrderDetails = order;
          this.pendingApprovalLink = approvalLink.href;
          this.checkoutMessage =
            'Order created. Review or update shipping before continuing to PayPal.';
          this.initializeShippingUpdate(order);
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
              this.pendingOrderDetails = null;
              this.pendingApprovalLink = null;
              this.lastOrderDetails = order;
              this.checkoutMessage = `Payment completed for order ${order.id}.`;
              this.checkoutError = null;
              this.shippingUpdate = null;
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
      this.pendingOrderDetails = null;
      this.pendingApprovalLink = null;
      this.shippingUpdate = null;
      this.clearPaypalQueryParams();
    }
  }

  submitShippingUpdate(): void {
    if (!this.pendingOrderDetails || !this.shippingUpdate) {
      return;
    }

    const requiredFields: (keyof UpdateOrderShippingRequest)[] = [
      'referenceId',
      'addressLine1',
      'adminArea1',
      'adminArea2',
      'postalCode',
      'countryCode',
    ];

    const hasMissingFields = requiredFields.some((field) => {
      const value = this.shippingUpdate?.[field];
      return !value || (typeof value === 'string' && value.trim().length === 0);
    });

    if (hasMissingFields) {
      this.checkoutError = 'Please fill in all required shipping fields.';
      return;
    }

    this.updatingShipping = true;
    this.checkoutError = null;

    const payload: UpdateOrderShippingRequest = {
      ...this.shippingUpdate,
      countryCode: this.shippingUpdate.countryCode.toUpperCase(),
    };

    this.checkoutService
      .updateOrderShipping(this.pendingOrderDetails.id, payload)
      .subscribe({
        next: (order) => {
          this.updatingShipping = false;
          this.checkoutMessage = 'Shipping address updated successfully.';
          this.checkoutError = null;
          this.pendingOrderDetails = order;
          this.initializeShippingUpdate(order);
        },
        error: (error) => {
          console.error('Error updating shipping', error);
          this.updatingShipping = false;
          this.checkoutError =
            error?.error?.message ??
            'Unable to update the shipping address. Please try again.';
        },
      });
  }

  continueToPaypal(): void {
    if (!this.pendingApprovalLink) {
      this.checkoutError =
        'Approval link is missing. Please create a new order to continue.';
      return;
    }

    if (this.updatingShipping) {
      return;
    }

    this.checkoutProcessing = true;
    this.checkoutMessage = 'Redirecting you to PayPal for approval...';
    window.location.assign(this.pendingApprovalLink);
  }

  private initializeShippingUpdate(order: PaypalOrder): void {
    const purchaseUnit = order.purchaseUnits?.[0];
    if (!purchaseUnit?.referenceId) {
      this.shippingUpdate = null;
      return;
    }

    const address = purchaseUnit.shipping?.address ?? {};
    this.shippingUpdate = {
      referenceId: purchaseUnit.referenceId,
      addressLine1: address.addressLine1 ?? '',
      addressLine2: address.addressLine2 ?? '',
      adminArea1: address.adminArea1 ?? '',
      adminArea2: address.adminArea2 ?? '',
      postalCode: address.postalCode ?? '',
      countryCode: address.countryCode ?? 'US',
    };
  }

  private clearPaypalQueryParams(): void {
    if (window && window.history) {
      const { protocol, host, pathname, hash } = window.location;
      const cleanUrl = `${protocol}//${host}${pathname}${hash ?? ''}`;
      window.history.replaceState({}, document.title, cleanUrl);
    }
  }
}

