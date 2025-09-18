// Authentication utilities for EcoQuest backend
// JWT token management, password hashing, and session handling

import jwt from 'jsonwebtoken'
import bcrypt from 'bcryptjs'
import { NextRequest } from 'next/server'
import { prisma } from './database'

// Environment variables
const JWT_SECRET = process.env.JWT_SECRET || 'fallback-secret-for-development'
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'fallback-refresh-secret'
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '15m'
const REFRESH_TOKEN_EXPIRES_IN = process.env.REFRESH_TOKEN_EXPIRES_IN || '7d'

// Types
export interface AuthUser {
  id: string
  email: string
  username: string
  firstName?: string
  lastName?: string
  avatarUrl?: string
  isActive: boolean
  emailVerified: boolean
  gameProfile?: {
    level: number
    xp: number
    totalPoints: number
    currentStreak: number
    energyGoal: number
    co2Goal: number
    title?: string
  }
}

export interface TokenPayload {
  userId: string
  email: string
  username: string
  type: 'access' | 'refresh'
  iat?: number
  exp?: number
}

export interface AuthTokens {
  accessToken: string
  refreshToken: string
  expiresIn: number
}

// Password utilities
export class PasswordUtils {
  
  // Hash password using bcrypt
  static async hash(password: string): Promise<string> {
    const saltRounds = 12
    return await bcrypt.hash(password, saltRounds)
  }
  
  // Verify password against hash
  static async verify(password: string, hash: string): Promise<boolean> {
    return await bcrypt.compare(password, hash)
  }
  
  // Validate password strength
  static validateStrength(password: string): {
    isValid: boolean
    errors: string[]
    score: number
  } {
    const errors: string[] = []
    let score = 0
    
    if (password.length < 8) {
      errors.push('Password must be at least 8 characters long')
    } else {
      score += 1
    }
    
    if (!/[a-z]/.test(password)) {
      errors.push('Password must contain at least one lowercase letter')
    } else {
      score += 1
    }
    
    if (!/[A-Z]/.test(password)) {
      errors.push('Password must contain at least one uppercase letter')
    } else {
      score += 1
    }
    
    if (!/[0-9]/.test(password)) {
      errors.push('Password must contain at least one number')
    } else {
      score += 1
    }
    
    if (!/[^a-zA-Z0-9]/.test(password)) {
      errors.push('Password must contain at least one special character')
    } else {
      score += 1
    }
    
    return {
      isValid: errors.length === 0,
      errors,
      score
    }
  }
}

// JWT token utilities
export class TokenUtils {
  
  // Generate access token
  static generateAccessToken(user: AuthUser): string {
    const payload: TokenPayload = {
      userId: user.id,
      email: user.email,
      username: user.username,
      type: 'access'
    }
    
    return jwt.sign(payload, JWT_SECRET, {
      expiresIn: JWT_EXPIRES_IN,
      issuer: 'ecoquest-rpg',
      audience: 'ecoquest-users'
    })
  }
  
  // Generate refresh token
  static generateRefreshToken(user: AuthUser): string {
    const payload: TokenPayload = {
      userId: user.id,
      email: user.email,
      username: user.username,
      type: 'refresh'
    }
    
    return jwt.sign(payload, JWT_REFRESH_SECRET, {
      expiresIn: REFRESH_TOKEN_EXPIRES_IN,
      issuer: 'ecoquest-rpg',
      audience: 'ecoquest-users'
    })
  }
  
  // Generate both tokens
  static generateTokens(user: AuthUser): AuthTokens {
    const accessToken = this.generateAccessToken(user)
    const refreshToken = this.generateRefreshToken(user)
    
    // Calculate expiry time in seconds
    const decoded = jwt.decode(accessToken) as jwt.JwtPayload
    const expiresIn = decoded.exp! - Math.floor(Date.now() / 1000)
    
    return {
      accessToken,
      refreshToken,
      expiresIn
    }
  }
  
  // Verify access token
  static verifyAccessToken(token: string): TokenPayload | null {
    try {
      const payload = jwt.verify(token, JWT_SECRET, {
        issuer: 'ecoquest-rpg',
        audience: 'ecoquest-users'
      }) as TokenPayload
      
      if (payload.type !== 'access') {
        return null
      }
      
      return payload
    } catch (error) {
      console.error('Access token verification failed:', error)
      return null
    }
  }
  
