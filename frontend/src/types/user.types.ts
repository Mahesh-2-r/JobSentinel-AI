import type { UserRole } from './auth.types';

export type AccountStatus = 'active' | 'suspended' | 'pending';

export interface UserProfile {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  status: AccountStatus;
  avatarUrl?: string | null;
  institution?: string;
  joinedAt: string;
  scansCount: number;
}
