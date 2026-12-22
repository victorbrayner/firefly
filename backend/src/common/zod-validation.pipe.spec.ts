import { BadRequestException } from '@nestjs/common';
import { CreateNoteSchema } from 'contracts';
import { ZodValidationPipe } from './zod-validation.pipe';

describe('ZodValidationPipe', () => {
  const pipe = new ZodValidationPipe(CreateNoteSchema);

  it('returns the parsed value', () => {
    expect(pipe.transform({ title: '  hello  ' })).toEqual({ title: 'hello' });
  });

  it('throws BadRequestException with the issues', () => {
    expect(() => pipe.transform({ title: '' })).toThrow(BadRequestException);
    try {
      pipe.transform({});
    } catch (error) {
      expect((error as BadRequestException).getResponse()).toMatchObject({
        message: 'Validation failed',
        issues: [{ path: ['title'] }],
      });
    }
  });
});
