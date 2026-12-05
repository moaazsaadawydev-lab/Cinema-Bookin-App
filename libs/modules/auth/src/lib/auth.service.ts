import { Injectable } from '@nestjs/common';
import { UserRole } from '@cinema/contracts';

@Injectable()
export class AuthService {
  getRoles(): UserRole[] {
    return [UserRole.CUSTOMER, UserRole.STAFF, UserRole.ADMIN];
  }
}