  // Verify refresh token
  static verifyRefreshToken(token: string): TokenPayload | null {
    try {
      const payload = jwt.verify(token, JWT_REFRESH_SECRET, {
        issuer: 'ecoquest-rpg',
        audience: 'ecoquest-users'
      }) as TokenPayload
      
      if (payload.type !== 'refresh') {
        return null
      }
      
      return payload
    } catch (error) {
      console.error('Refresh token verification failed:', error)
      return null
    }
  }
  
  // Extract token from request headers
  static extractTokenFromRequest(request: NextRequest): string | null {
    const authHeader = request.headers.get('authorization')
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return null
    }
    
    return authHeader.substring(7) // Remove 'Bearer ' prefix
  }
}

// Authentication service
export class AuthService {
  
  // Register new user
  static async register(data: {
    email: string
    username: string
    password: string
    firstName?: string
    lastName?: string
  }): Promise<{ user: AuthUser; tokens: AuthTokens } | { error: string }> {
    try {
      // Validate password strength
      const passwordValidation = PasswordUtils.validateStrength(data.password)
      if (!passwordValidation.isValid) {
        return { error: `Password validation failed: ${passwordValidation.errors.join(', ')}` }
      }
      
      // Check if user already exists
      const existingUser = await prisma.user.findFirst({
        where: {
          OR: [
            { email: data.email },
            { username: data.username }
          ]
        }
      })
      
      if (existingUser) {
        const field = existingUser.email === data.email ? 'email' : 'username'
        return { error: `User with this ${field} already exists` }
      }
      
      // Hash password
      const passwordHash = await PasswordUtils.hash(data.password)
      
      // Create user with game profile
      const user = await prisma.user.create({
        data: {
          email: data.email,
          username: data.username,
          passwordHash,
          firstName: data.firstName,
          lastName: data.lastName,
          gameProfile: {
            create: {
              level: 1,
              xp: 0,
              totalPoints: 0,
              energyGoal: 50.0,
              co2Goal: 25.0,
              costSavingsGoal: 100.0,
              title: 'Eco Beginner'
            }
          },
          userSettings: {
            create: {
              settingsData: {
                notifications: {
                  email: true,
                  push: true,
                  inApp: true,
                  questReminders: true,
                  achievementAlerts: true,
                  energyAlerts: true,
                  weeklyReports: true
                },
                gameplay: {
                  difficulty: 'medium',
                  autoAcceptQuests: false,
                  showHints: true,
                  celebrationAnimations: true,
                  soundEffects: true,
                  backgroundMusic: false
                },
                privacy: {
                  shareData: true,
                  publicProfile: false,
                  leaderboardParticipation: true,
                  analyticsTracking: true
                },
                display: {
                  theme: 'light',
                  colorScheme: 'default',
                  showAnimations: true,
                  compactMode: false,
                  language: 'en',
                  timezone: 'America/New_York'
                }
              }
            }
          }
        },
        include: {
          gameProfile: true
        }
      })
      
      // Create auth user object
      const authUser: AuthUser = {
        id: user.id,
        email: user.email,
        username: user.username,
        firstName: user.firstName || undefined,
        lastName: user.lastName || undefined,
        avatarUrl: user.avatarUrl || undefined,
        isActive: user.isActive,
        emailVerified: user.emailVerified,
        gameProfile: user.gameProfile ? {
          level: user.gameProfile.level,
          xp: user.gameProfile.xp,
          totalPoints: user.gameProfile.totalPoints,
          currentStreak: user.gameProfile.currentStreak,
          energyGoal: user.gameProfile.energyGoal,
          co2Goal: user.gameProfile.co2Goal,
          title: user.gameProfile.title || undefined
        } : undefined
      }
      
      // Generate tokens
      const tokens = TokenUtils.generateTokens(authUser)
      
      return { user: authUser, tokens }
      
    } catch (error) {
      console.error('Registration error:', error)
      return { error: 'Registration failed. Please try again.' }
    }
  }
  
