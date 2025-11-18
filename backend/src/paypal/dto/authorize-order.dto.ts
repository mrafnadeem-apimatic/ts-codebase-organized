export class AuthorizeOrderDto {
  orderId: string;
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

