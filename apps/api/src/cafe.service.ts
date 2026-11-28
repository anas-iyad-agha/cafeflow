import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { Prisma, Role } from "@prisma/client";
import * as bcrypt from "bcrypt";
import { assertCafe, assertRole } from "./access";
import { AuthUser } from "./auth.service";
import {
  optionalText,
  parseColor,
  parseCoordinates,
  parseSocialLinks,
  parseTableCount,
  requiredText,
} from "./parse";
import { PrismaService } from "./prisma.service";
import { readUpload, type Upload } from "./upload";

type CafeBody = Record<string, unknown>;
export type CafeUploads = { logo?: Upload[]; image?: Upload[] };

@Injectable()
export class CafeService {
  constructor(private readonly prisma: PrismaService) {}

  private cafeData(body: CafeBody): Prisma.CafeUpdateInput {
    const coordinates = parseCoordinates(body.latitude, body.longitude);
    return {
      name: requiredText(body.name, "Name"),
      phone: optionalText(body.phone),
      location: optionalText(body.location),
      latitude: coordinates.latitude,
      longitude: coordinates.longitude,
      description: optionalText(body.description),
      workTime: optionalText(body.workTime),
      tableCount: parseTableCount(body.tableCount),
      themeBackground: parseColor(body.themeBackground, "Background color"),
      themeText: parseColor(body.themeText, "Text color"),
      themeAccent: parseColor(body.themeAccent, "Accent color"),
    };
  }

  private present<T extends { logo?: unknown; image?: unknown; logoType: string; imageType: string }>(cafe: T) {
    const { logo: _logo, image: _image, logoType, imageType, ...rest } = cafe;
    return { ...rest, hasLogo: logoType !== "", hasImage: imageType !== "" };
  }

  private async replaceLinks(cafeId: string, body: CafeBody): Promise<void> {
    const links = parseSocialLinks(body.socialLinks);
    await this.prisma.socialLink.deleteMany({ where: { cafeId } });
    if (links.length === 0) return;
    await this.prisma.socialLink.createMany({
      data: links.map((link, sort) => ({ cafeId, ...link, sort })),
    });
  }

  async list(user: AuthUser) {
    assertRole(user, [Role.SUPER_ADMIN]);
    const cafes = await this.prisma.cafe.findMany({
      orderBy: { name: "asc" },
      include: { socialLinks: { orderBy: { sort: "asc" } } },
    });
    return cafes.map((cafe) => this.present(cafe));
  }

  async get(user: AuthUser, cafeId: string) {
    assertRole(user, [Role.SUPER_ADMIN, Role.CAFE_ADMIN, Role.CASHIER]);
    assertCafe(user, cafeId);
    const cafe = await this.prisma.cafe.findUnique({
      where: { id: cafeId },
      include: {
        socialLinks: { orderBy: { sort: "asc" } },
        staff: { select: { id: true, username: true, role: true, createdAt: true }, orderBy: { username: "asc" } },
      },
    });
    if (!cafe) throw new NotFoundException("Cafe not found");
    return this.present(cafe);
  }

  async file(cafeId: string, kind: "logo" | "image") {
    const cafe = await this.prisma.cafe.findUnique({
      where: { id: cafeId },
      select: { logo: true, logoType: true, image: true, imageType: true },
    });
    if (!cafe) throw new NotFoundException("Cafe not found");
    const data = kind === "logo" ? cafe.logo : cafe.image;
    const type = kind === "logo" ? cafe.logoType : cafe.imageType;
    if (!data || !type) throw new NotFoundException(kind === "logo" ? "Logo not found" : "Image not found");
    return { data: Buffer.from(data), type };
  }

  async create(user: AuthUser, body: CafeBody, files: CafeUploads) {
    assertRole(user, [Role.SUPER_ADMIN]);
    const logo = readUpload(files.logo?.[0], "Logo", true);
    const image = readUpload(files.image?.[0], "Image", true);
    const cafe = await this.prisma.cafe.create({
      data: {
        ...(this.cafeData(body) as Prisma.CafeCreateInput),
        logo: logo!.bytes,
        logoType: logo!.type,
        image: image!.bytes,
        imageType: image!.type,
      },
    });
    await this.replaceLinks(cafe.id, body);
    return this.get(user, cafe.id);
  }

  async update(user: AuthUser, cafeId: string, body: CafeBody, files: CafeUploads) {
    assertRole(user, [Role.SUPER_ADMIN]);
    const current = await this.prisma.cafe.findUnique({ where: { id: cafeId }, select: { logoType: true, imageType: true } });
    if (!current) throw new NotFoundException("Cafe not found");
    const logo = readUpload(files.logo?.[0], "Logo", current.logoType === "");
    const image = readUpload(files.image?.[0], "Image", current.imageType === "");
    const data = this.cafeData(body);
    if (logo) {
      data.logo = logo.bytes;
      data.logoType = logo.type;
    }
    if (image) {
      data.image = image.bytes;
      data.imageType = image.type;
    }
    await this.prisma.cafe.update({ where: { id: cafeId }, data });
    await this.replaceLinks(cafeId, body);
    return this.get(user, cafeId);
  }