  // Login user
  static async login(data: {
    email: string
    password: string
  }): Promise<{ user: AuthUser; tokens: AuthTokens } | { error: string }> {
    try {
      // Find user by email
      const user = await prisma.user.findUnique({
        where: { email: data.email },
        include: {
          gameProfile: true
        }
      })
      
      if (!user) {
        return { error: 'Invalid email or password' }
      }
      
      if (!user.isActive) {
        return { error: 'Account is deactivated. Please contact support.' }
      }
      
      // Verify password
      const isValidPassword = await PasswordUtils.verify(data.password, user.passwordHash)
      if (!isValidPassword) {
        return { error: 'Invalid email or password' }
      }
      
      // Update last login
      await prisma.user.update({
        where: { id: user.id },
        data: { lastLogin: new Date() }
      })
      
      // Create auth user object
      const authUser: AuthUser = {
        id: user.id,
        email: user.email,
        username: user.username,
        firstName: user.firstName || undefined,
        lastName: user.lastName || undefined,
        avatarUrl: user.avatarUrl || undefined,
        isActive: user.isActive,
        emailVerified: user.emailVerified,
        gameProfile: user.gameProfile ? {
          level: user.gameProfile.level,
          xp: user.gameProfile.xp,
          totalPoints: user.gameProfile.totalPoints,
          currentStreak: user.gameProfile.currentStreak,
          energyGoal: user.gameProfile.energyGoal,
          co2Goal: user.gameProfile.co2Goal,
          title: user.gameProfile.title || undefined
        } : undefined
      }
      
      // Generate tokens
      const tokens = TokenUtils.generateTokens(authUser)
      
      return { user: authUser, tokens }
      
    } catch (error) {
      console.error('Login error:', error)
      return { error: 'Login failed. Please try again.' }
    }
  }
  
  // Refresh access token
  static async refreshToken(refreshToken: string): Promise<{ tokens: AuthTokens } | { error: string }> {
    try {
      // Verify refresh token
      const payload = TokenUtils.verifyRefreshToken(refreshToken)
      if (!payload) {
        return { error: 'Invalid refresh token' }
      }
      
      // Get updated user data
      const user = await prisma.user.findUnique({
        where: { id: payload.userId },
        include: { gameProfile: true }
      })
      
      if (!user || !user.isActive) {
        return { error: 'User not found or inactive' }
      }
      
      // Create auth user object
      const authUser: AuthUser = {
        id: user.id,
        email: user.email,
        username: user.username,
        firstName: user.firstName || undefined,
        lastName: user.lastName || undefined,
        avatarUrl: user.avatarUrl || undefined,
        isActive: user.isActive,
        emailVerified: user.emailVerified,
        gameProfile: user.gameProfile ? {
          level: user.gameProfile.level,
          xp: user.gameProfile.xp,
          totalPoints: user.gameProfile.totalPoints,
          currentStreak: user.gameProfile.currentStreak,
          energyGoal: user.gameProfile.energyGoal,
          co2Goal: user.gameProfile.co2Goal,
          title: user.gameProfile.title || undefined
        } : undefined
      }
      
      // Generate new tokens
      const tokens = TokenUtils.generateTokens(authUser)
      
      return { tokens }
      
    } catch (error) {
      console.error('Token refresh error:', error)
      return { error: 'Token refresh failed' }
    }
  }
  
  // Get user by ID
  static async getUserById(userId: string): Promise<AuthUser | null> {
    try {
      const user = await prisma.user.findUnique({
        where: { id: userId },
        include: { gameProfile: true }
      })
      
      if (!user) {
        return null
      }
      
      return {
        id: user.id,
        email: user.email,
        username: user.username,
        firstName: user.firstName || undefined,
        lastName: user.lastName || undefined,
        avatarUrl: user.avatarUrl || undefined,
        isActive: user.isActive,
        emailVerified: user.emailVerified,
        gameProfile: user.gameProfile ? {
          level: user.gameProfile.level,
          xp: user.gameProfile.xp,
          totalPoints: user.gameProfile.totalPoints,
          currentStreak: user.gameProfile.currentStreak,
          energyGoal: user.gameProfile.energyGoal,
          co2Goal: user.gameProfile.co2Goal,
          title: user.gameProfile.title || undefined
        } : undefined
      }
      
    } catch (error) {
      console.error('Get user error:', error)
      return null
    }
  }
  
  // Authenticate request
  static async authenticateRequest(request: NextRequest): Promise<AuthUser | null> {
    const token = TokenUtils.extractTokenFromRequest(request)
    if (!token) {
      return null
    }
    
    const payload = TokenUtils.verifyAccessToken(token)
    if (!payload) {
      return null
    }
    
    return await this.getUserById(payload.userId)
  }
}

// Middleware for API route authentication
export function withAuth<T = any>(
  handler: (request: NextRequest, user: AuthUser, ...args: any[]) => Promise<Response>
) {
  return async (request: NextRequest, ...args: any[]): Promise<Response> => {
    const user = await AuthService.authenticateRequest(request)
    
    if (!user) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { 
          status: 401,
          headers: { 'Content-Type': 'application/json' }
        }
      )
    }
    
    return handler(request, user, ...args)
  }
}

export default AuthService