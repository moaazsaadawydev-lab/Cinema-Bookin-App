import {
  BadRequestException,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as net from 'net';

@Injectable()
export class ClamAvService {
  private readonly logger = new Logger(ClamAvService.name);
  private readonly enabled: boolean;
  private readonly host: string;
  private readonly port: number;

  constructor(private readonly config: ConfigService) {
    this.enabled = this.config.get<boolean>('CLAMAV_ENABLED') ?? true;
    this.host = this.config.get<string>('CLAMAV_HOST') ?? 'clamav';
    this.port = Number(this.config.get<number>('CLAMAV_PORT') ?? 3310);
  }

  async scanBuffer(buffer: Buffer): Promise<void> {
    if (!this.enabled) {
      return;
    }

    const result = await this.sendInStream(buffer);
    if (result.includes('FOUND')) {
      this.logger.warn(`ClamAV blocked infected upload: ${result}`);
      throw new BadRequestException('Uploaded file failed antivirus scan');
    }

    if (!result.endsWith('OK')) {
      this.logger.error(`Unexpected ClamAV response: ${result}`);
      throw new ServiceUnavailableException('Antivirus scan did not complete cleanly');
    }
  }

  private sendInStream(buffer: Buffer): Promise<string> {
    return new Promise((resolve, reject) => {
      const socket = new net.Socket();
      const chunks: Buffer[] = [];
      let settled = false;

      const fail = (err: Error) => {
        if (settled) return;
        settled = true;
        socket.destroy();
        reject(
          new ServiceUnavailableException(
            `Antivirus scanner unavailable (${err.message}); please retry shortly`,
          ),
        );
      };

      socket.setTimeout(30_000);
      socket.on('timeout', () => fail(new Error('ClamAV connection timeout')));
      socket.on('error', (err) => fail(err));
      socket.on('data', (data) => chunks.push(data));
      socket.on('end', () => {
        if (settled) return;
        settled = true;
        const raw = Buffer.concat(chunks).toString('utf8').replace(/\0/g, '').trim();
        resolve(raw);
      });

      socket.connect(this.port, this.host, () => {
        socket.write('zINSTREAM\0');

        const chunkSize = 64 * 1024;
        for (let offset = 0; offset < buffer.length; offset += chunkSize) {
          const slice = buffer.subarray(offset, offset + chunkSize);
          const lengthHeader = Buffer.alloc(4);
          lengthHeader.writeUInt32BE(slice.length, 0);
          socket.write(lengthHeader);
          socket.write(slice);
        }

        const endSignal = Buffer.alloc(4, 0);
        socket.end(endSignal);
      });
    });
  }
}
