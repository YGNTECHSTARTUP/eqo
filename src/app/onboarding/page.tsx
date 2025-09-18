'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import OnboardingQuest from '@/components/game/OnboardingQuest'
import { useAuth } from '@/hooks/useApiData'

export default function OnboardingPage() {
  const router = useRouter()
  const { user, loading } = useAuth()
  const [userClass, setUserClass] = useState('eco_warrior')

  useEffect(() => {
    // Redirect to login if not authenticated
    if (!loading && !user) {
      router.push('/login')
      return
    }

    // Get user's selected class from user data if available
    if (user && user.characterClass) {
      setUserClass(user.characterClass)
    }
  }, [user, loading, router])

  const handleQuestComplete = () => {
    // Mark user as having completed onboarding
    // This could update user preferences or store completion status
    
    // Celebrate completion with a brief animation
    setTimeout(() => {
      router.push('/dashboard')
    }, 500)
  }

  // Show loading state while checking authentication
  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-purple-900 to-blue-900 flex items-center justify-center">
        <motion.div
          className="text-center text-white"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5 }}
        >
          <motion.div
            className="w-16 h-16 border-4 border-purple-500/30 border-t-purple-500 rounded-full mx-auto mb-4"
            animate={{ rotate: 360 }}
            transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
          />
          <h2 className="text-xl font-semibold">Preparing Your Quest...</h2>
          <p className="text-purple-300 mt-2">Loading your adventure</p>
        </motion.div>
      </div>
    )
  }

  // Don't render quest if user is not authenticated
  if (!user) {
    return null
  }

  return (
    <OnboardingQuest 
      onComplete={handleQuestComplete}
      userClass={userClass}
    />
  )
}