import type { UserRole } from './auth.types';

export type AccountStatus = 'active' | 'suspended' | 'pending';
export type RoleTier = 'super_admin' | 'admin' | 'moderator' | 'user';

export interface UserProfile {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  roleTier?: RoleTier;
  status: AccountStatus;
  avatarUrl?: string | null;
  institution?: string;
  joinedAt: string;
  scansCount: number;
}
