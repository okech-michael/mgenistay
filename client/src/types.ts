export type User = {
  id: string;
  email: string;
  name: string;
  role: 'RENTER' | 'OWNER';
  phone?: string | null;
};

export type Property = {
  id: string;
  ownerId: string;
  title: string;
  description: string;
  address: string;
  area: string;
  city: string;
  monthlyRent: number;
  depositAmount: number;
  bedrooms: number;
  bathrooms: number;
  furnished: boolean;
  petsAllowed: boolean;
  availableFrom: string;
  amenities: string[];
  status: 'DRAFT' | 'PUBLISHED' | 'UNPUBLISHED';
  images: { id?: string; url: string; alt: string; sortOrder?: number }[];
  owner: { id: string; name: string; phone?: string | null };
};

export type Payment = {
  id: string;
  amount: number;
  currency: string;
  purpose: 'DEPOSIT' | 'FIRST_MONTH';
  status: 'PENDING' | 'PAID' | 'FAILED' | 'REFUNDED';
  createdAt: string;
};

export type Booking = {
  id: string;
  message: string;
  requestedMoveIn: string;
  status: 'REQUESTED' | 'ACCEPTED' | 'DECLINED' | 'CANCELLED' | 'PAYMENT_PENDING' | 'CONFIRMED' | 'COMPLETED';
  createdAt: string;
  property: Property;
  renter?: User;
  payments: Payment[];
};

export type PageResult<T> = {
  data: T[];
  page: number;
  limit: number;
  total: number;
  pages: number;
};
