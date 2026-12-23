import { z } from 'zod';

export const backendEnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  API_PORT: z.coerce.number().int().positive().default(3001),
  DATABASE_URL: z.string().min(1).optional(),
  POSTGRES_HOST: z.string().default('postgres'),
  POSTGRES_PORT: z.coerce.number().int().positive().default(5432),
  POSTGRES_USER: z.string().default('cinema'),
  POSTGRES_PASSWORD: z.string().default(''),
  POSTGRES_DB: z.string().default('cinema_db'),
  REDIS_URL: z.string().min(1).optional(),
  REDIS_HOST: z.string().default('redis'),
  REDIS_PORT: z.coerce.number().int().positive().default(6379),
  REDIS_USER: z.string().optional(),
  REDIS_PASSWORD: z.string().optional(),
  RABBITMQ_URL: z.string().min(1).optional(),
  RABBITMQ_HOST: z.string().default('rabbitmq'),
  RABBITMQ_PORT: z.coerce.number().int().positive().default(5672),
  RABBITMQ_USER: z.string().default('cinema'),
  RABBITMQ_PASSWORD: z.string().default(''),
  SMTP_HOST: z.string().default('mailpit'),
  SMTP_PORT: z.coerce.number().int().positive().default(1025),
  SMTP_SECURE: z
    .enum(['true', 'false'])
    .default('false')
    .transform((v) => v === 'true'),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),
  SMTP_FROM: z.string().default('Cinema <no-reply@cinema.local>'),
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
