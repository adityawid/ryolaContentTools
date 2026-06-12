import { describe, it, expect, vi } from 'vitest';
import { buildOAuthUrl, parseAuthCodeFromUrl } from '../src/oauth';

describe('buildOAuthUrl', () => {
  it('builds correct Google OAuth URL', () => {
    const url = buildOAuthUrl({
      clientId: 'test-client-id',
      redirectUri: 'http://localhost:3000/callback',
      clientSecret: 'secret',
      scopes: ['scope1', 'scope2'],
    });
    const parsed = new URL(url);
    expect(parsed.origin).toBe('https://accounts.google.com');
    expect(parsed.pathname).toBe('/o/oauth2/v2/auth');
    expect(parsed.searchParams.get('client_id')).toBe('test-client-id');
    expect(parsed.searchParams.get('redirect_uri')).toBe('http://localhost:3000/callback');
    expect(parsed.searchParams.get('response_type')).toBe('code');
    expect(parsed.searchParams.get('scope')).toBe('scope1 scope2');
    expect(parsed.searchParams.get('access_type')).toBe('offline');
  });
});

describe('parseAuthCodeFromUrl', () => {
  it('extracts code from redirect URL', () => {
    expect(parseAuthCodeFromUrl('http://localhost:3000/callback?code=auth-code-123&scope=yt')).toBe('auth-code-123');
  });
  it('returns null if no code param', () => {
    expect(parseAuthCodeFromUrl('http://localhost:3000/callback?error=access_denied')).toBeNull();
  });
});
