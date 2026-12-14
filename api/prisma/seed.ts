import 'dotenv/config';
import { randomBytes } from 'node:crypto';
import { hash } from 'bcryptjs';
import { PrismaClient, PropertyStatus, Role } from '@prisma/client';

const prisma = new PrismaClient();

const listings = [
  {
    email: 'host.kilimani@example.test',
    name: 'Kilimani Host',
    title: 'Light-filled apartment near the green loop',
    description: 'Settle into a calm, sunlit home with a breezy balcony and a friendly neighbourhood feel. Walk to cafes, groceries and the Saturday market, with quick routes into the city for work or study.',
    address: 'Kindaruma Road',
    area: 'Kilimani',
    rent: 68000,
    deposit: 68000,
    bedrooms: 2,
    bathrooms: 2,
    furnished: true,
    petsAllowed: true,
    available: '2027-01-15',
    amenities: ['Balcony', 'Laundry', 'Secure entry', 'Water included'],
    image: 'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1400&q=85',
  },
  {
    email: 'host.westlands@example.test',
    name: 'Westlands Host',
    title: 'Quiet corner flat with a city view',
    description: 'A thoughtfully laid-out home on a leafy street, with a bright living room and room to work from home. Everyday shops, transit and green spaces are close by, making the first weeks in town feel easy.',
    address: 'Muthithi Road',
    area: 'Westlands',
    rent: 92000,
    deposit: 92000,
    bedrooms: 2,
    bathrooms: 2,
    furnished: true,
    petsAllowed: false,
    available: '2027-01-20',
    amenities: ['Lift', 'Backup power', 'Gym', 'Concierge'],
    image: 'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1400&q=85',
  },
  {
    email: 'host.kileleshwa@example.test',
    name: 'Kileleshwa Host',
    title: 'A little more room to make your own',
    description: 'Enjoy a spacious, unfurnished home in a peaceful residential pocket. The flexible second bedroom works beautifully as a study, guest room or nursery, and the shared garden is a lovely place to unwind.',
    address: 'Mandera Road',
    area: 'Kileleshwa',
    rent: 76000,
    deposit: 76000,
    bedrooms: 3,
    bathrooms: 2,
    furnished: false,
    petsAllowed: true,
    available: '2027-02-01',
    amenities: ['Garden', 'Parking', 'Balcony', 'Water included'],
    image: 'https://images.unsplash.com/photo-1600566753086-00f18fb6b3ea?auto=format&fit=crop&w=1400&q=85',
  },
  {
    email: 'host.lavington@example.test',
    name: 'Lavington Host',
    title: 'Garden-level home close to local shops',
    description: 'A welcoming, practical space with its own small patio and easy access to neighbourhood shops. It is an excellent option if you want a slower pace while staying connected to the rest of Nairobi.',
    address: 'James Gichuru Road',
    area: 'Lavington',
    rent: 105000,
    deposit: 105000,
    bedrooms: 2,
    bathrooms: 2,
    furnished: true,
    petsAllowed: true,
    available: '2027-01-10',
    amenities: ['Private patio', 'Garden', 'Secure entry', 'Parking'],
    image: 'https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&w=1400&q=85',
  },
  {
    email: 'host.parklands@example.test',
    name: 'Parklands Host',
    title: 'Easy city living with a sunny balcony',
    description: 'A comfortable base for exploring the city, with a practical kitchen and a relaxed open-plan living area. Nearby clinics, markets and bus routes make daily errands straightforward for newcomers.',
    address: 'Limuru Road',
    area: 'Parklands',
    rent: 59000,
    deposit: 59000,
    bedrooms: 1,
    bathrooms: 1,
    furnished: true,
    petsAllowed: false,
    available: '2027-01-25',
    amenities: ['Balcony', 'Lift', 'Security', 'Laundry'],
    image: 'https://images.unsplash.com/photo-1600607687644-c7171b42498f?auto=format&fit=crop&w=1400&q=85',
  },
  {
    email: 'host.karen@example.test',
    name: 'Karen Host',
    title: 'Room to breathe in a leafy setting',
    description: 'A generous family home with a quiet garden and a welcoming feel. The area is known for its green spaces and weekend markets, while local shops and transport links remain within reach.',
    address: 'Ngong Road',
    area: 'Karen',
    rent: 138000,
    deposit: 138000,
    bedrooms: 3,
    bathrooms: 3,
    furnished: false,
    petsAllowed: true,
    available: '2027-02-10',
    amenities: ['Garden', 'Parking', 'Storage', 'Solar water heating'],
    image: 'https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?auto=format&fit=crop&w=1400&q=85',
  },
];

async function seed() {
  for (const [index, listing] of listings.entries()) {
    const owner = await prisma.user.upsert({
      where: { email: listing.email },
      update: { name: listing.name, role: Role.OWNER },
      create: {
        email: listing.email,
        name: listing.name,
        role: Role.OWNER,
        passwordHash: await hash(randomBytes(32).toString('hex'), 10),
      },
    });
    const existing = await prisma.property.findFirst({
      where: { ownerId: owner.id, title: listing.title },
    });
    const propertyData = {
      title: listing.title,
      description: listing.description,
      address: listing.address,
      area: listing.area,
      city: 'Nairobi',
      monthlyRent: listing.rent,
      depositAmount: listing.deposit,
      bedrooms: listing.bedrooms,
      bathrooms: listing.bathrooms,
      furnished: listing.furnished,
      petsAllowed: listing.petsAllowed,
      availableFrom: new Date(`${listing.available}T00:00:00.000Z`),
      amenities: listing.amenities,
      status: PropertyStatus.PUBLISHED,
    };
    if (existing) {
      await prisma.property.update({
        where: { id: existing.id },
        data: {
          ...propertyData,
          images: {
            deleteMany: {},
            create: [{
              url: listing.image,
              alt: `${listing.title}, home in ${listing.area}`,
              sortOrder: 0,
            }],
          },
        },
      });
    } else {
      await prisma.property.create({
        data: {
          ...propertyData,
          ownerId: owner.id,
          images: {
            create: [{
              url: listing.image,
              alt: `${listing.title}, home in ${listing.area}`,
              sortOrder: index,
            }],
          },
        },
      });
    }
  }
}

seed()
  .catch((error: unknown) => {
    console.error('Mgenistay seed failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => prisma.$disconnect());
