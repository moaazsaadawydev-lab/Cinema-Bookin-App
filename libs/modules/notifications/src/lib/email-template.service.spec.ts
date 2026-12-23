import { NotificationType } from '@cinema/contracts';
import { EmailTemplateService } from './email-template.service';

describe('EmailTemplateService (HBS)', () => {
  const service = new EmailTemplateService();

  it('renders verification code inside email-verification.hbs and escapes HTML', () => {
    const rendered = service.render(NotificationType.EMAIL_VERIFICATION, {
      fullName: '<script>alert(1)</script>Moaz',
      code: '482910',
      expiresInMinutes: 15,
    });

    expect(rendered.subject).toBe('Verify your Cinema email');
    expect(rendered.html).toContain('482910');
    expect(rendered.html).not.toContain('<script>');
    expect(rendered.html).toContain('&lt;script&gt;');
  });

  it('renders booking-confirmed.hbs with bookingId and seats', () => {
    const rendered = service.render(NotificationType.BOOKING_CONFIRMED, {
      fullName: 'Moaz',
      movieTitle: 'Dune',
      bookingId: 'bk-101',
      seats: 'A1, A2',
    });

    expect(rendered.html).toContain('Dune');
    expect(rendered.html).toContain('bk-101');
    expect(rendered.html).toContain('A1, A2');
  });
});
