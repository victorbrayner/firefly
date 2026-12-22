import { Body, Controller, Delete, Get, HttpCode, Param, Post, UseGuards } from '@nestjs/common';
import { BlockSchema, type Block } from 'contracts';
import { MentorGuard } from '../auth/mentor.guard';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { BlocksService } from './blocks.service';

/* Toda mudança devolve a lista atualizada, já com os períodos unidos. */
@Controller('blocks')
@UseGuards(MentorGuard)
export class BlocksController {
  constructor(private readonly blocks: BlocksService) {}

  @Get()
  list(): Promise<Block[]> {
    return this.blocks.list();
  }

  @Post()
  @HttpCode(200)
  block(@Body(new ZodValidationPipe(BlockSchema)) block: Block): Promise<Block[]> {
    return this.blocks.block(block);
  }

  @Delete(':first/:last')
  unblock(@Param(new ZodValidationPipe(BlockSchema)) block: Block): Promise<Block[]> {
    return this.blocks.unblock(block);
  }
}
