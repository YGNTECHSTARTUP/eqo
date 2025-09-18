'use client';

import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { authService, User } from '@/lib/api/auth';
import { toast } from 'sonner';

// Auth Context Types
export interface AuthContextType {
  user: User | null;
  loading: boolean;
  isAuthenticated: boolean;
  isEmailVerified: boolean;
  login: (email: string, password: string, rememberMe?: boolean) => Promise<boolean>;
  register: (data: RegisterData) => Promise<boolean>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  updateUser: (userData: Partial<User>) => void;
}

interface RegisterData {
  email: string;
  username: string;
  password: string;
  firstName?: string;
  lastName?: string;
  acceptTerms: boolean;
  subscribeNewsletter?: boolean;
}

interface AuthProviderProps {
  children: ReactNode;
}

// Create the context
const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Custom hook to use auth context
export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

// Auth Provider Component
export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  // Initialize authentication state
  useEffect(() => {
    initializeAuth();
  }, []);

  // Initialize auth state from stored data and validate token
  const initializeAuth = async () => {
    try {
      setLoading(true);

      // Check if user is already authenticated
      if (authService.isAuthenticated()) {
        const userData = authService.getCurrentUserData();
        if (userData) {
          setUser(userData);
        }

        // Validate token by fetching current user from API
        try {
          const response = await authService.getCurrentUser();
          if (response.success && response.data) {
            setUser(response.data);
          } else {
            // Token is invalid, clear auth data
            await handleAuthError();
          }
        } catch (error) {
          // Token is invalid or expired, clear auth data
          await handleAuthError();
        }
      }
    } catch (error) {
      console.error('Failed to initialize auth:', error);
      await handleAuthError();
    } finally {
      setLoading(false);
    }
  };

  // Handle authentication errors by clearing state
  const handleAuthError = async () => {
    setUser(null);
    authService.clearUserData();
  };

  // Login function
  const login = async (email: string, password: string, rememberMe = false): Promise<boolean> => {
    try {
      setLoading(true);
      
      const response = await authService.login({ email, password, rememberMe });
      
      if (response.success && response.data) {
        setUser(response.data.user);
        toast.success('Welcome back!');
        return true;
      } else {
        toast.error(response.error || 'Login failed');
        return false;
      }
    } catch (error: any) {
      console.error('Login error:', error);
      toast.error(error.message || 'Login failed');
      return false;
    } finally {
      setLoading(false);
    }
  };

  // Register function
  const register = async (data: RegisterData): Promise<boolean> => {
    try {
      setLoading(true);
      
      const response = await authService.register(data);
      
      if (response.success && response.data) {
        if (response.data.requiresVerification) {
          toast.success('Registration successful! Please check your email to verify your account.');
          router.push('/auth/verify-email');
        } else {
          setUser(response.data.user);
          toast.success('Welcome to EcoQuest!');
          router.push('/dashboard');
        }
        return true;
      } else {
        toast.error(response.error || 'Registration failed');
        return false;
      }
    } catch (error: any) {
      console.error('Registration error:', error);
      toast.error(error.message || 'Registration failed');
      return false;
    } finally {
      setLoading(false);
    }
  };

  // Logout function
  const logout = async () => {
    try {
      setLoading(true);
      
      await authService.logout();
      setUser(null);
      
      toast.success('Logged out successfully');
      router.push('/auth/login');
    } catch (error) {
      console.error('Logout error:', error);
      // Still clear local state even if API call fails
      setUser(null);
      authService.clearUserData();
      router.push('/auth/login');
    } finally {
      setLoading(false);
    }
  };

  // Refresh user data
  const refreshUser = async () => {
    try {
      if (!authService.isAuthenticated()) {
        return;
      }

      const response = await authService.getCurrentUser();
      if (response.success && response.data) {
        setUser(response.data);
      }
    } catch (error) {
      console.error('Failed to refresh user data:', error);
      await handleAuthError();
    }
  };

  // Update user data in context
  const updateUser = (userData: Partial<User>) => {
    if (user) {
      const updatedUser = { ...user, ...userData };
      setUser(updatedUser);
    }
  };

  // Derived state
  const isAuthenticated = !!user && authService.isAuthenticated();
  const isEmailVerified = user?.emailVerified || false;

  const value: AuthContextType = {
    user,
    loading,
    isAuthenticated,
    isEmailVerified,
    login,
    register,
    logout,
    refreshUser,
    updateUser,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

// Protected Route HOC
interface ProtectedRouteProps {
  children: ReactNode;
  requireEmailVerification?: boolean;
  fallback?: ReactNode;
  redirectTo?: string;
}

export function ProtectedRoute({ 
  children, 
  requireEmailVerification = false,
  fallback = null,
  redirectTo = '/auth/login'
}: ProtectedRouteProps) {
  const { isAuthenticated, isEmailVerified, loading, user } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading) {
      if (!isAuthenticated) {
        router.push(redirectTo);
        return;
      }

      if (requireEmailVerification && !isEmailVerified) {
        router.push('/auth/verify-email');
        return;
      }
    }
  }, [isAuthenticated, isEmailVerified, loading, router, redirectTo, requireEmailVerification]);

  // Show loading state
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary"></div>
      </div>
    );
  }

  // Show fallback if not authenticated
  if (!isAuthenticated) {
    return fallback;
  }

  // Show fallback if email verification required but not verified
  if (requireEmailVerification && !isEmailVerified) {
    return fallback;
  }

  return <>{children}</>;
}

// Public Route HOC (redirects authenticated users)
interface PublicRouteProps {
  children: ReactNode;
  redirectTo?: string;
}

export function PublicRoute({ children, redirectTo = '/dashboard' }: PublicRouteProps) {
  const { isAuthenticated, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && isAuthenticated) {
      router.push(redirectTo);
    }
  }, [isAuthenticated, loading, router, redirectTo]);

  // Show loading state
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary"></div>
      </div>
    );
  }

  // Show content if not authenticated
  if (!isAuthenticated) {
    return <>{children}</>;
  }

  // Return null while redirecting
  return null;
}

// Role-based access HOC
interface RoleGuardProps {
  children: ReactNode;
  allowedRoles?: string[];
  requiredPermissions?: string[];
  fallback?: ReactNode;
}

export function RoleGuard({ 
  children, 
  allowedRoles = [],
  requiredPermissions = [],
  fallback = <div>Access Denied</div>
}: RoleGuardProps) {
  const { user, isAuthenticated, loading } = useAuth();

  // Show loading state
  if (loading) {
    return (
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
    );
  }

  // Not authenticated
  if (!isAuthenticated || !user) {
    return fallback;
  }

  // Check roles if specified
  if (allowedRoles.length > 0) {
    const userRoles = (user as any).roles || [];
    const hasRequiredRole = allowedRoles.some(role => userRoles.includes(role));
    
    if (!hasRequiredRole) {
      return fallback;
    }
  }

  // Check permissions if specified
  if (requiredPermissions.length > 0) {
    const userPermissions = (user as any).permissions || [];
    const hasRequiredPermissions = requiredPermissions.every(permission => 
      userPermissions.includes(permission)
    );
    
    if (!hasRequiredPermissions) {
      return fallback;
    }
  }

  return <>{children}</>;
}

export default AuthContext;