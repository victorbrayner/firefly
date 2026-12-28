import { Body, Controller, HttpCode, Post, UseGuards } from '@nestjs/common';
import {
  FindStudentSchema,
  type EraseResult,
  type FindStudent,
  type FoundStudent,
} from 'contracts';
import { MentorGuard } from '../auth/mentor.guard';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { ErasureService } from './erasure.service';

// O e-mail vai sempre no corpo: no endereço, ficaria nos registros do servidor.
@Controller('students')
@UseGuards(MentorGuard)
export class StudentsController {
  constructor(private readonly erasure: ErasureService) {}

  @Post('search')
  @HttpCode(200)
  find(
    @Body(new ZodValidationPipe(FindStudentSchema)) { email }: FindStudent,
  ): Promise<FoundStudent> {
    return this.erasure.find(email);
  }

  @Post('erase')
  @HttpCode(200)
  erase(
    @Body(new ZodValidationPipe(FindStudentSchema)) { email }: FindStudent,
  ): Promise<EraseResult> {
    return this.erasure.erase(email);
  }
}
