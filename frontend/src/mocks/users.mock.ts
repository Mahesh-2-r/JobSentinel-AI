import type { UserProfile } from '@/types/user.types';

export interface MockAccountRecord {
  profile: UserProfile;
  password: string;
}

export const DEMO_STUDENT_CREDENTIALS = {
  email: 'student@jobsentinel.demo',
  password: 'Student@123',
};

export const DEMO_ADMIN_CREDENTIALS = {
  email: 'admin@jobsentinel.demo',
  password: 'Admin@123',
};

export const INITIAL_MOCK_USERS: MockAccountRecord[] = [
  {
    profile: {
      id: 'usr-student-01',
      fullName: 'Aarav Mehta',
      email: DEMO_STUDENT_CREDENTIALS.email,
      role: 'student',
      status: 'active',
      institution: 'National Institute of Technology',
      joinedAt: '2026-10-14T09:00:00.000Z',
      scansCount: 4,
    },
    password: DEMO_STUDENT_CREDENTIALS.password,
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
