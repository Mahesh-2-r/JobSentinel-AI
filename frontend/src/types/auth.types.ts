export type UserRole = 'student' | 'admin';

export interface AuthSession {
  isAuthenticated: boolean;
  role: UserRole | null;
  userId: string | null;
  email: string | null;
  fullName: string | null;
  mode: 'mock-demo' | 'signed-out';
}

export interface LoginCredentials {
  email: string;
  password: string;
  rememberMe?: boolean;
}

export interface RegisterPayload {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
}
