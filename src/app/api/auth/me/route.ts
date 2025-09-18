// API route for getting current authenticated user
// GET /api/auth/me

import { NextRequest, NextResponse } from 'next/server'
import { withAuth } from '@/lib/auth'

export const GET = withAuth(async (request: NextRequest, user) => {
  try {
    return NextResponse.json({
      success: true,
      data: {
        user
      }
    })
    
  } catch (error) {
    console.error('Get user endpoint error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
})