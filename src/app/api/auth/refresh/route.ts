// API route for refreshing access tokens
// POST /api/auth/refresh

import { NextRequest, NextResponse } from 'next/server'
import { AuthService } from '@/lib/auth'

export async function POST(request: NextRequest) {
  try {
    // Get refresh token from HTTP-only cookie
    const refreshToken = request.cookies.get('refreshToken')?.value
    
    if (!refreshToken) {
      return NextResponse.json(
        { error: 'Refresh token not found' },
        { status: 401 }
      )
    }
    
    // Attempt to refresh tokens
    const result = await AuthService.refreshToken(refreshToken)
    
    if ('error' in result) {
      // Clear invalid refresh token cookie
      const response = NextResponse.json(
        { error: result.error },
        { status: 401 }
      )
      response.cookies.set('refreshToken', '', {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: 0 // Delete cookie
      })
      return response
    }
    
    // Create response with new access token
    const response = NextResponse.json({
      success: true,
      accessToken: result.tokens.accessToken,
      expiresIn: result.tokens.expiresIn
    })
    
    // Update refresh token cookie
    response.cookies.set('refreshToken', result.tokens.refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 // 7 days in seconds
    })
    
    return response
    
  } catch (error) {
    console.error('Token refresh endpoint error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}