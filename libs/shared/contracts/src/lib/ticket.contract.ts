export interface TicketDto {
  id: string;
  bookingId: string;
  seatCode: string;
  qrToken: string;
  qrImageUrl: string | null;
  checkedInAt: string | null;
}

export interface TicketVerifyRequest {
  qrToken: string;
}

export interface TicketVerifyResponse {
  valid: boolean;
  reason?: string;
  ticket?: TicketDto;
}
