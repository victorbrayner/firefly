import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import {
  MarkAttendanceSchema,
  ReleaseStudentSchema,
  type AttendanceList,
  type MarkAttendance,
  type MarkResult,
  type ReleaseStudent,
} from 'contracts';
import { MentorGuard } from '../auth/mentor.guard';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { AttendanceService } from './attendance.service';

@Controller('attendance')
@UseGuards(MentorGuard)
export class AttendanceController {
  constructor(private readonly attendance: AttendanceService) {}

  @Get()
  list(): Promise<AttendanceList> {
    return this.attendance.list();
  }

  @Put(':id')
  mark(
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodValidationPipe(MarkAttendanceSchema)) { attendance }: MarkAttendance,
  ): Promise<MarkResult> {
    return this.attendance.mark(id, attendance);
  }

  // O e-mail vai no corpo: no endereço, ficaria nos registros do servidor.
  @Post('releases')
  @HttpCode(204)
  release(
    @Body(new ZodValidationPipe(ReleaseStudentSchema)) { email }: ReleaseStudent,
  ): Promise<void> {
    return this.attendance.release(email);
  }
}
