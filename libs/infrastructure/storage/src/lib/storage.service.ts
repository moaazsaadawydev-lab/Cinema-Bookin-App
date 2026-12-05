import {
  CreateBucketCommand,
  DeleteObjectCommand,
  GetObjectCommand,
  HeadBucketCommand,
  HeadObjectCommand,
  PutBucketPolicyCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { Injectable, Logger, NotFoundException, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Readable } from 'stream';

export interface StoredObjectHead {
  contentLength: number;
  contentType: string | undefined;
}

@Injectable()
export class StorageService implements OnModuleInit {
  private readonly logger = new Logger(StorageService.name);
  private readonly internalClient: S3Client;
  private readonly publicSigningClient: S3Client;
  private readonly publicEndpoint: string;
  private readonly mediaBucket: string;
  private readonly postersBucket: string;
  private readonly ticketsBucket: string;

  constructor(private readonly config: ConfigService) {
    const endpoint = this.config.getOrThrow<string>('MINIO_ENDPOINT');
    this.publicEndpoint = this.config.getOrThrow<string>('MINIO_PUBLIC_ENDPOINT').replace(/\/$/, '');
    const accessKeyId = this.config.getOrThrow<string>('MINIO_ROOT_USER');
    const secretAccessKey = this.config.getOrThrow<string>('MINIO_ROOT_PASSWORD');

    this.mediaBucket = this.config.get<string>('MINIO_BUCKET_MEDIA') ?? 'cinema-media';
    this.postersBucket = this.config.get<string>('MINIO_BUCKET_POSTERS') ?? 'cinema-posters';
    this.ticketsBucket = this.config.get<string>('MINIO_BUCKET_TICKETS') ?? 'cinema-tickets';

    const sharedClientConfig = {
      region: 'us-east-1',
      forcePathStyle: true,
      credentials: { accessKeyId, secretAccessKey },
    };

    this.internalClient = new S3Client({ ...sharedClientConfig, endpoint });
    this.publicSigningClient = new S3Client({
      ...sharedClientConfig,
      endpoint: this.publicEndpoint,
    });
  }

  getMediaBucket(): string {
    return this.mediaBucket;
  }

  async onModuleInit(): Promise<void> {
    try {
      await this.ensureBuckets();
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      this.logger.warn(`MinIO bucket bootstrap skipped (MinIO may be offline): ${message}`);
    }
  }

  async ensureBuckets(): Promise<void> {
    const buckets = [this.mediaBucket, this.postersBucket, this.ticketsBucket];
    for (const bucket of buckets) {
      try {
        await this.internalClient.send(new HeadBucketCommand({ Bucket: bucket }));
      } catch {
        await this.internalClient.send(new CreateBucketCommand({ Bucket: bucket }));
        this.logger.log(`Created MinIO bucket "${bucket}"`);
      }
    }

    const publicProcessedPolicy = {
      Version: '2012-10-17',
      Statement: [
        {
          Sid: 'AllowPublicReadProcessedMedia',
          Effect: 'Allow',
          Principal: '*',
          Action: ['s3:GetObject'],
          Resource: [`arn:aws:s3:::${this.mediaBucket}/processed/*`],
        },
      ],
    };

    await this.internalClient.send(
      new PutBucketPolicyCommand({
        Bucket: this.mediaBucket,
        Policy: JSON.stringify(publicProcessedPolicy),
      }),
    );
  }

  async createPresignedPutUrl(
    bucket: string,
    key: string,
    contentType: string,
    expiresInSeconds = 300,
  ): Promise<string> {
    const command = new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      ContentType: contentType,
    });
    return getSignedUrl(this.publicSigningClient, command, { expiresIn: expiresInSeconds });
  }

  async createPresignedGetUrl(
    bucket: string,
    key: string,
    expiresInSeconds = 300,
    contentDisposition = 'attachment',
  ): Promise<string> {
    const command = new GetObjectCommand({
      Bucket: bucket,
      Key: key,
      ResponseContentDisposition: contentDisposition,
      ResponseContentType: undefined,
    });
    return getSignedUrl(this.publicSigningClient, command, { expiresIn: expiresInSeconds });
  }

  async headObject(bucket: string, key: string): Promise<StoredObjectHead> {
    try {
      const res = await this.internalClient.send(
        new HeadObjectCommand({ Bucket: bucket, Key: key }),
      );
      return {
        contentLength: res.ContentLength ?? 0,
        contentType: res.ContentType,
      };
    } catch {
      throw new NotFoundException(`Media object not found: ${key}`);
    }
  }

  async getObjectBuffer(bucket: string, key: string): Promise<Buffer> {
    try {
      const res = await this.internalClient.send(
        new GetObjectCommand({ Bucket: bucket, Key: key }),
      );
      if (!res.Body) {
        throw new NotFoundException(`Empty object body: ${key}`);
      }
      return await this.streamToBuffer(res.Body as Readable);
    } catch (error) {
      if (error instanceof NotFoundException) throw error;
      throw new NotFoundException(`Unable to read media object: ${key}`);
    }
  }

  async putObjectBuffer(
    bucket: string,
    key: string,
    buffer: Buffer,
    contentType: string,
    options?: { cacheControl?: string; contentDisposition?: string },
  ): Promise<void> {
    await this.internalClient.send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: key,
        Body: buffer,
        ContentType: contentType,
        CacheControl: options?.cacheControl ?? 'public, max-age=31536000, immutable',
        ContentDisposition: options?.contentDisposition ?? 'inline',
        Metadata: {
          'x-content-type-options': 'nosniff',
        },
      }),
    );
  }

  async deleteObject(bucket: string, key: string): Promise<void> {
    await this.internalClient.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
  }

  buildPublicUrl(bucket: string, key: string): string {
    return `${this.publicEndpoint}/${bucket}/${key}`;
  }

  private async streamToBuffer(stream: Readable): Promise<Buffer> {
    const chunks: Buffer[] = [];
    for await (const chunk of stream) {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    }
    return Buffer.concat(chunks);
  }
}
