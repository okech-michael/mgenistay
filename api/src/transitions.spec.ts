import { BadRequestException } from '@nestjs/common';
import { BookingStatus, PaymentStatus } from '@prisma/client';
import { transitionBooking, transitionPayment } from './transitions';

describe('booking and payment transitions', () => {
  it('allows an owner-accepted request to enter payment and confirms only from payment pending', () => {
    expect(transitionBooking(BookingStatus.ACCEPTED, BookingStatus.PAYMENT_PENDING))
      .toBe(BookingStatus.PAYMENT_PENDING);
    expect(transitionBooking(BookingStatus.PAYMENT_PENDING, BookingStatus.CONFIRMED))
      .toBe(BookingStatus.CONFIRMED);
  });

  it('rejects confirmation before an accepted request has entered payment', () => {
    expect(() => transitionBooking(BookingStatus.REQUESTED, BookingStatus.CONFIRMED))
      .toThrow(BadRequestException);
  });

  it('allows failed checkout to be retried only through an accepted booking', () => {
    expect(transitionPayment(PaymentStatus.PENDING, PaymentStatus.FAILED)).toBe(PaymentStatus.FAILED);
    expect(() => transitionPayment(PaymentStatus.FAILED, PaymentStatus.PAID))
      .toThrow(BadRequestException);
  });
});
