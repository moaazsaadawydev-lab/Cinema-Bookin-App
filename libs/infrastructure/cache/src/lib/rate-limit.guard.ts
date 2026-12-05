import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';

@Injectable()
export class RateLimitGuard implements CanActivate {
  canActivate(_context: ExecutionContext): boolean {
    void _context;
    // Part 2 connects Redis sliding-window rate limiting here.
    return true;
  }
}
