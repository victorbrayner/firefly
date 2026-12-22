import { Body, Controller, Delete, Get, HttpCode, Post, UseGuards } from '@nestjs/common';
import {
  LoginFinishSchema,
  type LoginFinish,
  type LoginResult,
  type LoginStart,
  type MentorSession,
} from 'contracts';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { AuthService } from './auth.service';
import { Mentor, MentorGuard } from './mentor.guard';

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('google/start')
  @HttpCode(200)
  start(): Promise<LoginStart> {
    return this.auth.start();
  }

  @Post('google/finish')
  @HttpCode(200)
  finish(@Body(new ZodValidationPipe(LoginFinishSchema)) body: LoginFinish): Promise<LoginResult> {
    return this.auth.finish(body);
  }

  @Get('session')
  @UseGuards(MentorGuard)
  session(@Mentor() mentor: { session: MentorSession }): MentorSession {
    return mentor.session;
  }

  @Delete('session')
  @HttpCode(204)
  @UseGuards(MentorGuard)
  end(@Mentor() mentor: { token: string }): Promise<void> {
    return this.auth.end(mentor.token);
  }
}
