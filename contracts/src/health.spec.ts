import { HealthStatusSchema } from './health';

describe('health contract', () => {
  it.each(['ok', 'degraded', 'down'])('accepts status %s', (status) => {
    expect(HealthStatusSchema.parse({ status })).toEqual({ status });
  });

  it('rejects an unknown status', () => {
    expect(HealthStatusSchema.safeParse({ status: 'maybe' }).success).toBe(false);
  });
});
