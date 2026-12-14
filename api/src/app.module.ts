import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthGuard } from './auth.guard';
import { PrismaService } from './prisma.service';

const jwtSecret = process.env.JWT_SECRET;
const jwtExpiresInSeconds = Number(process.env.JWT_EXPIRES_IN_SECONDS ?? 86400);
if (!jwtSecret || jwtSecret.length < 32) {
  throw new Error('JWT_SECRET must be set to at least 32 characters before the API starts.');
}
if (!Number.isInteger(jwtExpiresInSeconds) || jwtExpiresInSeconds < 60) {
  throw new Error('JWT_EXPIRES_IN_SECONDS must be an integer of at least 60.');
}

@Module({
  imports: [
    JwtModule.register({
      secret: jwtSecret,
      signOptions: { expiresIn: jwtExpiresInSeconds },
    }),
  ],
  controllers: [AppController],
  providers: [AppService, PrismaService, AuthGuard],
})
export class AppModule {}
