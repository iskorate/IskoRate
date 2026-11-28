type GlobalWithRuntimeFlags = typeof globalThis & {
  __ISKORATE_PRODUCTION?: boolean;
};

export const isProduction =
  (globalThis as GlobalWithRuntimeFlags).__ISKORATE_PRODUCTION ??
  process.env.NODE_ENV === 'production';

export const PORT = Number(process.env.PORT ?? 3001);

export const SESSION_COOKIE = 'iskorate_session';
export const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
