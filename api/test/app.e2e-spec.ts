import { ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import request = require('supertest');
import { AppController } from '../src/app.controller';
import { AuthGuard } from '../src/auth.guard';
import { AppService } from '../src/app.service';

describe('Mgenistay API (e2e)', () => {
  let app: INestApplication;
  const service = {
    health: jest.fn().mockReturnValue({ status: 'ok', service: 'mgenistay-api' }),
    register: jest.fn().mockResolvedValue({
      user: { id: 'user-test', email: 'new@example.test', name: 'New Renter', role: 'RENTER' },
      accessToken: 'test-token',
    }),
  };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [AppController],
      providers: [
        { provide: AppService, useValue: service },
        AuthGuard,
        { provide: JwtService, useValue: { verifyAsync: jest.fn() } },
      ],
    }).compile();
    app = moduleRef.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }));
    await app.init();
  });

  afterAll(async () => { if (app) await app.close(); });

  it('serves the health endpoint', async () => {
    await request(app.getHttpServer())
      .get('/health')
      .expect(200)
      .expect({ status: 'ok', service: 'mgenistay-api' });
  });

  it('validates registration DTOs and rejects browser-supplied roles', async () => {
    await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        email: 'new@example.test',
        name: 'New Renter',
        password: 'a-valid-password',
        role: 'OWNER',
      })
      .expect(400);
    expect(service.register).not.toHaveBeenCalled();
  });

  it('creates a renter account from a validated request', async () => {
    await request(app.getHttpServer())
      .post('/auth/register')
      .send({ email: 'new@example.test', name: 'New Renter', password: 'a-valid-password' })
      .expect(201)
      .expect((response) => {
        expect(response.body.user.role).toBe('RENTER');
        expect(response.body.accessToken).toBe('test-token');
      });
    expect(service.register).toHaveBeenCalledTimes(1);
  });
});
