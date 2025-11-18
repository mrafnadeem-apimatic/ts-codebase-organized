export interface OrderItem {
  name: string;
  unitAmount: {
    currencyCode: string;
    value: string;
  };
  quantity: string;
  description?: string;
}

export interface PurchaseUnit {
  amount: {
    currencyCode: string;
    value: string;
  };
  description?: string;
  items?: OrderItem[];
  referenceId?: string;
}

export interface ApplicationContext {
  returnUrl?: string;
  cancelUrl?: string;
  brandName?: string;
  locale?: string;
  landingPage?: 'LOGIN' | 'BILLING' | 'NO_PREFERENCE';
  shippingPreference?: 'GET_FROM_FILE' | 'NO_SHIPPING' | 'SET_PROVIDED_ADDRESS';
  userAction?: 'CONTINUE' | 'PAY_NOW';
}

export interface CreateOrderRequest {
  intent: 'CAPTURE' | 'AUTHORIZE';
  purchaseUnits: PurchaseUnit[];
  applicationContext?: ApplicationContext;
  paymentSource?: {
    paypal?: {
      experienceContext?: ApplicationContext;
    };
  };
}

export interface OrderPatch {
  op: 'add' | 'remove' | 'replace' | 'move' | 'copy' | 'test';
  path: string;
  value?: any;
  from?: string;
}

export interface UpdateOrderRequest {
  patches: OrderPatch[];
}

export interface ShippingAddress {
  addressLine1: string;
  addressLine2?: string;
  adminArea2: string; // City
  adminArea1: string; // State
  postalCode: string;
  countryCode: string;
}

export interface AuthorizeOrderRequest {
  paymentSource?: {
    paypal?: {
      experienceContext?: ApplicationContext;
    };
  };
}

export interface OrderDetails {
  id: string;
  intent: string;
  status: string;
  purchaseUnits: any[];
  payer?: any;
  createTime?: string;
  updateTime?: string;
  links?: Array<{
    href: string;
    rel: string;
    method: string;
  }>;
}

