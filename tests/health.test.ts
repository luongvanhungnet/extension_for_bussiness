import { describe, expect, it } from 'vitest';
import { isHealthy } from '../src/shared/health.js';

describe('health check', () => {
  it('returns true', () => {
    expect(isHealthy()).toBe(true);
  });
});
