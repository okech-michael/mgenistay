import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  BookingDecisionDto,
  CheckoutDto,
  CreateBookingDto,
  CreatePropertyDto,
  LoginDto,
  PaginationDto,
  RegisterDto,
  SearchPropertiesDto,
  UpdatePropertyDto,
} from './dto';
import { AppService } from './app.service';
import { AuthGuard, AuthRequest } from './auth.guard';

@Controller()
export class AppController {
  constructor(private readonly service: AppService) {}

  @Get('health')
  health() {
    return this.service.health();
  }

  @Post('auth/register')
  register(@Body() dto: RegisterDto) {
    return this.service.register(dto);
  }

  @Post('auth/login')
  @HttpCode(200)
  login(@Body() dto: LoginDto) {
    return this.service.login(dto);
  }

  @Get('auth/me')
  @UseGuards(AuthGuard)
  profile(@Req() req: AuthRequest) {
    return this.service.profile(req.user.id);
  }

  @Post('auth/owner-onboarding')
  @UseGuards(AuthGuard)
  becomeOwner(@Req() req: AuthRequest) {
    return this.service.becomeOwner(req.user);
  }

  @Get('properties')
  search(@Query() query: SearchPropertiesDto) {
    return this.service.searchProperties(query);
  }

  @Get('properties/:id')
  property(@Param('id') id: string) {
    return this.service.getProperty(id);
  }

  @Get('saved')
  @UseGuards(AuthGuard)
  saved(@Req() req: AuthRequest, @Query() query: PaginationDto) {
    return this.service.savedListings(req.user.id, query);
  }

  @Post('saved/:propertyId')
  @UseGuards(AuthGuard)
  save(@Req() req: AuthRequest, @Param('propertyId') propertyId: string) {
    return this.service.saveListing(req.user.id, propertyId);
  }

  @Delete('saved/:propertyId')
  @UseGuards(AuthGuard)
  unsave(@Req() req: AuthRequest, @Param('propertyId') propertyId: string) {
    return this.service.unsaveListing(req.user.id, propertyId);
  }

  @Post('properties/:propertyId/requests')
  @UseGuards(AuthGuard)
  createBooking(
    @Req() req: AuthRequest,
    @Param('propertyId') propertyId: string,
    @Body() dto: CreateBookingDto,
  ) {
    return this.service.createBooking(req.user, propertyId, dto);
  }

  @Get('requests/mine')
  @UseGuards(AuthGuard)
  renterBookings(@Req() req: AuthRequest, @Query() query: PaginationDto) {
    return this.service.renterBookings(req.user.id, query);
  }

  @Get('owner/properties')
  @UseGuards(AuthGuard)
  ownerProperties(@Req() req: AuthRequest, @Query() query: PaginationDto) {
    return this.service.ownerProperties(req.user, query);
  }

  @Post('owner/properties')
  @UseGuards(AuthGuard)
  createProperty(@Req() req: AuthRequest, @Body() dto: CreatePropertyDto) {
    return this.service.createProperty(req.user, dto);
  }

  @Patch('owner/properties/:id')
  @UseGuards(AuthGuard)
  updateProperty(
    @Req() req: AuthRequest,
    @Param('id') id: string,
    @Body() dto: UpdatePropertyDto,
  ) {
    return this.service.updateProperty(req.user, id, dto);
  }

  @Delete('owner/properties/:id')
  @UseGuards(AuthGuard)
  removeProperty(@Req() req: AuthRequest, @Param('id') id: string) {
    return this.service.removeProperty(req.user, id);
  }

  @Get('owner/requests')
  @UseGuards(AuthGuard)
  ownerBookings(@Req() req: AuthRequest, @Query() query: PaginationDto) {
    return this.service.ownerBookings(req.user, query);
  }

  @Patch('owner/requests/:id')
  @UseGuards(AuthGuard)
  decideBooking(
    @Req() req: AuthRequest,
    @Param('id') id: string,
    @Body() dto: BookingDecisionDto,
  ) {
    return this.service.decideBooking(req.user, id, dto);
  }

  @Get('owner/payments')
  @UseGuards(AuthGuard)
  ownerPayments(@Req() req: AuthRequest, @Query() query: PaginationDto) {
    return this.service.ownerPayments(req.user, query);
  }

  @Post('payments/:bookingId/checkout')
  @UseGuards(AuthGuard)
  createCheckout(
    @Req() req: AuthRequest,
    @Param('bookingId') bookingId: string,
    @Body() dto: CheckoutDto,
  ) {
    return this.service.createCheckout(req.user, bookingId, dto);
  }

  @Post('payments/webhook')
  @HttpCode(200)
  webhook(@Req() req: AuthRequest) {
    const signature = req.headers['stripe-signature'];
    return this.service.paymentWebhook(req.rawBody, Array.isArray(signature) ? signature[0] : signature);
  }
}
