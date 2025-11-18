export class UpdateOrderPatchDto {
  op: 'add' | 'remove' | 'replace' | 'move' | 'copy' | 'test';
  path: string;
  value?: any;
  from?: string;
}

export class UpdateOrderDto {
  orderId: string;
  patches: UpdateOrderPatchDto[];
}

