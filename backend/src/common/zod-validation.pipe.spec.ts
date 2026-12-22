import { BadRequestException } from '@nestjs/common';
import { LoginFinishSchema } from 'contracts';
import { ZodValidationPipe } from './zod-validation.pipe';

describe('ZodValidationPipe', () => {
  const pipe = new ZodValidationPipe(LoginFinishSchema);

  it('returns the parsed value', () => {
    expect(pipe.transform({ code: 'c', nonce: 'n', extra: 1 })).toEqual({ code: 'c', nonce: 'n' });
  });

  it('throws BadRequestException with the issues', () => {
    expect(() => pipe.transform({ code: '', nonce: 'n' })).toThrow(BadRequestException);
    try {
      pipe.transform({ nonce: 'n' });
    } catch (error) {
      expect((error as BadRequestException).getResponse()).toMatchObject({
        message: 'Validation failed',
        issues: [{ path: ['code'] }],
      });
    }
  });
});
