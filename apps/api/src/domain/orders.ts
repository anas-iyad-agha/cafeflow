import { roundMoney } from "./pricing";

export enum OrderStatus {
  SENT = "SENT",
  RECEIVED = "RECEIVED",
  GETTING_READY = "GETTING_READY",
  DONE = "DONE",
  CANCELED = "CANCELED",
}

export const ACTIVE_STATUSES = [
  OrderStatus.SENT,
  OrderStatus.RECEIVED,
  OrderStatus.GETTING_READY,
  OrderStatus.DONE,
];

export type ReceiptLine = {
  itemName: string;
  quantity: number;
  unitPrice: number;
};

export function receiptTotal(lines: ReceiptLine[]): number {
  return roundMoney(lines.reduce((sum, line) => sum + line.unitPrice * line.quantity, 0));
}

export function lineAfterQuantityChange(line: ReceiptLine, quantity: number): ReceiptLine {
  if (!Number.isInteger(quantity) || quantity < 1) {
    throw new Error("Quantity must be a whole number of at least 1");
  }
  return { ...line, quantity };
}

export function lineAfterItemChange(
  line: ReceiptLine,
  next: { itemName: string; unitPrice: number },
): ReceiptLine {
  return {
    ...line,
    itemName: next.itemName,
    unitPrice: roundMoney(next.unitPrice),
  };
}

export function assertStatusChange(from: OrderStatus, to: OrderStatus): OrderStatus {
  if (from === OrderStatus.CANCELED) {
    throw new Error("A canceled order stays canceled");
  }
  if (!ACTIVE_STATUSES.includes(to)) {
    throw new Error("Choose sent, received, getting ready, or done");
  }
  return to;
}

export function assertCanEditOrder(status: OrderStatus): void {
  if (status === OrderStatus.CANCELED) {
    throw new Error("A canceled order stays canceled");
  }
}
