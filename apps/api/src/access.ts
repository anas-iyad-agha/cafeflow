import { ForbiddenException } from "@nestjs/common";
import { Role } from "@prisma/client";
import { AuthUser } from "./auth.service";

export function assertRole(user: AuthUser, roles: Role[]): void {
  if (!roles.includes(user.role)) {
    throw new ForbiddenException("You cannot do that");
  }
}

export function assertCafe(user: AuthUser, cafeId: string): void {
  if (user.role === Role.SUPER_ADMIN) return;
  if (user.cafeId !== cafeId) {
    throw new ForbiddenException("This cafe is outside your account");
  }
}
