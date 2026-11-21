import { Injectable, OnModuleInit, UnauthorizedException } from "@nestjs/common";
import { Role } from "@prisma/client";
import * as bcrypt from "bcrypt";
import * as jwt from "jsonwebtoken";
import { PrismaService } from "./prisma.service";

export type AuthUser = {
  id: string;
  username: string;
  role: Role;
  cafeId: string | null;
};

@Injectable()
export class AuthService implements OnModuleInit {
  constructor(private readonly prisma: PrismaService) {}

  async onModuleInit(): Promise<void> {
    const username = process.env.SUPERADMIN_USERNAME ?? "admin";
    const password = process.env.SUPERADMIN_PASSWORD ?? "admin12345";
    const existing = await this.prisma.user.findUnique({ where: { username } });
    if (existing) return;
    await this.prisma.user.create({
      data: {
        username,
        passwordHash: await bcrypt.hash(password, 10),
        role: Role.SUPER_ADMIN,
      },
    });
  }

  async login(username: unknown, password: unknown): Promise<{ token: string; user: AuthUser }> {
    if (typeof username !== "string" || typeof password !== "string") {
      throw new UnauthorizedException("Invalid username or password");
    }
    const user = await this.prisma.user.findUnique({ where: { username } });
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      throw new UnauthorizedException("Invalid username or password");
    }
    const authUser: AuthUser = {
      id: user.id,
      username: user.username,
      role: user.role,
      cafeId: user.cafeId,
    };
    const token = jwt.sign(authUser, process.env.JWT_SECRET ?? "dev-only-secret", { expiresIn: "7d" });
    return { token, user: authUser };
  }

  verify(token: string): AuthUser {
    try {
      const payload = jwt.verify(token, process.env.JWT_SECRET ?? "dev-only-secret") as AuthUser;
      if (!payload?.id || !payload.role) throw new Error("bad token");
      return {
        id: payload.id,
        username: payload.username,
        role: payload.role,
        cafeId: payload.cafeId ?? null,
      };
    } catch {
      throw new UnauthorizedException("Sign in required");
    }
  }
}
