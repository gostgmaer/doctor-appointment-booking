import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Reflector } from '@nestjs/core';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';
import {
  AuthenticatedRequest,
  AuthenticatedUser,
} from '../interfaces/authenticated-user.interface';

type JwtPayload = {
  sub: string;
  email: string;
  role?: string;
  roles?: string[];
  permissions?: string[];
  tenantId?: string;
  sessionId?: string;
  iss?: string;
  exp?: number;
};

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly reflector: Reflector,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isPublic) {
      return true;
    }

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const token = this.extractToken(request);

    if (!token) {
      throw new UnauthorizedException('Missing bearer token');
    }

    try {
      const payload = this.jwtService.verify<JwtPayload>(token, {
        secret: this.configService.get<string>('auth.jwtSecret', { infer: true }),
      });

      const expectedIssuer = this.configService.get<string>('auth.jwtIssuer', { infer: true });
      if (expectedIssuer && payload.iss && payload.iss !== expectedIssuer) {
        throw new UnauthorizedException('Token issuer is invalid');
      }

      const roles = payload.roles?.length ? payload.roles : payload.role ? [payload.role] : [];
      const role = payload.role ?? roles[0] ?? 'doctor';

      const user: AuthenticatedUser = {
        userId: payload.sub,
        doctorId: payload.sub,
        email: payload.email,
        role,
        roles,
        permissions: payload.permissions ?? [],
        tenantId: payload.tenantId,
        sessionId: payload.sessionId,
      };

      request.user = user;
      return true;
    } catch (error) {
      if (error instanceof UnauthorizedException) {
        throw error;
      }
      throw new UnauthorizedException('Invalid or expired token');
    }
  }

  private extractToken(request: AuthenticatedRequest): string | null {
    const header = request.headers.authorization;
    if (!header || !header.startsWith('Bearer ')) {
      return null;
    }
    return header.slice(7);
  }
}