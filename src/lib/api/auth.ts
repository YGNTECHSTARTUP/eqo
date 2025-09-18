import { apiClient, ApiResponse } from './client';

// Auth-related types
export interface User {
  id: string;
  email: string;
  username: string;
  firstName?: string;
  lastName?: string;
  avatar?: string;
  createdAt: string;
  updatedAt: string;
  emailVerified: boolean;
  preferences?: UserPreferences;
}

export interface UserPreferences {
  theme: 'light' | 'dark' | 'system';
  language: string;
  notifications: {
    email: boolean;
    push: boolean;
    achievements: boolean;
    quests: boolean;
    energyAlerts: boolean;
  };
  privacy: {
    profileVisibility: 'public' | 'friends' | 'private';
    shareEnergyData: boolean;
    shareAchievements: boolean;
  };
}

export interface LoginCredentials {
  email: string;
  password: string;
  rememberMe?: boolean;
}

export interface RegisterData {
  email: string;
  username: string;
  password: string;
  firstName?: string;
  lastName?: string;
  acceptTerms: boolean;
  subscribeNewsletter?: boolean;
}

export interface LoginResponse {
  user: User;
  token: string;
  refreshToken?: string;
  expiresIn: number;
}

export interface RegisterResponse {
  user: User;
  token: string;
  refreshToken?: string;
  expiresIn: number;
  requiresVerification: boolean;
}

export interface TokenRefreshResponse {
  token: string;
  refreshToken?: string;
  expiresIn: number;
}

export interface PasswordResetRequest {
  email: string;
}

export interface PasswordReset {
  token: string;
  password: string;
  confirmPassword: string;
}

export interface PasswordChange {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

class AuthService {
  private static instance: AuthService;
  private currentUser: User | null = null;

  private constructor() {
    // Initialize user from localStorage if available
    this.initializeUser();
  }

  static getInstance(): AuthService {
    if (!AuthService.instance) {
      AuthService.instance = new AuthService();
    }
    return AuthService.instance;
  }

  private initializeUser(): void {
    if (typeof window !== 'undefined') {
      const userData = localStorage.getItem('user_data');
      if (userData) {
        try {
          this.currentUser = JSON.parse(userData);
        } catch (error) {
          console.error('Error parsing stored user data:', error);
          localStorage.removeItem('user_data');
        }
      }
    }
  }

  private storeUserData(user: User, token: string): void {
    if (typeof window !== 'undefined') {
      localStorage.setItem('user_data', JSON.stringify(user));
      localStorage.setItem('auth_token', token);
      apiClient.setAuthToken(token);
    }
    this.currentUser = user;
  }

  private clearUserData(): void {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('user_data');
      localStorage.removeItem('auth_token');
      apiClient.clearAuthToken();
    }
    this.currentUser = null;
  }

  // Authentication Methods
  async login(credentials: LoginCredentials): Promise<ApiResponse<LoginResponse>> {
    try {
      const response = await apiClient.post<LoginResponse>('/auth/login', credentials);
      
      if (response.success && response.data) {
        const { user, token } = response.data;
        this.storeUserData(user, token);
      }
      
      return response;
    } catch (error) {
      console.error('Login error:', error);
      throw error;
    }
  }

  async register(data: RegisterData): Promise<ApiResponse<RegisterResponse>> {
    try {
      const response = await apiClient.post<RegisterResponse>('/auth/register', data);
      
      if (response.success && response.data && !response.data.requiresVerification) {
        const { user, token } = response.data;
        this.storeUserData(user, token);
      }
      
      return response;
    } catch (error) {
      console.error('Registration error:', error);
      throw error;
    }
  }

  async logout(): Promise<ApiResponse<void>> {
    try {
      const response = await apiClient.post<void>('/auth/logout');
      this.clearUserData();
      return response;
    } catch (error) {
      // Clear local data even if logout request fails
      this.clearUserData();
      console.error('Logout error:', error);
      throw error;
    }
  }

