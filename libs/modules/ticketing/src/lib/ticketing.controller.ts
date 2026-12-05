import { Body, Controller, Get, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { TicketVerifyRequest } from '@cinema/contracts';
import { TicketingService } from './ticketing.service';

@ApiTags('tickets')
@Controller('tickets')
export class TicketingController {
  constructor(private readonly ticketingService: TicketingService) {}

  @Get('my')
  listMyTickets() {
    return this.ticketingService.listMyTickets();
  }

  @Post('verify')
  verify(@Body() body: TicketVerifyRequest) {
    return this.ticketingService.verifyQrToken(body.qrToken);
  }
}
