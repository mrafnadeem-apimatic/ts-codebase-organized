export class CreateOrderItemDto {
  name: string;
  unitAmount: {
    currencyCode: string;
    value: string;
  };
  quantity: string;
  description?: string;
}

export class CreateOrderPurchaseUnitDto {
  amount: {
    currencyCode: string;
    value: string;
  };
  description?: string;
  items?: CreateOrderItemDto[];
  referenceId?: string;
}

export class CreateOrderDto {
  intent: 'CAPTURE' | 'AUTHORIZE';
  purchaseUnits: CreateOrderPurchaseUnitDto[];
  applicationContext?: {
    returnUrl?: string;
    cancelUrl?: string;
    brandName?: string;
    locale?: string;
    landingPage?: 'LOGIN' | 'BILLING' | 'NO_PREFERENCE';
    shippingPreference?: 'GET_FROM_FILE' | 'NO_SHIPPING' | 'SET_PROVIDED_ADDRESS';
    userAction?: 'CONTINUE' | 'PAY_NOW';
  };
  paymentSource?: {
    paypal?: {
      experienceContext?: {
        paymentMethodPreference?: 'UNRESTRICTED' | 'IMMEDIATE_PAYMENT_REQUIRED';
        brandName?: string;
        locale?: string;
        landingPage?: 'LOGIN' | 'BILLING' | 'NO_PREFERENCE';
        shippingPreference?: 'GET_FROM_FILE' | 'NO_SHIPPING' | 'SET_PROVIDED_ADDRESS';
        userAction?: 'CONTINUE' | 'PAY_NOW';
        returnUrl?: string;
        cancelUrl?: string;
      };
    };
  };
}

