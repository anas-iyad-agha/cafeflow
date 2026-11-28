import { Body, Controller, Get, Header, Param, Patch, Post, Put, Query, Req, StreamableFile, UploadedFiles, UseGuards, UseInterceptors, Delete } from "@nestjs/common";
import { FileFieldsInterceptor } from "@nestjs/platform-express";
import { AuthUser, AuthService } from "./auth.service";
import { AuthGuard } from "./auth.guard";
import { CafeService, CafeUploads } from "./cafe.service";
import { MenuService, MenuImageUpload } from "./menu.service";
import { OrderService } from "./order.service";

const imageUpload = FileFieldsInterceptor([{ name: "image", maxCount: 1 }], { limits: { fileSize: 2 * 1024 * 1024 } });

type RequestWithUser = { user: AuthUser };

@Controller()
export class AppController {
  constructor(
    private readonly auth: AuthService,
    private readonly cafes: CafeService,
    private readonly menu: MenuService,
    private readonly orders: OrderService,
  ) {}

  @Get("health")
  health() {
    return { ok: true };
  }

  @Post("auth/login")
  login(@Body() body: { username?: unknown; password?: unknown }) {
    return this.auth.login(body.username, body.password);
  }

  @UseGuards(AuthGuard)
  @Get("places")
  searchPlaces(@Query("q") q?: string) {
    return this.cafes.searchPlaces(q ?? "");
  }

  @UseGuards(AuthGuard)
  @Get("places/reverse")
  reversePlace(@Query("latitude") latitude?: string, @Query("longitude") longitude?: string) {
    return this.cafes.reversePlace(latitude, longitude);
  }

  @Get("cafes/:cafeId/menu")
  menuFor(@Param("cafeId") cafeId: string) {
    return this.menu.publicMenu(cafeId);
  }

  @Post("cafes/:cafeId/orders")
  place(@Param("cafeId") cafeId: string, @Body() body: Record<string, unknown>) {
    return this.orders.place(cafeId, body);
  }

  @Get("orders/:orderId")
  receipt(@Param("orderId") orderId: string) {
    return this.orders.getPublic(orderId);
  }

  @UseGuards(AuthGuard)
  @Get("cafes")
  listCafes(@Req() request: RequestWithUser) {
    return this.cafes.list(request.user);
  }

  @Get("cafes/:cafeId/logo")
  @Header("Cache-Control", "no-store")
  async logo(@Param("cafeId") cafeId: string) {
    const file = await this.cafes.file(cafeId, "logo");
    return new StreamableFile(file.data, { type: file.type });
  }

  @Get("cafes/:cafeId/image")
  @Header("Cache-Control", "no-store")
  async image(@Param("cafeId") cafeId: string) {
    const file = await this.cafes.file(cafeId, "image");
    return new StreamableFile(file.data, { type: file.type });
  }

  @UseGuards(AuthGuard)
  @Post("cafes")
  @UseInterceptors(FileFieldsInterceptor([
    { name: "logo", maxCount: 1 },
    { name: "image", maxCount: 1 },
  ], { limits: { fileSize: 2 * 1024 * 1024 } }))
  createCafe(@Req() request: RequestWithUser, @Body() body: Record<string, unknown>, @UploadedFiles() files: CafeUploads) {
    return this.cafes.create(request.user, body, files ?? {});
  }

  @UseGuards(AuthGuard)
  @Get("cafes/:cafeId")
  getCafe(@Req() request: RequestWithUser, @Param("cafeId") cafeId: string) {
    return this.cafes.get(request.user, cafeId);
  }

  @UseGuards(AuthGuard)
  @Patch("cafes/:cafeId")
  @UseInterceptors(FileFieldsInterceptor([
    { name: "logo", maxCount: 1 },
    { name: "image", maxCount: 1 },
  ], { limits: { fileSize: 2 * 1024 * 1024 } }))
  updateCafe(
    @Req() request: RequestWithUser,
    @Param("cafeId") cafeId: string,
    @Body() body: Record<string, unknown>,
    @UploadedFiles() files: CafeUploads,
  ) {
    return this.cafes.update(request.user, cafeId, body, files ?? {});
  }

  @UseGuards(AuthGuard)
  @Post("cafes/:cafeId/staff")
  createStaff(
    @Req() request: RequestWithUser,
    @Param("cafeId") cafeId: string,
    @Body() body: Record<string, unknown>,
  ) {
    return this.cafes.createStaff(request.user, cafeId, body);
  }

  @UseGuards(AuthGuard)
  @Patch("cafes/:cafeId/staff/:staffId")
  updateStaff(
    @Req() request: RequestWithUser,
    @Param("cafeId") cafeId: string,
    @Param("staffId") staffId: string,
    @Body() body: Record<string, unknown>,
  ) {
    return this.cafes.updateStaff(request.user, cafeId, staffId, body);
  }

