export interface RateLimiter {
  limit(options: { key: string }): Promise<{ success: boolean }>;
}

export interface AppEnv extends Env {
  SONOVAULT_API_KEY?: string;
  BPM_RATE_LIMITER_IP: RateLimiter;
  BPM_RATE_LIMITER_LOCATION: RateLimiter;
}
