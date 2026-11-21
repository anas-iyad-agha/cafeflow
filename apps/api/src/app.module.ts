import { Module } from "@nestjs/common";
import { AppController } from "./app.controller";
import { AuthGuard } from "./auth.guard";
import { AuthService } from "./auth.service";
import { CafeService } from "./cafe.service";
import { MenuService } from "./menu.service";
import { OrderService } from "./order.service";
import { PrismaService } from "./prisma.service";

@Module({
  controllers: [AppController],
  providers: [PrismaService, AuthService, AuthGuard, CafeService, MenuService, OrderService],
})
export class AppModule {}