  @UseGuards(AuthGuard)
  @Delete("cafes/:cafeId/staff/:staffId")
  deleteStaff(
    @Req() request: RequestWithUser,
    @Param("cafeId") cafeId: string,
    @Param("staffId") staffId: string,
  ) {
    return this.cafes.deleteStaff(request.user, cafeId, staffId);
  }

  @Get("cafes/:cafeId/categories/:categoryId/image")
  @Header("Cache-Control", "no-store")
  async categoryImage(@Param("cafeId") cafeId: string, @Param("categoryId") categoryId: string) {
    const file = await this.menu.categoryImage(cafeId, categoryId);
    return new StreamableFile(file.data, { type: file.type });
  }

  @Get("cafes/:cafeId/items/:itemId/image")
  @Header("Cache-Control", "no-store")
  async itemImage(@Param("cafeId") cafeId: string, @Param("itemId") itemId: string) {
    const file = await this.menu.itemImage(cafeId, itemId);
    return new StreamableFile(file.data, { type: file.type });
  }

  @UseGuards(AuthGuard)
  @Post("cafes/:cafeId/categories")
  @UseInterceptors(imageUpload)
  createCategory(
    @Req() request: RequestWithUser,
    @Param("cafeId") cafeId: string,
    @Body() body: Record<string, unknown>,
    @UploadedFiles() files: MenuImageUpload,
  ) {
    return this.menu.createCategory(request.user, cafeId, body, files ?? {});
  }

  @UseGuards(AuthGuard)
  @Patch("cafes/:cafeId/categories/:categoryId")
  @UseInterceptors(imageUpload)
  updateCategory(
    @Req() request: RequestWithUser,
    @Param("cafeId") cafeId: string,
    @Param("categoryId") categoryId: string,
    @Body() body: Record<string, unknown>,
    @UploadedFiles() files: MenuImageUpload,
  ) {
    return this.menu.updateCategory(request.user, cafeId, categoryId, body, files ?? {});
  }

  @UseGuards(AuthGuard)
  @Delete("cafes/:cafeId/categories/:categoryId")
  deleteCategory(
    @Req() request: RequestWithUser,
    @Param("cafeId") cafeId: string,
    @Param("categoryId") categoryId: string,
  ) {
    return this.menu.deleteCategory(request.user, cafeId, categoryId);
  }

  @UseGuards(AuthGuard)
  @Post("cafes/:cafeId/items")
  @UseInterceptors(imageUpload)
  createItem(
    @Req() request: RequestWithUser,
    @Param("cafeId") cafeId: string,
    @Body() body: Record<string, unknown>,
    @UploadedFiles() files: MenuImageUpload,
  ) {
    return this.menu.createItem(request.user, cafeId, body, files ?? {});
  }

  @UseGuards(AuthGuard)
  @Patch("cafes/:cafeId/items/:itemId")
  @UseInterceptors(imageUpload)
  updateItem(
    @Req() request: RequestWithUser,
    @Param("cafeId") cafeId: string,
    @Param("itemId") itemId: string,
    @Body() body: Record<string, unknown>,
    @UploadedFiles() files: MenuImageUpload,
  ) {
    return this.menu.updateItem(request.user, cafeId, itemId, body, files ?? {});
  }

  @UseGuards(AuthGuard)
  @Delete("cafes/:cafeId/items/:itemId")
  deleteItem(
    @Req() request: RequestWithUser,
    @Param("cafeId") cafeId: string,
    @Param("itemId") itemId: string,
  ) {
    return this.menu.deleteItem(request.user, cafeId, itemId);
  }

  @UseGuards(AuthGuard)
  @Put("cafes/:cafeId/suggestions")
  suggestions(
    @Req() request: RequestWithUser,
    @Param("cafeId") cafeId: string,
    @Body() body: Record<string, unknown>,
  ) {
    return this.menu.setSuggestions(request.user, cafeId, body);
  }

  @UseGuards(AuthGuard)
  @Get("cafes/:cafeId/orders")
  listOrders(@Req() request: RequestWithUser, @Param("cafeId") cafeId: string) {
    return this.orders.list(request.user, cafeId);
  }

  @UseGuards(AuthGuard)
  @Patch("orders/:orderId/status")
  status(
    @Req() request: RequestWithUser,
    @Param("orderId") orderId: string,
    @Body() body: Record<string, unknown>,
  ) {
    return this.orders.changeStatus(request.user, orderId, body);
  }

  @UseGuards(AuthGuard)
  @Post("orders/:orderId/cancel")
  cancel(@Req() request: RequestWithUser, @Param("orderId") orderId: string) {
    return this.orders.cancel(request.user, orderId);
  }

  @UseGuards(AuthGuard)
  @Patch("orders/:orderId/lines/:lineId")
  editLine(
    @Req() request: RequestWithUser,
    @Param("orderId") orderId: string,
    @Param("lineId") lineId: string,
    @Body() body: Record<string, unknown>,
  ) {
    return this.orders.editLine(request.user, orderId, lineId, body);
  }
}
