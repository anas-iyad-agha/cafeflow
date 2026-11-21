import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { OrderStatus as DbStatus, Role } from "@prisma/client";
import { assertCafe, assertRole } from "./access";
import { AuthUser } from "./auth.service";
import { OrderStatus, assertCanEditOrder, assertStatusChange, lineAfterItemChange, lineAfterQuantityChange, receiptTotal } from "./domain/orders";
import { currentUnitPrice } from "./domain/pricing";
import { money } from "./parse";
import { PrismaService } from "./prisma.service";

type Body = Record<string, unknown>;

function toDomain(status: DbStatus): OrderStatus {
  return status as OrderStatus;
}

@Injectable()
export class OrderService {
  constructor(private readonly prisma: PrismaService) {}

  private present(order: {
    id: string;
    cafeId: string;
    tableNumber: number;
    placedAt: Date;
    status: DbStatus;
    total: { toString(): string };
    lines: Array<{
      id: string;
      menuItemId: string | null;
      itemName: string;
      quantity: number;
      unitPrice: { toString(): string };
    }>;
  }) {
    return {
      id: order.id,
      cafeId: order.cafeId,
      tableNumber: order.tableNumber,
      placedAt: order.placedAt,
      status: order.status,
      total: money(order.total),
      lines: order.lines.map((line) => ({
        id: line.id,
        menuItemId: line.menuItemId,
        itemName: line.itemName,
        quantity: line.quantity,
        unitPrice: money(line.unitPrice),
      })),
    };
  }

  async place(cafeId: string, body: Body) {
    const cafe = await this.prisma.cafe.findUnique({ where: { id: cafeId } });
    if (!cafe) throw new NotFoundException("Cafe not found");
    const tableNumber = Number(body.tableNumber);
    if (!Number.isInteger(tableNumber) || tableNumber < 1 || tableNumber > cafe.tableCount) {
      throw new BadRequestException(`Table number must be from 1 to ${cafe.tableCount}`);
    }
    if (!Array.isArray(body.lines) || body.lines.length === 0) {
      throw new BadRequestException("An order needs at least one item");
    }
    const requested = body.lines.map((line) => {
      if (!line || typeof line !== "object") throw new BadRequestException("Invalid order line");
      const row = line as { itemId?: unknown; quantity?: unknown };
      const itemId = typeof row.itemId === "string" ? row.itemId : "";
      const quantity = Number(row.quantity);
      if (!itemId || !Number.isInteger(quantity) || quantity < 1) {
        throw new BadRequestException("Each line needs an item and a quantity of at least 1");
      }
      return { itemId, quantity };
    });
    const items = await this.prisma.menuItem.findMany({
      where: { cafeId, id: { in: requested.map((line) => line.itemId) } },
      include: { category: true },
    });
    const byId = new Map(items.map((item) => [item.id, item]));
    const lines = requested.map((line) => {
      const item = byId.get(line.itemId);
      if (!item) throw new BadRequestException("An item on this order is not on the menu");
      return {
        menuItemId: item.id,
        itemName: item.name,
        quantity: line.quantity,
        unitPrice: currentUnitPrice(money(item.price), item.discountPercent, item.category.discountPercent),
      };
    });
    const order = await this.prisma.customerOrder.create({
      data: {
        cafeId,
        tableNumber,
        status: DbStatus.SENT,
        total: receiptTotal(lines),
        lines: { create: lines },
      },
      include: { lines: true },
    });
    return this.present(order);
  }

  async list(user: AuthUser, cafeId: string) {
    assertRole(user, [Role.SUPER_ADMIN, Role.CAFE_ADMIN, Role.CASHIER]);
    assertCafe(user, cafeId);
    const orders = await this.prisma.customerOrder.findMany({
      where: { cafeId },
      include: { lines: true },
      orderBy: { placedAt: "desc" },
    });
    return orders.map((order) => this.present(order));
  }

