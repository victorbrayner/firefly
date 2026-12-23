import { Module } from '@nestjs/common';
import { MeetingsModule } from '../meetings/meetings.module';
import { TasksController } from './tasks.controller';

@Module({ imports: [MeetingsModule], controllers: [TasksController] })
export class TasksModule {}
