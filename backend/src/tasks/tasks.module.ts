import { Module } from '@nestjs/common';
import { BackupsModule } from '../backups/backups.module';
import { MeetingsModule } from '../meetings/meetings.module';
import { TasksController } from './tasks.controller';

@Module({ imports: [BackupsModule, MeetingsModule], controllers: [TasksController] })
export class TasksModule {}
