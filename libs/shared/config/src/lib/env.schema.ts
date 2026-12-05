import { z } from 'zod';

export const backendEnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  API_PORT: z.coerce.number().int().positive().default(3001),
  DATABASE_URL: z.string().min(1).optional(),
  REDIS_URL: z.string().min(1).optional(),
  RABBITMQ_URL: z.string().min(1).optional(),
  MINIO_ENDPOINT: z.string().min(1),
  MINIO_PUBLIC_ENDPOINT: z.string().min(1),
  MINIO_ROOT_USER: z.string().min(1),
  MINIO_ROOT_PASSWORD: z.string().min(1),
  MINIO_BUCKET_MEDIA: z.string().default('cinema-media'),
  MINIO_BUCKET_POSTERS: z.string().default('cinema-posters'),
  MINIO_BUCKET_TICKETS: z.string().default('cinema-tickets'),
  CLAMAV_ENABLED: z
    .enum(['true', 'false'])
    .default('true')
    .transform((v) => v === 'true'),
  CLAMAV_HOST: z.string().default('clamav'),
  CLAMAV_PORT: z.coerce.number().int().positive().default(3310),
  JWT_ACCESS_SECRET: z.string().min(16),
  JWT_REFRESH_SECRET: z.string().min(16),
  JWT_ACCESS_TTL: z.string().default('15m'),
  JWT_REFRESH_TTL: z.string().default('7d'),
});

export type BackendEnv = z.infer<typeof backendEnvSchema>;

export function validateBackendEnv(env: Record<string, unknown>): BackendEnv {
  return backendEnvSchema.parse(env);
}
