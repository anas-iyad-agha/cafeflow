import {
  ACTIVE_STATUSES,
  OrderStatus,
  assertCanEditOrder,
  assertStatusChange,
  lineAfterItemChange,
  lineAfterQuantityChange,
  receiptTotal,
} from "./orders";

describe("receipt orders", () => {
  const line = { itemName: "Latte", quantity: 2, unitPrice: 4.5 };

  it("sums quantity times the stored unit price", () => {
    expect(receiptTotal([line, { itemName: "Cake", quantity: 1, unitPrice: 3 }])).toBe(12);
  });

  it("keeps the unit price and updates the total when only the quantity changes", () => {
    const next = lineAfterQuantityChange(line, 3);
    expect(next.unitPrice).toBe(4.5);
    expect(next.quantity).toBe(3);
    expect(receiptTotal([next])).toBe(13.5);
  });

  it("stores the new item's current price and updates the total when the item changes", () => {
    const next = lineAfterItemChange(line, { itemName: "Mocha", unitPrice: 5 });
    expect(next.itemName).toBe("Mocha");
    expect(next.unitPrice).toBe(5);
    expect(next.quantity).toBe(2);
    expect(receiptTotal([next])).toBe(10);
  });

  it("allows skip and return among the active states", () => {
    expect(assertStatusChange(OrderStatus.SENT, OrderStatus.DONE)).toBe(OrderStatus.DONE);
    expect(assertStatusChange(OrderStatus.DONE, OrderStatus.SENT)).toBe(OrderStatus.SENT);
    expect(ACTIVE_STATUSES).toEqual([
      OrderStatus.SENT,
      OrderStatus.RECEIVED,
      OrderStatus.GETTING_READY,
      OrderStatus.DONE,
    ]);
  });

  it("keeps a canceled order canceled", () => {
    expect(() => assertStatusChange(OrderStatus.CANCELED, OrderStatus.SENT)).toThrow(
      /canceled/i,
    );
    expect(() => assertCanEditOrder(OrderStatus.CANCELED)).toThrow(/canceled/i);
  });

  it("rejects a quantity below 1", () => {
    expect(() => lineAfterQuantityChange(line, 0)).toThrow(/quantity/i);
  });
});
