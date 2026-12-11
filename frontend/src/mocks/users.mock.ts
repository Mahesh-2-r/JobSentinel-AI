import type { UserProfile } from '@/types/user.types';

export interface MockAccountRecord {
  profile: UserProfile;
  password: string;
}

export const DEMO_JOB_SEEKER_CREDENTIALS = {
  email: (import.meta.env.VITE_DEMO_USER_EMAIL || 'jobseeker@jobsentinel.demo').trim(),
  password: import.meta.env.VITE_DEMO_USER_PASSWORD || 'User@123',
};

export const DEMO_ADMIN_CREDENTIALS = {
  email: (import.meta.env.VITE_DEMO_ADMIN_EMAIL || 'admin@jobsentinel.demo').trim(),
  password: import.meta.env.VITE_DEMO_ADMIN_PASSWORD || 'Admin@123',
};

export const INITIAL_MOCK_USERS: MockAccountRecord[] = [
  {
    profile: {
      id: 'usr-job-seeker-01',
      fullName: 'Aarav Mehta',
      email: DEMO_JOB_SEEKER_CREDENTIALS.email,
      role: 'job_seeker',
      status: 'active',
      institution: 'Job Seeker Demo Workspace',
      joinedAt: '2026-10-14T09:00:00.000Z',
      scansCount: 4,
    },
    password: DEMO_JOB_SEEKER_CREDENTIALS.password,
  },
  {
    profile: {
      id: 'usr-admin-01',
      fullName: 'Security Operations Lead',
      email: DEMO_ADMIN_CREDENTIALS.email,
      role: 'admin',
      status: 'active',
      institution: 'JobSentinel AI Moderation',
      joinedAt: '2026-09-01T08:00:00.000Z',
      scansCount: 0,
    },
    password: DEMO_ADMIN_CREDENTIALS.password,
  },
];
