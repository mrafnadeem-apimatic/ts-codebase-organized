export interface PaypalLinkDescription {
  href: string;
  rel: string;
  method?: string;
}

export interface PaypalAmount {
  currencyCode?: string;
  value?: string;
}

export interface PaypalAddress {
  addressLine1?: string;
  addressLine2?: string;
  adminArea1?: string;
  adminArea2?: string;
  postalCode?: string;
  countryCode?: string;
}

export interface PaypalShipping {
  name?: { fullName?: string };
  address?: PaypalAddress;
}

export interface PaypalPurchaseUnit {
  referenceId?: string;
  description?: string;
  customId?: string;
  amount?: PaypalAmount;
  shipping?: PaypalShipping;
}

export interface UpdateOrderShippingRequest {
  referenceId: string;
  addressLine1: string;
  addressLine2?: string;
  adminArea1: string;
  adminArea2: string;
  postalCode: string;
  countryCode: string;
}

export interface PaypalOrder {
  id: string;
  status: string;
  links?: PaypalLinkDescription[];
  purchaseUnits?: PaypalPurchaseUnit[];
  payer?: Record<string, unknown>;
}


