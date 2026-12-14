import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import {
  BookingStatus,
  Payment as PaymentRecord,
  PaymentPurpose,
  PaymentStatus,
  Prisma,
  PropertyStatus,
  Role,
} from '@prisma/client';
import { compare, hash } from 'bcryptjs';
import Stripe from 'stripe';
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
import { AuthRequest, SessionUser } from './auth.guard';
import { PrismaService } from './prisma.service';
import { transitionBooking, transitionPayment } from './transitions';

const userView = { id: true, email: true, name: true, role: true, phone: true, createdAt: true } as const;
const propertyInclude = {
  images: { orderBy: { sortOrder: 'asc' as const } },
  owner: { select: { id: true, name: true, phone: true } },
};

@Injectable()
export class AppService {
  private stripeClient?: Stripe;

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
  ) {}

  health() {
    return { status: 'ok', service: 'mgenistay-api' };
  }

  private token(user: { id: string; email: string; role: Role }) {
    return this.jwt.sign({ id: user.id, email: user.email, role: user.role });
  }

  async register(dto: RegisterDto) {
    const email = dto.email.trim().toLowerCase();
    const existing = await this.prisma.user.findUnique({ where: { email }, select: { id: true } });
    if (existing) throw new ConflictException('An account with this email already exists.');
    let user: {
      id: string;
      email: string;
      name: string;
      role: Role;
      phone: string | null;
      createdAt: Date;
    };
    try {
      user = await this.prisma.user.create({
        data: { email, name: dto.name.trim(), passwordHash: await hash(dto.password, 12), phone: dto.phone },
        select: userView,
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('An account with this email already exists.');
      }
      throw error;
    }
    return { user, accessToken: this.token(user) };
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({ where: { email: dto.email.trim().toLowerCase() } });
    if (!user || !(await compare(dto.password, user.passwordHash))) {
      throw new UnauthorizedException('Email or password is incorrect.');
    }
    const { passwordHash: _passwordHash, ...safeUser } = user;
    return { user: safeUser, accessToken: this.token(user) };
  }

  async profile(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId }, select: userView });
    if (!user) throw new NotFoundException('Account not found.');
    return user;
  }

  async becomeOwner(user: SessionUser) {
    if (user.role !== Role.OWNER) {
      const result = await this.prisma.user.updateMany({
        where: { id: user.id, role: Role.RENTER },
        data: { role: Role.OWNER },
      });
      if (!result.count) throw new NotFoundException('Account not found.');
    }
    const updatedUser = await this.prisma.user.findUnique({ where: { id: user.id } });
    if (!updatedUser) throw new NotFoundException('Account not found.');
    const { passwordHash: _passwordHash, ...safeUser } = updatedUser;
    return { user: safeUser, accessToken: this.token(updatedUser) };
  }

  async searchProperties(query: SearchPropertiesDto) {
    if (query.minRent !== undefined && query.maxRent !== undefined && query.minRent > query.maxRent) {
      throw new BadRequestException('Minimum rent cannot exceed maximum rent.');
    }
    const where: Prisma.PropertyWhereInput = {
      status: PropertyStatus.PUBLISHED,
      ...(query.location
        ? {
            OR: [
              { city: { contains: query.location, mode: 'insensitive' } },
              { area: { contains: query.location, mode: 'insensitive' } },
              { address: { contains: query.location, mode: 'insensitive' } },
            ],
          }
        : {}),
      ...(query.minRent !== undefined || query.maxRent !== undefined
        ? { monthlyRent: { gte: query.minRent, lte: query.maxRent } }
        : {}),
      ...(query.bedrooms !== undefined ? { bedrooms: { gte: query.bedrooms } } : {}),
      ...(query.availableFrom ? { availableFrom: { lte: new Date(query.availableFrom) } } : {}),
      ...(query.furnished !== undefined ? { furnished: query.furnished } : {}),
      ...(query.petsAllowed !== undefined ? { petsAllowed: query.petsAllowed } : {}),
    };
    const [data, total] = await this.prisma.$transaction([
      this.prisma.property.findMany({
        where,
        include: propertyInclude,
        orderBy: [{ availableFrom: 'asc' }, { createdAt: 'desc' }],
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      this.prisma.property.count({ where }),
    ]);
    return { data, page: query.page, limit: query.limit, total, pages: Math.ceil(total / query.limit) };
  }

  async getProperty(id: string) {
    const property = await this.prisma.property.findFirst({
      where: { id, status: PropertyStatus.PUBLISHED },
      include: propertyInclude,
    });
    if (!property) throw new NotFoundException('This home is no longer available.');
    return property;
  }

  async ownerProperties(user: SessionUser, query: PaginationDto = new PaginationDto()) {
    this.requireOwner(user);
    const where = { ownerId: user.id };
    const [data, total] = await this.prisma.$transaction([
      this.prisma.property.findMany({
        where,
        include: propertyInclude,
        orderBy: { updatedAt: 'desc' },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      this.prisma.property.count({ where }),
    ]);
    return { data, page: query.page, limit: query.limit, total, pages: Math.ceil(total / query.limit) };
  }

  async createProperty(user: SessionUser, dto: CreatePropertyDto) {
    this.requireOwner(user);
    const { images, availableFrom, ...data } = dto;
    return this.prisma.property.create({
      data: {
        ...data,
        ownerId: user.id,
        availableFrom: new Date(availableFrom),
        images: { create: images.map((image, sortOrder) => ({ ...image, sortOrder })) },
      },
      include: propertyInclude,
    });
  }

  async updateProperty(user: SessionUser, id: string, dto: UpdatePropertyDto) {
    this.requireOwner(user);
    const existing = await this.prisma.property.findFirst({
      where: { id, ownerId: user.id },
      include: { images: true },
    });
    if (!existing) throw new NotFoundException('Listing not found.');
    const { images, availableFrom, status, ...data } = dto;
    if (status === PropertyStatus.PUBLISHED && !images?.length && !existing.images?.length) {
      throw new BadRequestException('Add at least one photo before publishing.');
    }
    return this.prisma.property.update({
      where: { id },
      data: {
        ...data,
        ...(availableFrom ? { availableFrom: new Date(availableFrom) } : {}),
        ...(status ? { status } : {}),
        ...(images
          ? {
              images: {
                deleteMany: {},
                create: images.map((image, sortOrder) => ({ ...image, sortOrder })),
              },
            }
          : {}),
      },
      include: propertyInclude,
    });
  }

  async removeProperty(user: SessionUser, id: string) {
    this.requireOwner(user);
    const property = await this.prisma.property.findFirst({
      where: { id, ownerId: user.id },
      include: { _count: { select: { bookings: true } } },
    });
    if (!property) throw new NotFoundException('Listing not found.');
    if (property._count.bookings) {
      throw new ConflictException('Listings with booking history cannot be removed. Unpublish this listing instead.');
    }
    await this.prisma.property.delete({ where: { id } });
    return { deleted: true };
  }

  async savedListings(userId: string, query: PaginationDto = new PaginationDto()) {
    const where = { userId };
    const [data, total] = await this.prisma.$transaction([
      this.prisma.savedListing.findMany({
        where,
        include: { property: { include: propertyInclude } },
        orderBy: { createdAt: 'desc' },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      this.prisma.savedListing.count({ where }),
    ]);
    return { data, page: query.page, limit: query.limit, total, pages: Math.ceil(total / query.limit) };
  }

  async saveListing(userId: string, propertyId: string) {
    await this.getProperty(propertyId);
    await this.prisma.savedListing.upsert({
      where: { userId_propertyId: { userId, propertyId } },
      create: { userId, propertyId },
      update: {},
    });
    return { saved: true };
  }

  async unsaveListing(userId: string, propertyId: string) {
    await this.prisma.savedListing.deleteMany({ where: { userId, propertyId } });
    return { saved: false };
  }

  async createBooking(user: SessionUser, propertyId: string, dto: CreateBookingDto) {
    if (user.role !== Role.RENTER) throw new ForbiddenException('Only renter accounts can request a viewing.');
    const property = await this.getProperty(propertyId);
    if (property.ownerId === user.id) throw new BadRequestException('You cannot request your own property.');
    const requestedMoveIn = new Date(dto.requestedMoveIn);
    if (requestedMoveIn < new Date(new Date().toDateString())) {
      throw new BadRequestException('Choose a move-in date in the future.');
    }
    return this.prisma.booking.create({
      data: { propertyId, renterId: user.id, message: dto.message.trim(), requestedMoveIn },
      include: { property: { include: propertyInclude } },
    });
  }

  async renterBookings(userId: string, query: PaginationDto = new PaginationDto()) {
    const where = { renterId: userId };
    const [data, total] = await this.prisma.$transaction([
      this.prisma.booking.findMany({
      where,
      include: {
        property: { include: propertyInclude },
        payments: { orderBy: { createdAt: 'desc' } },
      },
      orderBy: { createdAt: 'desc' },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      this.prisma.booking.count({ where }),
    ]);
    return { data, page: query.page, limit: query.limit, total, pages: Math.ceil(total / query.limit) };
  }

  async ownerBookings(user: SessionUser, query: PaginationDto = new PaginationDto()) {
    this.requireOwner(user);
    const where = { property: { ownerId: user.id } };
    const [data, total] = await this.prisma.$transaction([
      this.prisma.booking.findMany({
        where,
        include: { property: true, renter: { select: userView }, payments: true },
        orderBy: { createdAt: 'desc' },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      this.prisma.booking.count({ where }),
    ]);
    return { data, page: query.page, limit: query.limit, total, pages: Math.ceil(total / query.limit) };
  }

  async decideBooking(user: SessionUser, bookingId: string, dto: BookingDecisionDto) {
    this.requireOwner(user);
    const booking = await this.prisma.booking.findFirst({
      where: { id: bookingId, property: { ownerId: user.id } },
    });
    if (!booking) throw new NotFoundException('Request not found.');
    transitionBooking(booking.status, dto.decision as BookingStatus);
    const updated = await this.prisma.booking.updateMany({
      where: { id: booking.id, status: BookingStatus.REQUESTED },
      data: { status: dto.decision },
    });
    if (!updated.count) throw new ConflictException('This request has already been updated.');
    return this.prisma.booking.findUnique({
      where: { id: booking.id },
      include: { property: true, renter: { select: userView } },
    });
  }

  private requireOwner(user: SessionUser) {
    if (user.role !== Role.OWNER) throw new ForbiddenException('Owner access is required.');
  }

  private stripe() {
    if (this.stripeClient) return this.stripeClient;
    const key = process.env.STRIPE_SECRET_KEY;
    if (!key) throw new ServiceUnavailableException('Secure checkout is not configured. Contact the property owner to arrange a viewing.');
    this.stripeClient = new Stripe(key);
    return this.stripeClient;
  }

  async createCheckout(user: SessionUser, bookingId: string, dto: CheckoutDto) {
    if (user.role !== Role.RENTER) throw new ForbiddenException('Only renters can make a booking payment.');
    const booking = await this.prisma.booking.findFirst({
      where: { id: bookingId, renterId: user.id },
      include: { property: true, payments: { where: { status: PaymentStatus.PENDING }, take: 1 } },
    });
    if (!booking) throw new NotFoundException('Request not found.');
    if (booking.status !== BookingStatus.ACCEPTED && booking.status !== BookingStatus.PAYMENT_PENDING) {
      throw new ConflictException('The owner must accept this request before payment.');
    }
    const amount = dto.purpose === PaymentPurpose.DEPOSIT
      ? booking.property.depositAmount
      : booking.property.monthlyRent;
    if (amount <= 0) throw new BadRequestException('This listing has no payment amount for that purpose.');
    const stripe = this.stripe();
    let payment: PaymentRecord | undefined = booking.payments[0];
    if (payment?.stripeCheckoutSessionId) {
      const currentSession = await stripe.checkout.sessions.retrieve(payment.stripeCheckoutSessionId);
      if (currentSession.url && currentSession.status === 'open') return { checkoutUrl: currentSession.url };
      if (currentSession.status !== 'expired') {
        throw new ConflictException('This checkout is already being processed. Refresh your requests shortly.');
      }
      await this.prisma.$transaction([
        this.prisma.payment.updateMany({
          where: { id: payment.id, status: PaymentStatus.PENDING },
          data: { status: PaymentStatus.FAILED },
        }),
        this.prisma.booking.updateMany({
          where: { id: booking.id, status: BookingStatus.PAYMENT_PENDING },
          data: { status: BookingStatus.ACCEPTED },
        }),
      ]);
      payment = undefined;
    }
    if (!payment) {
      payment = await this.prisma.$transaction(async (tx) => {
        const updated = await tx.booking.updateMany({
          where: { id: booking.id, status: BookingStatus.ACCEPTED },
          data: { status: BookingStatus.PAYMENT_PENDING },
        });
        if (!updated.count && booking.status !== BookingStatus.PAYMENT_PENDING) {
          throw new ConflictException('This request has changed. Refresh and try again.');
        }
        return tx.payment.create({
          data: { bookingId: booking.id, amount, purpose: dto.purpose, currency: 'kes' },
        });
      });
    } else if (payment.amount !== amount || payment.purpose !== dto.purpose) {
      throw new ConflictException('A payment is already pending for a different amount or purpose.');
    }
    let checkoutUrl: string;
    let sessionId: string;
    try {
      const session = await stripe.checkout.sessions.create({
        mode: 'payment',
        payment_method_types: ['card'],
        client_reference_id: booking.id,
        success_url: `${process.env.CLIENT_URL ?? 'http://localhost:5173'}/requests?payment=return`,
        cancel_url: `${process.env.CLIENT_URL ?? 'http://localhost:5173'}/requests?payment=cancelled`,
        metadata: { paymentId: payment.id, bookingId: booking.id },
        line_items: [{
          quantity: 1,
          price_data: {
            currency: 'kes',
            unit_amount: amount,
            product_data: {
              name: dto.purpose === PaymentPurpose.DEPOSIT ? 'Rental deposit' : 'First month rent',
              description: `For ${booking.property.title}`,
            },
          },
        }],
      });
      if (!session.url) throw new Error('Stripe did not return a checkout URL.');
      checkoutUrl = session.url;
      sessionId = session.id;
    } catch (error) {
      await this.prisma.$transaction([
        this.prisma.payment.updateMany({
          where: { id: payment.id, status: PaymentStatus.PENDING, stripeCheckoutSessionId: null },
          data: { status: PaymentStatus.FAILED },
        }),
        this.prisma.booking.updateMany({
          where: { id: booking.id, status: BookingStatus.PAYMENT_PENDING },
          data: { status: BookingStatus.ACCEPTED },
        }),
      ]);
      throw error;
    }
    await this.prisma.payment.update({
      where: { id: payment.id },
      data: { stripeCheckoutSessionId: sessionId },
    });
    return { checkoutUrl };
  }

  async ownerPayments(user: SessionUser, query: PaginationDto = new PaginationDto()) {
    this.requireOwner(user);
    const where = { booking: { property: { ownerId: user.id } } };
    const [data, total] = await this.prisma.$transaction([
      this.prisma.payment.findMany({
        where,
        include: { booking: { include: { property: true, renter: { select: userView } } } },
        orderBy: { createdAt: 'desc' },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      this.prisma.payment.count({ where }),
    ]);
    return { data, page: query.page, limit: query.limit, total, pages: Math.ceil(total / query.limit) };
  }

  async paymentWebhook(rawBody: Buffer | undefined, signature: string | undefined) {
    const signingSecret = process.env.STRIPE_WEBHOOK_SECRET;
    if (!process.env.STRIPE_SECRET_KEY) {
      throw new ServiceUnavailableException('Secure checkout is not configured.');
    }
    if (!rawBody || !signature || !signingSecret) {
      throw new BadRequestException('A signed payment event is required.');
    }
    let event: Stripe.Event;
    try {
      event = this.stripe().webhooks.constructEvent(rawBody, signature, signingSecret);
    } catch {
      throw new BadRequestException('Payment signature verification failed.');
    }
    try {
      return await this.prisma.$transaction(async (tx) => {
        if (await tx.webhookEvent.findUnique({ where: { id: event.id } })) {
          return { received: true, duplicate: true };
        }
        await tx.webhookEvent.create({ data: { id: event.id, type: event.type } });
        await this.applyStripeEvent(tx, event);
        return { received: true, duplicate: false };
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        const duplicate = await this.prisma.webhookEvent.findUnique({ where: { id: event.id } });
        if (duplicate) return { received: true, duplicate: true };
      }
      throw error;
    }
  }

  private async applyStripeEvent(tx: Prisma.TransactionClient, event: Stripe.Event) {
    if (event.type === 'charge.refunded') {
      const charge = event.data.object as Stripe.Charge;
      const paymentIntentId = typeof charge.payment_intent === 'string' ? charge.payment_intent : null;
      if (!paymentIntentId) return;
      const refundedPayment = await tx.payment.findUnique({
        where: { stripePaymentIntentId: paymentIntentId },
        include: { booking: true },
      });
      if (refundedPayment && (refundedPayment.status === PaymentStatus.PAID || refundedPayment.status === PaymentStatus.PENDING)) {
        transitionPayment(refundedPayment.status, PaymentStatus.REFUNDED);
        await tx.payment.update({
          where: { id: refundedPayment.id },
          data: { status: PaymentStatus.REFUNDED },
        });
        if (refundedPayment.booking.status === BookingStatus.PAYMENT_PENDING) {
          transitionBooking(refundedPayment.booking.status, BookingStatus.ACCEPTED);
          await tx.booking.update({
            where: { id: refundedPayment.bookingId },
            data: { status: BookingStatus.ACCEPTED },
          });
        }
      }
      return;
    }
    const isSession = event.type.startsWith('checkout.session.');
    if (!isSession) return;
    const session = event.data.object as Stripe.Checkout.Session;
    if (!session.id) return;
    const payment = await tx.payment.findUnique({
      where: { stripeCheckoutSessionId: session.id },
      include: { booking: true },
    });
    if (!payment) throw new NotFoundException('Payment for this checkout session was not found.');

    const succeeded = event.type === 'checkout.session.completed' ||
      event.type === 'checkout.session.async_payment_succeeded';
    const failed = event.type === 'checkout.session.async_payment_failed' ||
      event.type === 'checkout.session.expired';
    if (succeeded && session.payment_status === 'paid' && payment.status === PaymentStatus.PENDING) {
      transitionPayment(payment.status, PaymentStatus.PAID);
      await tx.payment.update({
        where: { id: payment.id },
        data: {
          status: PaymentStatus.PAID,
          stripePaymentIntentId: typeof session.payment_intent === 'string' ? session.payment_intent : null,
        },
      });
      if (payment.booking.status === BookingStatus.PAYMENT_PENDING) {
        transitionBooking(payment.booking.status, BookingStatus.CONFIRMED);
        await tx.booking.update({
          where: { id: payment.bookingId },
          data: { status: BookingStatus.CONFIRMED },
        });
      }
    } else if (failed && payment.status === PaymentStatus.PENDING) {
      transitionPayment(payment.status, PaymentStatus.FAILED);
      await tx.payment.update({ where: { id: payment.id }, data: { status: PaymentStatus.FAILED } });
      if (payment.booking.status === BookingStatus.PAYMENT_PENDING) {
        transitionBooking(payment.booking.status, BookingStatus.ACCEPTED);
        await tx.booking.update({
          where: { id: payment.bookingId },
          data: { status: BookingStatus.ACCEPTED },
        });
      }
    }
  }
}