  private assignableRole(user: AuthUser, roleValue: unknown): "CAFE_ADMIN" | "CASHIER" {
    if (roleValue !== Role.CAFE_ADMIN && roleValue !== Role.CASHIER) {
      throw new BadRequestException("Role must be a cafe admin or a cashier");
    }
    if (roleValue === Role.CAFE_ADMIN) assertRole(user, [Role.SUPER_ADMIN]);
    if (roleValue === Role.CASHIER) assertRole(user, [Role.SUPER_ADMIN, Role.CAFE_ADMIN]);
    return roleValue;
  }

  private async staffInCafe(cafeId: string, staffId: string) {
    const person = await this.prisma.user.findFirst({ where: { id: staffId, cafeId } });
    if (!person) throw new NotFoundException("Account not found");
    return person;
  }

  async createStaff(user: AuthUser, cafeId: string, body: CafeBody) {
    await this.get(user, cafeId);
    const roleValue = this.assignableRole(user, body.role);
    const username = requiredText(body.username, "Username");
    const password = requiredText(body.password, "Password");
    const taken = await this.prisma.user.findUnique({ where: { username } });
    if (taken) throw new BadRequestException("That username is already used");
    await this.prisma.user.create({
      data: {
        username,
        passwordHash: await bcrypt.hash(password, 10),
        role: roleValue,
        cafeId,
      },
    });
    return this.get(user, cafeId);
  }

  async updateStaff(user: AuthUser, cafeId: string, staffId: string, body: CafeBody) {
    await this.get(user, cafeId);
    const person = await this.staffInCafe(cafeId, staffId);
    if (person.role === Role.SUPER_ADMIN) throw new BadRequestException("You cannot do that");
    if (user.role === Role.CAFE_ADMIN && person.role !== Role.CASHIER) {
      throw new BadRequestException("You cannot do that");
    }
    const roleValue = this.assignableRole(user, body.role);
    const username = requiredText(body.username, "Username");
    const taken = await this.prisma.user.findFirst({ where: { username, NOT: { id: staffId } } });
    if (taken) throw new BadRequestException("That username is already used");
    const password = optionalText(body.password);
    await this.prisma.user.update({
      where: { id: staffId },
      data: {
        username,
        role: roleValue,
        ...(password ? { passwordHash: await bcrypt.hash(password, 10) } : {}),
      },
    });
    return this.get(user, cafeId);
  }

  async deleteStaff(user: AuthUser, cafeId: string, staffId: string) {
    await this.get(user, cafeId);
    const person = await this.staffInCafe(cafeId, staffId);
    if (person.id === user.id) throw new BadRequestException("You cannot remove your own account");
    if (person.role === Role.SUPER_ADMIN) throw new BadRequestException("You cannot do that");
    if (user.role === Role.CAFE_ADMIN && person.role !== Role.CASHIER) {
      throw new BadRequestException("You cannot do that");
    }
    await this.prisma.user.delete({ where: { id: staffId } });
    return this.get(user, cafeId);
  }

  async searchPlaces(query: string) {
    const q = query.trim();
    if (q.length < 2) return [];
    const url = new URL("https://nominatim.openstreetmap.org/search");
    url.searchParams.set("format", "jsonv2");
    url.searchParams.set("limit", "5");
    url.searchParams.set("q", q);
    return (await nominatim(url)).flatMap(placeHit);
  }

  async reversePlace(latitude: string | undefined, longitude: string | undefined) {
    const coordinates = parseCoordinates(latitude, longitude);
    if (coordinates.latitude === null || coordinates.longitude === null) {
      throw new BadRequestException("Choose a place on the map");
    }
    const url = new URL("https://nominatim.openstreetmap.org/reverse");
    url.searchParams.set("format", "jsonv2");
    url.searchParams.set("lat", String(coordinates.latitude));
    url.searchParams.set("lon", String(coordinates.longitude));
    const [row] = await nominatim(url);
    return {
      label: row?.display_name || `${coordinates.latitude}, ${coordinates.longitude}`,
      latitude: coordinates.latitude,
      longitude: coordinates.longitude,
    };
  }
}

type PlaceRow = { display_name?: string; lat?: string; lon?: string };

function placeHit(row: PlaceRow) {
  const latitude = Number(row.lat);
  const longitude = Number(row.lon);
  if (!row.display_name || !Number.isFinite(latitude) || !Number.isFinite(longitude)) return [];
  return [{ label: row.display_name, latitude, longitude }];
}

async function nominatim(url: URL): Promise<PlaceRow[]> {
  let response: Response;
  try {
    response = await fetch(url, {
      headers: { "User-Agent": "CafeFlow/1.0", Accept: "application/json" },
      signal: AbortSignal.timeout(8000),
    });
  } catch {
    throw new BadRequestException("No place found");
  }
  if (!response.ok) throw new BadRequestException("No place found");
  const data = await response.json() as PlaceRow | PlaceRow[] | { error?: string };
  if (Array.isArray(data)) return data;
  if (data && typeof data === "object" && "display_name" in data) return [data];
  return [];
}
