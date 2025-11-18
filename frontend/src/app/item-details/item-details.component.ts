import {
  Component,
  Input,
  OnInit,
  OnChanges,
  SimpleChanges,
} from '@angular/core';
import { Item } from '../models/item.model';
import { ItemService } from '../services/item.service';
import { PayPalService } from '../services/paypal.service';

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
  processingPayment = false;

  constructor(
    private itemService: ItemService,
    private paypalService: PayPalService,
  ) {}

  ngOnInit(): void {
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

    this.itemService.getItemById(id).subscribe({
      next: (item) => {
        this.item = item;
        this.loading = false;
      },
      error: (error) => {
        this.error = 'Failed to load item details. Please try again.';
        this.loading = false;
        console.error('Error loading item:', error);
      },
    });
  }

  buyNow(): void {
    if (!this.item || this.processingPayment) {
      return;
    }

    this.processingPayment = true;
    this.error = null;

    // Construct return and cancel URLs
    const baseUrl = window.location.origin + window.location.pathname;
    const returnUrl = baseUrl;
    const cancelUrl = baseUrl;

    // Step 1: Create Order
    this.paypalService
      .createOrder({
        itemId: this.item.id,
        returnUrl: returnUrl,
        cancelUrl: cancelUrl,
      })
      .subscribe({
        next: (response) => {
          if (response.approvalUrl) {
            // Redirect user to PayPal approval page
            window.location.href = response.approvalUrl;
          } else {
            this.error = 'Failed to get PayPal approval URL. Please try again.';
            this.processingPayment = false;
          }
        },
        error: (error) => {
          this.error =
            'Failed to create PayPal order. Please try again.';
          this.processingPayment = false;
          console.error('Error creating PayPal order:', error);
        },
      });
  }
}

