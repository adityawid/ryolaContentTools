import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const mockStore = {
  get: vi.fn(),
  set: vi.fn(),
  delete: vi.fn(),
};

vi.mock('electron', () => ({
  app: {
    getPath: () => '/fake/path',
  },
}));

import {
  isTokenExpired,
  tokenNeedsRefresh,
  serializeToken,
  deserializeToken,
} from '../src/token-store';

describe('isTokenExpired', () => {
  it('returns true if expiryDate is in the past', () => {
    expect(isTokenExpired(Date.now() - 1000)).toBe(true);
  });

  it('returns false if expiryDate is in the future', () => {
    expect(isTokenExpired(Date.now() + 3600000)).toBe(false);
  });

  it('returns true if expiryDate is within 5 minute buffer', () => {
    expect(isTokenExpired(Date.now() + 200000)).toBe(true);
  });
});

describe('tokenNeedsRefresh', () => {
  it('returns true if no token data', () => {
    expect(tokenNeedsRefresh(null)).toBe(true);
  });

  it('returns true if token expired', () => {
    expect(tokenNeedsRefresh({ accessToken: 'x', refreshToken: 'y', expiryDate: Date.now() - 1 }))
      .toBe(true);
  });

  it('returns false if token valid', () => {
    expect(tokenNeedsRefresh({ accessToken: 'x', refreshToken: 'y', expiryDate: Date.now() + 3600000 }))
      .toBe(false);
  });
});

describe('serializeToken / deserializeToken', () => {
  it('round-trips token data', () => {
    const token = {
      accessToken: 'ya29.test',
      refreshToken: '1//test',
      expiryDate: Date.now() + 3600000,
    };
    const serialized = serializeToken(token);
    expect(deserializeToken(serialized)).toEqual(token);
  });
});
