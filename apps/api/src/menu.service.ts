import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { MenuItem, Role } from "@prisma/client";
import { assertCafe, assertRole } from "./access";
import { AuthUser } from "./auth.service";
import { currentUnitPrice, enforcedDiscountPercent } from "./domain/pricing";
import { money, optionalText, parsePercent, requiredText } from "./parse";
import { PrismaService } from "./prisma.service";
import { readUpload, type Upload } from "./upload";

type Body = Record<string, unknown>;
export type MenuImageUpload = { image?: Upload[] };

@Injectable()
export class MenuService {
  constructor(private readonly prisma: PrismaService) {}

  async publicMenu(cafeId: string) {
    const cafe = await this.prisma.cafe.findUnique({
      where: { id: cafeId },
      include: {
        socialLinks: { orderBy: { sort: "asc" } },
        categories: { orderBy: [{ sort: "asc" }, { name: "asc" }], include: { items: { orderBy: { name: "asc" } } } },
        suggestions: {
          orderBy: { sort: "asc" },
          include: { menuItem: { include: { category: true } } },
        },
      },
    });
    if (!cafe) throw new NotFoundException("Cafe not found");
    const present = (item: MenuItem & { category: { discountPercent: number | null } }) => {
      const discountPercent = enforcedDiscountPercent(item.discountPercent, item.category.discountPercent);
      return {
        id: item.id,
        name: item.name,
        description: item.description,
        hasImage: item.imageType !== "",
        categoryId: item.categoryId,
        price: money(item.price),
        discountPercent,
        currentPrice: currentUnitPrice(money(item.price), item.discountPercent, item.category.discountPercent),
      };
    };
    return {
      cafe: {
        id: cafe.id,
        name: cafe.name,
        phone: cafe.phone,
        location: cafe.location,
        latitude: cafe.latitude,
        longitude: cafe.longitude,
        description: cafe.description,
        workTime: cafe.workTime,
        hasLogo: cafe.logoType !== "",
        hasImage: cafe.imageType !== "",
        tableCount: cafe.tableCount,
        theme: {
          background: cafe.themeBackground,
          text: cafe.themeText,
          accent: cafe.themeAccent,
        },
        socialLinks: cafe.socialLinks.map((link) => ({ label: link.label, url: link.url })),
      },
      suggestions: cafe.suggestions.map((row) => present(row.menuItem)),
      categories: cafe.categories.map((category) => ({
        id: category.id,
        name: category.name,
        description: category.description,
        hasImage: category.imageType !== "",
        discountPercent: category.discountPercent,
        items: category.items.map((item) => present({ ...item, category })),
      })),
    };
  }

  private async requireCafe(user: AuthUser, cafeId: string) {
    assertRole(user, [Role.SUPER_ADMIN, Role.CAFE_ADMIN]);
    assertCafe(user, cafeId);
    const cafe = await this.prisma.cafe.findUnique({ where: { id: cafeId } });
    if (!cafe) throw new NotFoundException("Cafe not found");
    return cafe;
  }

  private presentCategory<T extends { image?: unknown; imageType: string }>(category: T) {
    const { image: _image, imageType, ...rest } = category;
    return { ...rest, hasImage: imageType !== "" };
  }

  private presentItem<T extends { image?: unknown; imageType: string }>(item: T) {
    const { image: _image, imageType, ...rest } = item;
    return { ...rest, hasImage: imageType !== "" };
  }

  async categoryImage(cafeId: string, categoryId: string) {
    const category = await this.prisma.category.findFirst({
      where: { id: categoryId, cafeId },
      select: { image: true, imageType: true },
    });
    if (!category?.image || !category.imageType) throw new NotFoundException("Image not found");
    return { data: Buffer.from(category.image), type: category.imageType };
  }

  async itemImage(cafeId: string, itemId: string) {
    const item = await this.prisma.menuItem.findFirst({
      where: { id: itemId, cafeId },
      select: { image: true, imageType: true },
    });
    if (!item?.image || !item.imageType) throw new NotFoundException("Image not found");
    return { data: Buffer.from(item.image), type: item.imageType };
  }

  async createCategory(user: AuthUser, cafeId: string, body: Body, files: MenuImageUpload) {
    await this.requireCafe(user, cafeId);
    const image = readUpload(files.image?.[0], "Image", true);
    return this.presentCategory(await this.prisma.category.create({
      data: {
        cafeId,
        name: requiredText(body.name, "Name"),
        description: optionalText(body.description),
        image: image!.bytes,
        imageType: image!.type,
        discountPercent: parsePercent(body.discountPercent),
      },
    }));
  }

