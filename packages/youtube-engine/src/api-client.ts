import type { YouTubeError } from './types';

const MAX_RETRIES = 3;
const INITIAL_RETRY_DELAY = 1000;

interface ApiClientDeps {
  fetch: typeof fetch;
  getAccessToken: () => string;
}

export function createApiClient(deps: ApiClientDeps) {
  async function request(
    method: string,
    url: string,
    params?: Record<string, string>,
    body?: unknown,
    retryCount = 0,
  ): Promise<unknown> {
    const accessToken = deps.getAccessToken();
    let fullUrl = url;
    if (params) {
      const searchParams = new URLSearchParams(params);
      fullUrl = `${url}?${searchParams.toString()}`;
    }

    const response = await deps.fetch(fullUrl, {
      method,
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: body ? JSON.stringify(body) : undefined,
    });

    if (!response.ok) {
      const errorBody = await response.json().catch(() => ({}));
      const message = errorBody?.error?.message || `HTTP ${response.status}`;

      if (response.status === 429 && retryCount < MAX_RETRIES) {
        const delay = INITIAL_RETRY_DELAY * Math.pow(2, retryCount);
        await new Promise((resolve) => setTimeout(resolve, delay));
        return request(method, url, params, body, retryCount + 1);
      }

      const err = new Error(message) as Error & { code: string; status: number };
      err.code = errorBody?.error?.code || 'UNKNOWN';
      err.status = response.status;
      throw err;
    }

    return response.json();
  }

  return {
    get: (url: string, params?: Record<string, string>) => request('GET', url, params),
    post: (url: string, body: unknown) => request('POST', url, undefined, body),
  };
}

export type ApiClient = ReturnType<typeof createApiClient>;
