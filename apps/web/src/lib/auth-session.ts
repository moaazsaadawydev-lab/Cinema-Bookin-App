import { AuthUserDto, UserRole } from '@cinema/contracts';

export function hasRole(user: AuthUserDto | null, allowed: UserRole[]): boolean {
  if (!user) return false;
  return allowed.includes(user.role);
}
