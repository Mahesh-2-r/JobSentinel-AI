import type { UserRole } from './auth.types';

export type AccountStatus = 'active' | 'suspended' | 'pending';

export interface UserProfile {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  status: AccountStatus;
  institution?: string;
  joinedAt: string;
  scansCount: number;
}
