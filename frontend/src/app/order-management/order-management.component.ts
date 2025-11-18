import { Component, OnInit } from '@angular/core';
import { PayPalService } from '../services/paypal.service';
import { ItemService } from '../services/item.service';
import { Item } from '../models/item.model';
import {
  CreateOrderRequest,
  UpdateOrderRequest,
  AuthorizeOrderRequest,
  OrderDetails,
  ShippingAddress,
  OrderPatch,
} from '../models/order.model';

@Component({
  selector: 'app-order-management',
  templateUrl: './order-management.component.html',
  styleUrls: ['./order-management.component.css'],
})
export class OrderManagementComponent implements OnInit {
  items: Item[] = [];
  selectedItems: { item: Item; quantity: number }[] = [];
  currentOrder: OrderDetails | null = null;
  loading = false;
  error: string | null = null;
  success: string | null = null;

  // Shipping address for order update
  shippingAddress: ShippingAddress = {
    addressLine1: '',
    adminArea2: '',
    adminArea1: '',
    postalCode: '',
    countryCode: 'US',
  };

  // Step tracking
  currentStep: 'create' | 'update' | 'authorize' = 'create';

  constructor(
    private paypalService: PayPalService,
    private itemService: ItemService
  ) {}

  ngOnInit(): void {
    this.loadItems();
  }

  loadItems(): void {
    this.itemService.getItems().subscribe({
      next: (items) => {
        this.items = items;
      },
      error: (err) => {
        this.showError('Failed to load items: ' + err.message);
      },
    });
  }

  addItemToOrder(item: Item): void {
    const existing = this.selectedItems.find((si) => si.item.id === item.id);
    if (existing) {
      existing.quantity++;
    } else {
      this.selectedItems.push({ item, quantity: 1 });
    }
  }

  removeItemFromOrder(index: number): void {
    this.selectedItems.splice(index, 1);
  }

  updateQuantity(index: number, quantity: number): void {
    if (quantity <= 0) {
      this.removeItemFromOrder(index);
    } else {
      this.selectedItems[index].quantity = quantity;
    }
  }

  getTotalAmount(): number {
    return this.selectedItems.reduce(
      (total, si) => total + si.item.price * si.quantity,
      0
    );
  }

  /**
   * Step 1: Create Order
   */
  createOrder(): void {
    if (this.selectedItems.length === 0) {
      this.showError('Please select at least one item');
      return;
    }

    this.loading = true;
    this.error = null;
    this.success = null;

    const purchaseUnits = [
      {
        amount: {
          currencyCode: 'USD',
          value: this.getTotalAmount().toFixed(2),
        },
        description: 'Order from E-commerce Store',
        items: this.selectedItems.map((si) => ({
          name: si.item.name,
          unitAmount: {
            currencyCode: 'USD',
            value: si.item.price.toFixed(2),
          },
          quantity: si.quantity.toString(),
          description: si.item.description,
        })),
        referenceId: 'default',
      },
    ];

    const orderRequest: CreateOrderRequest = {
      intent: 'AUTHORIZE',
      purchaseUnits,
      applicationContext: {
        returnUrl: window.location.origin + '/order-success',
        cancelUrl: window.location.origin + '/order-cancel',
        brandName: 'E-commerce Store',
        userAction: 'PAY_NOW',
      },
    };

    this.paypalService.createOrder(orderRequest).subscribe({
      next: (order) => {
        this.currentOrder = order;
        this.currentStep = 'update';
        this.loading = false;
        this.showSuccess(`Order created successfully! Order ID: ${order.id}`);
      },
      error: (err) => {
        this.loading = false;
        this.showError('Failed to create order: ' + (err.error?.message || err.message));
      },
    });
  }

  /**
   * Step 2: Update Order
   */
  updateOrder(): void {
    if (!this.currentOrder) {
      this.showError('No order to update. Please create an order first.');
      return;
    }

    if (!this.isValidShippingAddress()) {
      this.showError('Please fill in all required shipping address fields');
      return;
    }

    this.loading = true;
    this.error = null;
    this.success = null;

    const patches: OrderPatch[] = [
      {
        op: 'replace',
        path: "/purchase_units/@reference_id=='default'/shipping/address",
        value: {
          addressLine1: this.shippingAddress.addressLine1,
          addressLine2: this.shippingAddress.addressLine2,
          adminArea2: this.shippingAddress.adminArea2,
          adminArea1: this.shippingAddress.adminArea1,
          postalCode: this.shippingAddress.postalCode,
          countryCode: this.shippingAddress.countryCode,
        },
      },
    ];

    const updateRequest: UpdateOrderRequest = { patches };

    this.paypalService.updateOrder(this.currentOrder.id, updateRequest).subscribe({
      next: () => {
        this.currentStep = 'authorize';
        this.loading = false;
        this.showSuccess('Order updated successfully with shipping address!');
      },
      error: (err) => {
        this.loading = false;
        this.showError('Failed to update order: ' + (err.error?.message || err.message));
      },
    });
  }

  /**
   * Step 3: Authorize Order
   */
  authorizeOrder(): void {
    if (!this.currentOrder) {
      this.showError('No order to authorize. Please create an order first.');
      return;
    }

    this.loading = true;
    this.error = null;
    this.success = null;

    const authorizeRequest: AuthorizeOrderRequest = {};

    this.paypalService.authorizeOrder(this.currentOrder.id, authorizeRequest).subscribe({
      next: (order) => {
        this.currentOrder = order;
        this.loading = false;
        this.showSuccess(`Order authorized successfully! Status: ${order.status}`);
      },
      error: (err) => {
        this.loading = false;
        this.showError('Failed to authorize order: ' + (err.error?.message || err.message));
      },
    });
  }

  isValidShippingAddress(): boolean {
    return !!(
      this.shippingAddress.addressLine1 &&
      this.shippingAddress.adminArea2 &&
      this.shippingAddress.adminArea1 &&
      this.shippingAddress.postalCode &&
      this.shippingAddress.countryCode
    );
  }

  resetOrder(): void {
    this.currentOrder = null;
    this.selectedItems = [];
    this.shippingAddress = {
      addressLine1: '',
      adminArea2: '',
      adminArea1: '',
      postalCode: '',
      countryCode: 'US',
    };
    this.currentStep = 'create';
    this.error = null;
    this.success = null;
  }

  showError(message: string): void {
    this.error = message;
    this.success = null;
    setTimeout(() => (this.error = null), 5000);
  }

  showSuccess(message: string): void {
    this.success = message;
    this.error = null;
    setTimeout(() => (this.success = null), 5000);
  }
}

