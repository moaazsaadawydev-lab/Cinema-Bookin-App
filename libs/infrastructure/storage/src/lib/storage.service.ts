import { Injectable } from '@nestjs/common';

@Injectable()
export class StorageService {
  async ensureBuckets(): Promise<void> {
    // Part 2 connects @aws-sdk/client-s3 to MinIO and creates cinema-posters & cinema-tickets.
  }
}