  async updateCategory(user: AuthUser, cafeId: string, categoryId: string, body: Body, files: MenuImageUpload) {
    await this.requireCafe(user, cafeId);
    const category = await this.prisma.category.findFirst({ where: { id: categoryId, cafeId } });
    if (!category) throw new NotFoundException("Category not found");
    const image = readUpload(files.image?.[0], "Image", category.imageType === "");
    return this.presentCategory(await this.prisma.category.update({
      where: { id: categoryId },
      data: {
        name: requiredText(body.name, "Name"),
        description: optionalText(body.description),
        discountPercent: parsePercent(body.discountPercent),
        ...(image ? { image: image.bytes, imageType: image.type } : {}),
      },
    }));
  }

  async deleteCategory(user: AuthUser, cafeId: string, categoryId: string) {
    await this.requireCafe(user, cafeId);
    const category = await this.prisma.category.findFirst({
      where: { id: categoryId, cafeId },
      include: { _count: { select: { items: true } } },
    });
    if (!category) throw new NotFoundException("Category not found");
    if (category._count.items > 0) {
      throw new BadRequestException("Move or delete this category's items first");
    }
    await this.prisma.category.delete({ where: { id: categoryId } });
    return { ok: true };
  }

  async createItem(user: AuthUser, cafeId: string, body: Body, files: MenuImageUpload) {
    await this.requireCafe(user, cafeId);
    const categoryId = requiredText(body.categoryId, "Category");
    const category = await this.prisma.category.findFirst({ where: { id: categoryId, cafeId } });
    if (!category) throw new BadRequestException("Category not found in this cafe");
    const price = Number(body.price);
    if (!Number.isFinite(price) || price < 0) throw new BadRequestException("Price must be zero or more");
    const image = readUpload(files.image?.[0], "Image", true);
    return this.presentItem(await this.prisma.menuItem.create({
      data: {
        cafeId,
        categoryId,
        name: requiredText(body.name, "Name"),
        description: optionalText(body.description),
        image: image!.bytes,
        imageType: image!.type,
        price,
        discountPercent: parsePercent(body.discountPercent),
      },
    }));
  }

  async updateItem(user: AuthUser, cafeId: string, itemId: string, body: Body, files: MenuImageUpload) {
    await this.requireCafe(user, cafeId);
    const item = await this.prisma.menuItem.findFirst({ where: { id: itemId, cafeId } });
    if (!item) throw new NotFoundException("Item not found");
    const categoryId = requiredText(body.categoryId, "Category");
    const category = await this.prisma.category.findFirst({ where: { id: categoryId, cafeId } });
    if (!category) throw new BadRequestException("Category not found in this cafe");
    const price = Number(body.price);
    if (!Number.isFinite(price) || price < 0) throw new BadRequestException("Price must be zero or more");
    const image = readUpload(files.image?.[0], "Image", item.imageType === "");
    return this.presentItem(await this.prisma.menuItem.update({
      where: { id: itemId },
      data: {
        categoryId,
        name: requiredText(body.name, "Name"),
        description: optionalText(body.description),
        price,
        discountPercent: parsePercent(body.discountPercent),
        ...(image ? { image: image.bytes, imageType: image.type } : {}),
      },
    }));
  }

  async deleteItem(user: AuthUser, cafeId: string, itemId: string) {
    await this.requireCafe(user, cafeId);
    const item = await this.prisma.menuItem.findFirst({ where: { id: itemId, cafeId } });
    if (!item) throw new NotFoundException("Item not found");
    await this.prisma.menuItem.delete({ where: { id: itemId } });
    return { ok: true };
  }

  async setSuggestions(user: AuthUser, cafeId: string, body: Body) {
    await this.requireCafe(user, cafeId);
    if (!Array.isArray(body.itemIds)) throw new BadRequestException("itemIds must be a list");
    const itemIds = body.itemIds.map((id) => requiredText(id, "Item"));
    if (new Set(itemIds).size !== itemIds.length) {
      throw new BadRequestException("Each suggestion can appear once");
    }
    const items = await this.prisma.menuItem.findMany({ where: { cafeId, id: { in: itemIds } } });
    if (items.length !== itemIds.length) {
      throw new BadRequestException("Suggestions must be items from this cafe");
    }
    await this.prisma.$transaction([
      this.prisma.menuSuggestion.deleteMany({ where: { cafeId } }),
      ...itemIds.map((menuItemId, sort) =>
        this.prisma.menuSuggestion.create({ data: { cafeId, menuItemId, sort } }),
      ),
    ]);
    return this.publicMenu(cafeId);
  }
}
