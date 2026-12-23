import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/client';
import { Pool } from 'pg';

export function buildDatabaseUrl(config: ConfigService): string {
  const explicitUrl = config.get<string>('DATABASE_URL');
  if (explicitUrl) {
    return explicitUrl;
  }

  const user = encodeURIComponent(config.get<string>('POSTGRES_USER') ?? 'cinema');
  const pass = encodeURIComponent(config.get<string>('POSTGRES_PASSWORD') ?? '');
  const host = config.get<string>('POSTGRES_HOST') ?? 'postgres';
  const port = config.get<number>('POSTGRES_PORT') ?? 5432;
  const db = config.get<string>('POSTGRES_DB') ?? 'cinema_db';

  const auth = pass ? `${user}:${pass}@` : `${user}@`;
  return `postgresql://${auth}${host}:${port}/${db}?schema=public`;
}

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);
  private readonly pool: Pool;
  private connected = false;

  constructor(config: ConfigService) {
    const pool = new Pool({ connectionString: buildDatabaseUrl(config) });
    const adapter = new PrismaPg(pool);
    super({ adapter });
    this.pool = pool;
  }

  async onModuleInit(): Promise<void> {
    try {
      await this.$connect();
      this.connected = true;
      this.logger.log('Connected to PostgreSQL via Prisma');
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      this.logger.warn(`PostgreSQL connection deferred: ${message}`);
    }
  }

  async onModuleDestroy(): Promise<void> {
    if (this.connected) {
      await this.$disconnect();
      this.connected = false;
    }
    await this.pool.end().catch(() => undefined);
  }

  isReady(): boolean {
    return this.connected;
  }
}