  async getPublic(orderId: string) {
    const order = await this.prisma.customerOrder.findUnique({
      where: { id: orderId },
      include: { lines: true, cafe: true },
    });
    if (!order) throw new NotFoundException("Order not found");
    return {
      ...this.present(order),
      cafe: {
        id: order.cafe.id,
        name: order.cafe.name,
        theme: {
          background: order.cafe.themeBackground,
          text: order.cafe.themeText,
          accent: order.cafe.themeAccent,
        },
      },
    };
  }

  private async editable(user: AuthUser, orderId: string) {
    assertRole(user, [Role.SUPER_ADMIN, Role.CASHIER]);
    const order = await this.prisma.customerOrder.findUnique({
      where: { id: orderId },
      include: { lines: true },
    });
    if (!order) throw new NotFoundException("Order not found");
    assertCafe(user, order.cafeId);
    return order;
  }

  async changeStatus(user: AuthUser, orderId: string, body: Body) {
    const order = await this.editable(user, orderId);
    let next: OrderStatus;
    try {
      next = assertStatusChange(toDomain(order.status), toDomain(String(body.status) as DbStatus));
    } catch (error) {
      throw new BadRequestException(error instanceof Error ? error.message : "Invalid status");
    }
    const updated = await this.prisma.customerOrder.update({
      where: { id: orderId },
      data: { status: next as DbStatus },
      include: { lines: true },
    });
    return this.present(updated);
  }

  async cancel(user: AuthUser, orderId: string) {
    const order = await this.editable(user, orderId);
    if (order.status === DbStatus.CANCELED) {
      throw new BadRequestException("A canceled order stays canceled");
    }
    const updated = await this.prisma.customerOrder.update({
      where: { id: orderId },
      data: { status: DbStatus.CANCELED },
      include: { lines: true },
    });
    return this.present(updated);
  }

  async editLine(user: AuthUser, orderId: string, lineId: string, body: Body) {
    const order = await this.editable(user, orderId);
    try {
      assertCanEditOrder(toDomain(order.status));
    } catch (error) {
      throw new BadRequestException(error instanceof Error ? error.message : "This order cannot be edited");
    }
    const line = order.lines.find((entry) => entry.id === lineId);
    if (!line) throw new NotFoundException("Line not found");
    let itemName = line.itemName;
    let unitPrice = money(line.unitPrice);
    let quantity = line.quantity;
    let menuItemId = line.menuItemId;
    if (body.menuItemId !== undefined) {
      const item = await this.prisma.menuItem.findFirst({
        where: { id: String(body.menuItemId), cafeId: order.cafeId },
        include: { category: true },
      });
      if (!item) throw new BadRequestException("That item is not on this cafe's menu");
      const changed = lineAfterItemChange(
        { itemName, quantity, unitPrice },
        {
          itemName: item.name,
          unitPrice: currentUnitPrice(money(item.price), item.discountPercent, item.category.discountPercent),
        },
      );
      itemName = changed.itemName;
      unitPrice = changed.unitPrice;
      menuItemId = item.id;
    }
    if (body.quantity !== undefined) {
      try {
        quantity = lineAfterQuantityChange({ itemName, quantity, unitPrice }, Number(body.quantity)).quantity;
      } catch (error) {
        throw new BadRequestException(error instanceof Error ? error.message : "Invalid quantity");
      }
    }
    if (body.menuItemId === undefined && body.quantity === undefined) {
      throw new BadRequestException("Change the item or the quantity");
    }
    await this.prisma.orderLine.update({
      where: { id: lineId },
      data: { itemName, unitPrice, quantity, menuItemId },
    });
    const lines = await this.prisma.orderLine.findMany({ where: { orderId } });
    const updated = await this.prisma.customerOrder.update({
      where: { id: orderId },
      data: {
        total: receiptTotal(lines.map((entry) => ({
          itemName: entry.id === lineId ? itemName : entry.itemName,
          quantity: entry.id === lineId ? quantity : entry.quantity,
          unitPrice: entry.id === lineId ? unitPrice : money(entry.unitPrice),
        }))),
      },
      include: { lines: true },
    });
    return this.present(updated);
  }
}
