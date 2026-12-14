import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Request } from 'express';

export type SessionUser = { id: string; email: string; role: 'RENTER' | 'OWNER' };
export type AuthRequest = Request & { user: SessionUser; rawBody?: Buffer };

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private readonly jwt: JwtService) {}

  async canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<AuthRequest>();
    const authorization = request.headers.authorization;
    if (!authorization?.startsWith('Bearer ')) throw new UnauthorizedException('Sign in to continue.');
    try {
      const payload = await this.jwt.verifyAsync<SessionUser>(authorization.slice(7));
      if (!payload.id || !payload.email || !['RENTER', 'OWNER'].includes(payload.role)) {
        throw new Error('Invalid token');
      }
      request.user = payload;
      return true;
    } catch {
      throw new UnauthorizedException('Your session is invalid or has expired.');
    }
  }
}
