export class OrderDetailsDto {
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

