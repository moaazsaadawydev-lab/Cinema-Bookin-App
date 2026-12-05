import { Injectable } from '@nestjs/common';

@Injectable()
export class CacheService {
  private readonly memoryStore = new Map<string, string>();

  async get<T>(key: string): Promise<T | null> {
    const raw = this.memoryStore.get(key);
    return raw ? (JSON.parse(raw) as T) : null;
  }

  async set<T>(key: string, value: T): Promise<void> {
    this.memoryStore.set(key, JSON.stringify(value));
  }

  async del(key: string): Promise<void> {
    this.memoryStore.delete(key);
  }
}
