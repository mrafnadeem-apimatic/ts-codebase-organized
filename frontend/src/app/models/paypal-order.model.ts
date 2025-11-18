export interface PaypalLinkDescription {
  href: string;
  rel: string;
  method?: string;
}

export interface PaypalAmount {
  currencyCode?: string;
  value?: string;
}

export interface PaypalPurchaseUnit {
  referenceId?: string;
  description?: string;
  customId?: string;
  amount?: PaypalAmount;
}

export interface PaypalOrder {
  id: string;
  status: string;
  links?: PaypalLinkDescription[];
  purchaseUnits?: PaypalPurchaseUnit[];
  payer?: Record<string, unknown>;
}


