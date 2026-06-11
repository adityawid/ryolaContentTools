import type { TokenData } from './types';

const TOKEN_KEY = 'youtube-token';
const EXPIRY_BUFFER_MS = 5 * 60 * 1000;

export function isTokenExpired(expiryDate: number): boolean {
  return Date.now() >= expiryDate - EXPIRY_BUFFER_MS;
}

export function tokenNeedsRefresh(token: TokenData | null): boolean {
  if (!token) return true;
  return isTokenExpired(token.expiryDate);
}

export function serializeToken(token: TokenData): string {
  return JSON.stringify(token);
}

export function deserializeToken(raw: string): TokenData {
  return JSON.parse(raw) as TokenData;
}

export function loadToken(getStoreValue: (key: string) => string | undefined): TokenData | null {
  const raw = getStoreValue(TOKEN_KEY);
  if (!raw) return null;
  try {
    return deserializeToken(raw);
  } catch {
    return null;
  }
}

export function saveToken(
  setStoreValue: (key: string, value: string) => void,
  token: TokenData,
): void {
  setStoreValue(TOKEN_KEY, serializeToken(token));
}

export function clearToken(deleteStoreValue: (key: string) => void): void {
  deleteStoreValue(TOKEN_KEY);
}
