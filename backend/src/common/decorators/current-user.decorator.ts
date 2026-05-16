import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { AuthenticatedRequest } from '../interfaces/authenticated-user.interface';

export const CurrentUser = createParamDecorator(
  (property: keyof AuthenticatedRequest['user'] | undefined, context: ExecutionContext) => {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    return property ? request.user?.[property] : request.user;
  },
);