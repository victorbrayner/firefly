import { Module } from '@nestjs/common';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { GoogleLogin } from './google-login';
import { MentorGuard } from './mentor.guard';

@Module({
  controllers: [AuthController],
  providers: [AuthService, GoogleLogin, MentorGuard],
  exports: [AuthService, MentorGuard],
})
export class AuthModule {}
