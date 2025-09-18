// API route for user login
// POST /api/auth/login

import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { AuthService } from '@/lib/auth'

// Request validation schema
const loginSchema = z.object({
  email: z.string().email('Invalid email format'),
  password: z.string().min(1, 'Password is required')
})

export async function POST(request: NextRequest) {
  try {
      const body = await request.json() as { email: string; password: string };
    
    // Validate request data
    const validation = loginSchema.safeParse(body)
    if (!validation.success) {
      return NextResponse.json(
        { 
          error: 'Invalid request data',
          details: validation.error.errors.map(err => ({
            field: err.path.join('.'),
            message: err.message
          }))
        },
        { status: 400 }
      )
    }
    
    const { email, password } = validation.data
    
    // Attempt to login user
    const result = await AuthService.login({ email, password })
    
    if ('error' in result) {
      return NextResponse.json(
        { error: result.error },
        { status: 401 }
      )
    }
    
    // Create response with proper structure expected by client
    const responseData = {
      success: true,
      data: {
        user: result.user,
        tokens: {
          accessToken: result.tokens.accessToken,
          refreshToken: result.tokens.refreshToken,
          expiresIn: result.tokens.expiresIn
        }
      }
    }
    
    const response = NextResponse.json(responseData)
    
    // Set secure HTTP-only cookie for refresh token
    response.cookies.set('refreshToken', result.tokens.refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 // 7 days in seconds
    })
    
    return response
    
  } catch (error: any) {
    console.error('Login endpoint error:', error)
    if (error instanceof SyntaxError && error.message.includes('Unexpected end of JSON input')) {
        return NextResponse.json(
            { error: 'Invalid JSON in request body' },
            { status: 400 }
        );
    }
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}