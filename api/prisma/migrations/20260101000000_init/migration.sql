CREATE TYPE "Role" AS ENUM ('RENTER', 'OWNER');
CREATE TYPE "PropertyStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'UNPUBLISHED');
CREATE TYPE "BookingStatus" AS ENUM ('REQUESTED', 'ACCEPTED', 'DECLINED', 'CANCELLED', 'PAYMENT_PENDING', 'CONFIRMED', 'COMPLETED');
CREATE TYPE "PaymentStatus" AS ENUM ('PENDING', 'PAID', 'FAILED', 'REFUNDED');
CREATE TYPE "PaymentPurpose" AS ENUM ('DEPOSIT', 'FIRST_MONTH');

CREATE TABLE "User" (
  "id" TEXT NOT NULL, "email" TEXT NOT NULL, "passwordHash" TEXT NOT NULL, "name" TEXT NOT NULL,
  "role" "Role" NOT NULL DEFAULT 'RENTER', "phone" TEXT, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL, CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "Property" (
  "id" TEXT NOT NULL, "ownerId" TEXT NOT NULL, "title" TEXT NOT NULL, "description" TEXT NOT NULL,
  "address" TEXT NOT NULL, "area" TEXT NOT NULL, "city" TEXT NOT NULL, "monthlyRent" INTEGER NOT NULL,
  "depositAmount" INTEGER NOT NULL, "bedrooms" INTEGER NOT NULL, "bathrooms" INTEGER NOT NULL,
  "furnished" BOOLEAN NOT NULL DEFAULT false, "petsAllowed" BOOLEAN NOT NULL DEFAULT false,
  "availableFrom" TIMESTAMP(3) NOT NULL, "amenities" TEXT[] NOT NULL, "status" "PropertyStatus" NOT NULL DEFAULT 'DRAFT',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Property_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "Property_monthlyRent_check" CHECK ("monthlyRent" > 0),
  CONSTRAINT "Property_depositAmount_check" CHECK ("depositAmount" >= 0),
  CONSTRAINT "Property_bedrooms_check" CHECK ("bedrooms" >= 0),
  CONSTRAINT "Property_bathrooms_check" CHECK ("bathrooms" >= 1)
);
CREATE TABLE "PropertyImage" (
  "id" TEXT NOT NULL, "propertyId" TEXT NOT NULL, "url" TEXT NOT NULL, "alt" TEXT NOT NULL,
  "sortOrder" INTEGER NOT NULL DEFAULT 0, CONSTRAINT "PropertyImage_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "SavedListing" (
  "userId" TEXT NOT NULL, "propertyId" TEXT NOT NULL, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "SavedListing_pkey" PRIMARY KEY ("userId", "propertyId")
);
CREATE TABLE "Booking" (
  "id" TEXT NOT NULL, "propertyId" TEXT NOT NULL, "renterId" TEXT NOT NULL, "message" TEXT NOT NULL,
  "requestedMoveIn" TIMESTAMP(3) NOT NULL, "status" "BookingStatus" NOT NULL DEFAULT 'REQUESTED',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Booking_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "Payment" (
  "id" TEXT NOT NULL, "bookingId" TEXT NOT NULL, "amount" INTEGER NOT NULL,   "currency" TEXT NOT NULL DEFAULT 'kes',
  "purpose" "PaymentPurpose" NOT NULL, "status" "PaymentStatus" NOT NULL DEFAULT 'PENDING',
  "stripeCheckoutSessionId" TEXT, "stripePaymentIntentId" TEXT, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL, CONSTRAINT "Payment_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "Payment_amount_check" CHECK ("amount" > 0)
);
CREATE TABLE "WebhookEvent" (
  "id" TEXT NOT NULL, "type" TEXT NOT NULL, "processedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "WebhookEvent_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "User_email_key" ON "User"("email");
CREATE INDEX "User_role_idx" ON "User"("role");
CREATE INDEX "Property_status_city_area_idx" ON "Property"("status", "city", "area");
CREATE INDEX "Property_monthlyRent_bedrooms_idx" ON "Property"("monthlyRent", "bedrooms");
CREATE INDEX "Property_availableFrom_idx" ON "Property"("availableFrom");
CREATE INDEX "Property_ownerId_status_idx" ON "Property"("ownerId", "status");
CREATE INDEX "PropertyImage_propertyId_sortOrder_idx" ON "PropertyImage"("propertyId", "sortOrder");
CREATE INDEX "SavedListing_userId_createdAt_idx" ON "SavedListing"("userId", "createdAt");
CREATE INDEX "Booking_propertyId_status_createdAt_idx" ON "Booking"("propertyId", "status", "createdAt");
CREATE INDEX "Booking_renterId_createdAt_idx" ON "Booking"("renterId", "createdAt");
CREATE UNIQUE INDEX "Payment_stripeCheckoutSessionId_key" ON "Payment"("stripeCheckoutSessionId");
CREATE UNIQUE INDEX "Payment_stripePaymentIntentId_key" ON "Payment"("stripePaymentIntentId");
CREATE INDEX "Payment_bookingId_status_idx" ON "Payment"("bookingId", "status");
CREATE INDEX "Payment_createdAt_idx" ON "Payment"("createdAt");

ALTER TABLE "Property" ADD CONSTRAINT "Property_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "PropertyImage" ADD CONSTRAINT "PropertyImage_propertyId_fkey" FOREIGN KEY ("propertyId") REFERENCES "Property"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "SavedListing" ADD CONSTRAINT "SavedListing_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "SavedListing" ADD CONSTRAINT "SavedListing_propertyId_fkey" FOREIGN KEY ("propertyId") REFERENCES "Property"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_propertyId_fkey" FOREIGN KEY ("propertyId") REFERENCES "Property"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_renterId_fkey" FOREIGN KEY ("renterId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "Booking"("id") ON DELETE CASCADE ON UPDATE CASCADE;
