// Name of the httpOnly cookie that holds the backend access token
export const AUTH_COOKIE_NAME = "access_token";

// Used only if the token has no expiry (it normally does)
export const DEFAULT_COOKIE_MAX_AGE = 60 * 60 * 24; // 1 day, in seconds

// Browser calls to the NestJS backend go through this Next.js route
export const BACKEND_PROXY_PATH = "/api/backend";
