import { Injectable } from '@nestjs/common';
import { TicketDto, TicketVerifyResponse } from '@cinema/contracts';

@Injectable()
export class TicketingService {
  listMyTickets(): TicketDto[] {
    return [];
  }

  verifyQrToken(qrToken: string): TicketVerifyResponse {
    return {
      valid: false,
      reason: `Ticket lookup not yet connected (${qrToken})`,
    };
  }
}
