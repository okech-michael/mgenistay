import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { BookingStatus, PaymentStatus, Role } from '@prisma/client';
import { JwtService } from '@nestjs/jwt';
import { AppService } from './app.service';
import { UpdatePropertyDto } from './dto';

describe('AppService authorization and payment webhook', () => {
  const prisma = {
    user: {},
    property: { findFirst: jest.fn() },
    booking: {},
    payment: {},
    webhookEvent: {},
    $transaction: jest.fn(),
  };
  const service = new AppService(prisma as never, {} as JwtService);

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('prevents a renter from accessing owner listings', async () => {
    await expect(service.ownerProperties({
      id: 'renter-1',
      email: 'renter@example.test',
      role: Role.RENTER,
    })).rejects.toThrow(ForbiddenException);
  });

  it('scopes listing edits to the owner ID in the signed session', async () => {
    const findFirst = jest.fn().mockResolvedValue(null);
    prisma.property.findFirst = findFirst;
    await expect(service.updateProperty({
      id: 'owner-1',
      email: 'owner@example.test',
      role: Role.OWNER,
    }, 'another-owner-listing', {} as UpdatePropertyDto)).rejects.toThrow('Listing not found.');
    expect(findFirst).toHaveBeenCalledWith({
      where: { id: 'another-owner-listing', ownerId: 'owner-1' },
      include: { images: true },
    });
  });

  it('rejects unsigned or invalidly signed provider events', async () => {
    process.env.STRIPE_WEBHOOK_SECRET = 'whsec_test';
    process.env.STRIPE_SECRET_KEY = 'sk_test_local';
    await expect(service.paymentWebhook(Buffer.from('{}'), undefined))
      .rejects.toThrow(BadRequestException);
    process.env.STRIPE_SECRET_KEY = 'sk_test_local';
    service['stripeClient'] = {
      webhooks: { constructEvent: jest.fn(() => { throw new Error('bad signature'); }) },
    } as never;
    await expect(service.paymentWebhook(Buffer.from('{}'), 'invalid'))
      .rejects.toThrow('Payment signature verification failed.');
  });

  it('confirms a booking only after a verified paid checkout event, and ignores duplicate events', async () => {
    process.env.STRIPE_WEBHOOK_SECRET = 'whsec_test';
    const event = {
      id: 'evt_test_1',
      type: 'checkout.session.completed',
      data: { object: { id: 'cs_test_1', payment_status: 'paid', payment_intent: 'pi_test_1' } },
    };
    service['stripeClient'] = {
      webhooks: { constructEvent: jest.fn(() => event) },
    } as never;
    const tx = {
      webhookEvent: { findUnique: jest.fn().mockResolvedValue(null), create: jest.fn() },
      payment: {
        findUnique: jest.fn().mockResolvedValue({
          id: 'payment-1',
          bookingId: 'booking-1',
          status: PaymentStatus.PENDING,
          booking: { status: BookingStatus.PAYMENT_PENDING },
        }),
        update: jest.fn(),
      },
      booking: { update: jest.fn() },
    };
    prisma.$transaction.mockImplementation((operation: (value: typeof tx) => unknown) => operation(tx));

    await expect(service.paymentWebhook(Buffer.from('payload'), 'valid-signature'))
      .resolves.toEqual({ received: true, duplicate: false });
    expect(tx.payment.update).toHaveBeenCalledWith(expect.objectContaining({
      data: { status: PaymentStatus.PAID, stripePaymentIntentId: 'pi_test_1' },
    }));
    expect(tx.booking.update).toHaveBeenCalledWith(expect.objectContaining({
      data: { status: BookingStatus.CONFIRMED },
    }));

    tx.webhookEvent.findUnique.mockResolvedValue({ id: 'evt_test_1' });
    await expect(service.paymentWebhook(Buffer.from('payload'), 'valid-signature'))
      .resolves.toEqual({ received: true, duplicate: true });
    expect(tx.payment.update).toHaveBeenCalledTimes(1);
  });
});
