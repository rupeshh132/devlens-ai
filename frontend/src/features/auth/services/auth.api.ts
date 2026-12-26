import { api } from '../../../lib/api';
import type { User, LoginCredentials, RegisterCredentials } from '../types';

export interface AuthResponse {
  accessToken: string;
  user?: User; // Depending on what backend returns
}

export const authApi = {
  login: async (credentials: LoginCredentials): Promise<{ user: User; accessToken: string }> => {
    const { turnstileToken, ...body } = credentials;
    const { data } = await api.post('/auth/login', body, {
      headers: turnstileToken ? { 'X-Turnstile-Token': turnstileToken } : undefined,
    });
    // Assuming backend ApiResponse wraps the data
    const payload = data.data || data;
    return payload;
  },

  register: async (credentials: RegisterCredentials): Promise<{ user: User; accessToken: string }> => {
    const { data } = await api.post(
      '/auth/register',
      {
        fullName: credentials.fullName,
        email: credentials.email,
        password: credentials.password,
        otp: credentials.otp
      },
      {
        headers: credentials.turnstileToken
          ? { 'X-Turnstile-Token': credentials.turnstileToken }
          : undefined,
      }
    );
    const payload = data.data || data;
    return payload;
  },

  logout: async (): Promise<void> => {
    await api.post('/auth/logout');
  },

  getCurrentUser: async (): Promise<User> => {
    const { data } = await api.get('/users/me');
    return data.data || data;
  }
};
