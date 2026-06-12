import type { TokenData } from './types';

const TOKEN_KEY = 'youtube-tokens';
const EXPIRY_BUFFER_MS = 5 * 60 * 1000;

export function isTokenExpired(expiryDate: number): boolean {
  return Date.now() >= expiryDate - EXPIRY_BUFFER_MS;
}

export function tokenNeedsRefresh(token: TokenData | null): boolean {
  if (!token) return true;
  return isTokenExpired(token.expiryDate);
}

function deserializeTokenMap(raw: string): Record<string, TokenData> {
  try {
    const parsed = JSON.parse(raw);
    if (typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)) {
      return parsed as Record<string, TokenData>;
    }
  } catch { /* fall through */ }
  return {};
}

function serializeTokenMap(map: Record<string, TokenData>): string {
  return JSON.stringify(map);
}

export function loadAllTokens(
  getStoreValue: (key: string) => string | undefined,
): Record<string, TokenData> {
  const raw = getStoreValue(TOKEN_KEY);
  if (!raw) return {};
  return deserializeTokenMap(raw);
}

export function saveTokenForChannel(
  setStoreValue: (key: string, value: string) => void,
  getStoreValue: (key: string) => string | undefined,
  channelId: string,
  token: TokenData,
): void {
  const map = loadAllTokens(getStoreValue);
  map[channelId] = token;
  setStoreValue(TOKEN_KEY, serializeTokenMap(map));
}

export function clearAllTokens(
  deleteStoreValue: (key: string) => void,
): void {
  deleteStoreValue(TOKEN_KEY);
}

export function removeTokenForChannel(
  setStoreValue: (key: string, value: string) => void,
  getStoreValue: (key: string) => string | undefined,
  channelId: string,
): void {
  const map = loadAllTokens(getStoreValue);
  delete map[channelId];
  setStoreValue(TOKEN_KEY, serializeTokenMap(map));
}

export function getChannelIds(
  getStoreValue: (key: string) => string | undefined,
): string[] {
  return Object.keys(loadAllTokens(getStoreValue));
}
