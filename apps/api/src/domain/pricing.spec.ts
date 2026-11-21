import { currentUnitPrice, enforcedDiscountPercent } from "./pricing";

describe("discount pricing", () => {
  it("uses the base price when neither the item nor the category has a discount", () => {
    expect(enforcedDiscountPercent(null, null)).toBeNull();
    expect(currentUnitPrice(12.5, null, null)).toBe(12.5);
  });

  it("applies a category percent when the item has no discount", () => {
    expect(enforcedDiscountPercent(null, 10)).toBe(10);
    expect(currentUnitPrice(20, null, 10)).toBe(18);
  });

  it("applies an item percent when the category has no discount", () => {
    expect(currentUnitPrice(20, 25, null)).toBe(15);
  });

  it("enforces the item percent when both the item and the category have a discount", () => {
    expect(enforcedDiscountPercent(25, 10)).toBe(25);
    expect(currentUnitPrice(20, 25, 10)).toBe(15);
  });

  it("rounds the resulting price to two decimal places", () => {
    expect(currentUnitPrice(10, 33, null)).toBe(6.7);
  });
});
