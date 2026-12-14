import { BadRequestException } from '@nestjs/common';
import { BookingStatus, PaymentStatus } from '@prisma/client';

const bookingTransitions: Record<BookingStatus, BookingStatus[]> = {
  REQUESTED: ['ACCEPTED', 'DECLINED', 'CANCELLED'],
  ACCEPTED: ['PAYMENT_PENDING', 'CANCELLED'],
  DECLINED: [],
  CANCELLED: [],
  PAYMENT_PENDING: ['ACCEPTED', 'CONFIRMED', 'CANCELLED'],
  CONFIRMED: ['COMPLETED', 'CANCELLED'],
  COMPLETED: [],
};

const paymentTransitions: Record<PaymentStatus, PaymentStatus[]> = {
  PENDING: ['PAID', 'FAILED', 'REFUNDED'],
  PAID: ['REFUNDED'],
  FAILED: [],
  REFUNDED: [],
};

export function transitionBooking(from: BookingStatus, to: BookingStatus): BookingStatus {
  if (!bookingTransitions[from].includes(to)) {
    throw new BadRequestException(`Booking cannot transition from ${from} to ${to}.`);
  }
  return to;
}

export function transitionPayment(from: PaymentStatus, to: PaymentStatus): PaymentStatus {
  if (!paymentTransitions[from].includes(to)) {
    throw new BadRequestException(`Payment cannot transition from ${from} to ${to}.`);
  }
  return to;
}