  async refreshToken(): Promise<ApiResponse<TokenRefreshResponse>> {
    try {
      const response = await apiClient.post<TokenRefreshResponse>('/auth/refresh');
      
      if (response.success && response.data) {
        const { token } = response.data;
        if (typeof window !== 'undefined') {
          localStorage.setItem('auth_token', token);
          apiClient.setAuthToken(token);
        }
      }
      
      return response;
    } catch (error) {
      console.error('Token refresh error:', error);
      this.clearUserData();
      throw error;
    }
  }

  async getCurrentUser(): Promise<ApiResponse<User>> {
    try {
      const response = await apiClient.get<User>('/auth/me');
      
      if (response.success && response.data) {
        this.currentUser = response.data;
        if (typeof window !== 'undefined') {
          localStorage.setItem('user_data', JSON.stringify(response.data));
        }
      }
      
      return response;
    } catch (error) {
      console.error('Get current user error:', error);
      throw error;
    }
  }

  // Password Management
  async requestPasswordReset(data: PasswordResetRequest): Promise<ApiResponse<void>> {
    try {
      return await apiClient.post<void>('/auth/password/reset-request', data);
    } catch (error) {
      console.error('Password reset request error:', error);
      throw error;
    }
  }

  async resetPassword(data: PasswordReset): Promise<ApiResponse<void>> {
    try {
      return await apiClient.post<void>('/auth/password/reset', data);
    } catch (error) {
      console.error('Password reset error:', error);
      throw error;
    }
  }

  async changePassword(data: PasswordChange): Promise<ApiResponse<void>> {
    try {
      return await apiClient.post<void>('/auth/password/change', data);
    } catch (error) {
      console.error('Password change error:', error);
      throw error;
    }
  }

  // Email Verification
  async sendVerificationEmail(): Promise<ApiResponse<void>> {
    try {
      return await apiClient.post<void>('/auth/email/send-verification');
    } catch (error) {
      console.error('Send verification email error:', error);
      throw error;
    }
  }

  async verifyEmail(token: string): Promise<ApiResponse<void>> {
    try {
      const response = await apiClient.post<void>('/auth/email/verify', { token });
      
      // Refresh current user data after email verification
      if (response.success) {
        await this.getCurrentUser();
      }
      
      return response;
    } catch (error) {
      console.error('Email verification error:', error);
      throw error;
    }
  }

  // User Profile Management
  async updateProfile(data: Partial<User>): Promise<ApiResponse<User>> {
    try {
      const response = await apiClient.patch<User>('/auth/profile', data);
      
      if (response.success && response.data) {
        this.currentUser = response.data;
        if (typeof window !== 'undefined') {
          localStorage.setItem('user_data', JSON.stringify(response.data));
        }
      }
      
      return response;
    } catch (error) {
      console.error('Update profile error:', error);
      throw error;
    }
  }

  async updatePreferences(preferences: Partial<UserPreferences>): Promise<ApiResponse<User>> {
    try {
      const response = await apiClient.patch<User>('/auth/preferences', { preferences });
      
      if (response.success && response.data) {
        this.currentUser = response.data;
        if (typeof window !== 'undefined') {
          localStorage.setItem('user_data', JSON.stringify(response.data));
        }
      }
      
      return response;
    } catch (error) {
      console.error('Update preferences error:', error);
      throw error;
    }
  }

  async deleteAccount(password: string): Promise<ApiResponse<void>> {
    try {
      const response = await apiClient.delete<void>('/auth/account', {
        data: { password }
      });
      
      if (response.success) {
        this.clearUserData();
      }
      
      return response;
    } catch (error) {
      console.error('Delete account error:', error);
      throw error;
    }
  }

  // Utility Methods
  getCurrentUserData(): User | null {
    return this.currentUser;
  }

  isAuthenticated(): boolean {
    if (typeof window === 'undefined') return false;
    
    const token = localStorage.getItem('auth_token');
    return !!token && !!this.currentUser;
  }

  isEmailVerified(): boolean {
    return this.currentUser?.emailVerified || false;
  }

  getUserId(): string | null {
    return this.currentUser?.id || null;
  }

  getToken(): string | null {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('auth_token');
    }
    return null;
  }
}

// Export singleton instance
export const authService = AuthService.getInstance();
export default authService;