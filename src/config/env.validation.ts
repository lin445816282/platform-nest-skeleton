export function validateEnv(config: Record<string, any>) {
  const defaults: Record<string, any> = {
    NODE_ENV: 'development',
    PORT: 3000,
    APP_NAME: 'platform-api',
    LOG_LEVEL: 'info',
    DATABASE_SSL: false,
    DATABASE_POOL_MAX: 20,
    DATABASE_POOL_MIN: 5,
    REDIS_POOL_MAX: 20,
    REDIS_POOL_MIN: 5,
    BCRYPT_ROUNDS: 12,
    THROTTLE_TTL: 300,
    THROTTLE_LIMIT: 10,
    OPENAPI_SANDBOX_ENABLED: true,
    OPENAPI_RATE_LIMIT_PER_KEY: 1000,
    OPENAPI_DEFAULT_QUOTA: 10000,
    AUDIT_ENABLED: true,
    AUDIT_ASYNC: true,
    AUDIT_RETENTION_DAYS: 180,
    OTEL_TRACES_SAMPLER: 'always_on',
    OTEL_SERVICE_NAME: 'platform-api',
  };

  const result: Record<string, any> = { ...defaults };
  
  for (const [key, value] of Object.entries(config)) {
    if (value !== undefined && value !== null && value !== '') {
      result[key] = value;
    }
  }

  return result;
}
