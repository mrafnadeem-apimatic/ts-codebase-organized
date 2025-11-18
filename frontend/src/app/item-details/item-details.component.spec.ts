import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { ItemDetailsComponent } from './item-details.component';
import { ItemService } from '../services/item.service';
import { of, throwError } from 'rxjs';
import { Item } from '../models/item.model';
import { CheckoutService } from '../services/checkout.service';
import { PaypalOrder } from '../models/paypal-order.model';

describe('ItemDetailsComponent', () => {
  let component: ItemDetailsComponent;
  let fixture: ComponentFixture<ItemDetailsComponent>;
  let itemService: ItemService;
  let checkoutService: jasmine.SpyObj<CheckoutService>;

  const mockItem: Item = {
    id: 1,
    name: 'Test Item',
    description: 'Test Description',
    price: 99.99,
    imageUrl: 'test.jpg',
    category: 'Test',
  };

  beforeEach(async () => {
    checkoutService = jasmine.createSpyObj<CheckoutService>(
      'CheckoutService',
      ['createOrder', 'captureOrder', 'getOrder'],
    );
    checkoutService.createOrder.and.returnValue(
      of({
        id: 'ORDER-123',
        status: 'CREATED',
        links: [{ href: 'https://paypal.test/approve', rel: 'approve' }],
      }),
    );
    const completedOrder: PaypalOrder = {
      id: 'ORDER-123',
      status: 'COMPLETED',
    };
    checkoutService.captureOrder.and.returnValue(of(completedOrder));
    checkoutService.getOrder.and.returnValue(of(completedOrder));

    await TestBed.configureTestingModule({
      declarations: [ItemDetailsComponent],
      imports: [HttpClientTestingModule],
      providers: [
        ItemService,
        { provide: CheckoutService, useValue: checkoutService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ItemDetailsComponent);
    component = fixture.componentInstance;
    itemService = TestBed.inject(ItemService);
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should load item on init if itemId is set', () => {
    component.itemId = 1;
    spyOn(itemService, 'getItemById').and.returnValue(of(mockItem));

    fixture.detectChanges();

    expect(component.item).toEqual(mockItem);
    expect(component.loading).toBe(false);
  });

  it('should load item when itemId changes', () => {
    spyOn(itemService, 'getItemById').and.returnValue(of(mockItem));

    component.itemId = 1;
    component.ngOnChanges({ itemId: { currentValue: 1, previousValue: null, firstChange: false, isFirstChange: () => false } });

    expect(component.item).toEqual(mockItem);
    expect(itemService.getItemById).toHaveBeenCalledWith(1);
  });

  it('should handle error when loading item', () => {
    component.itemId = 1;
    spyOn(itemService, 'getItemById').and.returnValue(
      throwError(() => new Error('Error'))
    );
    spyOn(console, 'error');

    fixture.detectChanges();

    expect(component.error).toBeTruthy();
    expect(component.loading).toBe(false);
    expect(console.error).toHaveBeenCalled();
  });

  it('should clear item when itemId is null', () => {
    component.item = mockItem;
    component.itemId = null;

    component.ngOnChanges({ itemId: { currentValue: null, previousValue: 1, firstChange: false, isFirstChange: () => false } });

    expect(component.item).toBeNull();
    expect(component.error).toBeNull();
  });

  it('should start checkout when buyNow is clicked', () => {
    component.item = mockItem;
    const assignSpy = spyOn(window.location, 'assign');

    component.buyNow();

    expect(checkoutService.createOrder).toHaveBeenCalledWith(mockItem.id);
    expect(assignSpy).toHaveBeenCalledWith('https://paypal.test/approve');
  });
});

