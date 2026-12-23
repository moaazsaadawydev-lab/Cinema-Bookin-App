import { defineConfig } from 'prisma/config';

function resolveDatabaseUrl(): string {
  if (process.env.DATABASE_URL) {
    return process.env.DATABASE_URL;
  }

  const user = encodeURIComponent(process.env.POSTGRES_USER ?? 'cinema');
  const pass = encodeURIComponent(process.env.POSTGRES_PASSWORD ?? '');
  const host = process.env.POSTGRES_HOST ?? 'postgres';
  const port = process.env.POSTGRES_PORT ?? '5432';
  const db = process.env.POSTGRES_DB ?? 'cinema_db';
  const auth = pass ? `${user}:${pass}@` : `${user}@`;

  return `postgresql://${auth}${host}:${port}/${db}?schema=public`;
}

export default defineConfig({
  schema: 'libs/infrastructure/database/prisma/schema.prisma',
  migrations: {
    path: 'libs/infrastructure/database/prisma/migrations',
  },
  datasource: {
    url: resolveDatabaseUrl(),
  },
});
