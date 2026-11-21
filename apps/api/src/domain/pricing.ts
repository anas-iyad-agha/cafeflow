export function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function enforcedDiscountPercent(
  itemPercent: number | null,
  categoryPercent: number | null,
): number | null {
  if (itemPercent !== null) return itemPercent;
  if (categoryPercent !== null) return categoryPercent;
  return null;
}

export function currentUnitPrice(
  basePrice: number,
  itemPercent: number | null,
  categoryPercent: number | null,
): number {
  const discount = enforcedDiscountPercent(itemPercent, categoryPercent);
  if (discount === null) return roundMoney(basePrice);
  return roundMoney((basePrice * (100 - discount)) / 100);
}
