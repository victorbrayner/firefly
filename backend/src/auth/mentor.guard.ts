import {
  CanActivate,
  createParamDecorator,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import type { MentorSession } from 'contracts';
import type { Request } from 'express';
import { AuthService } from './auth.service';

type MentorRequest = Request & { mentor?: { token: string; session: MentorSession } };

/* Toda rota do mentor usa @UseGuards(MentorGuard). */
@Injectable()
export class MentorGuard implements CanActivate {
  constructor(private readonly auth: AuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<MentorRequest>();
    const token = /^Bearer (\S+)$/.exec(request.headers.authorization ?? '')?.[1];
    const session = token ? await this.auth.findSession(token) : null;
    if (!token || !session) throw new UnauthorizedException();
    request.mentor = { token, session };
    return true;
  }
}

export const Mentor = createParamDecorator((_: unknown, context: ExecutionContext) => {
  return context.switchToHttp().getRequest<MentorRequest>().mentor;
});
