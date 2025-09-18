'use client'

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { X, ArrowRight, ArrowLeft, Target, Lightbulb } from 'lucide-react'

interface TutorialStep {
  id: string
  title: string
  description: string
  targetSelector: string
  position: 'top' | 'bottom' | 'left' | 'right' | 'center'
  action?: string
  highlight?: boolean
}

interface TutorialTooltipProps {
  steps: TutorialStep[]
  isActive: boolean
  onComplete: () => void
  onSkip: () => void
}

// Floating tutorial indicator
const TutorialIndicator = ({ step, position }: { step: TutorialStep, position: { x: number, y: number } }) => {
  const getPositionClasses = () => {
    switch (step.position) {
      case 'top':
        return 'bottom-full left-1/2 transform -translate-x-1/2 mb-4'
      case 'bottom':
        return 'top-full left-1/2 transform -translate-x-1/2 mt-4'
      case 'left':
        return 'right-full top-1/2 transform -translate-y-1/2 mr-4'
      case 'right':
        return 'left-full top-1/2 transform -translate-y-1/2 ml-4'
      case 'center':
      default:
        return 'top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2'
    }
  }

  return (
    <motion.div
      className={`absolute z-50 ${getPositionClasses()}`}
      style={{ 
        left: step.position === 'center' ? '50%' : undefined,
        top: step.position === 'center' ? '50%' : undefined
      }}
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.8 }}
      transition={{ duration: 0.3 }}
    >
      <Card className="bg-purple-900/95 backdrop-blur-xl border-purple-500/50 shadow-2xl max-w-80">
        <CardContent className="p-4">
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 bg-gradient-to-br from-purple-500 to-blue-500 rounded-full flex items-center justify-center flex-shrink-0">
              <Target className="h-4 w-4 text-white" />
            </div>
            <div className="flex-1">
              <h4 className="font-semibold text-white mb-1">{step.title}</h4>
              <p className="text-purple-200 text-sm leading-relaxed">{step.description}</p>
            </div>
          </div>
        </CardContent>
      </Card>
      
      {/* Arrow pointer based on position */}
      {step.position !== 'center' && (
        <div className={`absolute ${
          step.position === 'top' ? 'top-full left-1/2 transform -translate-x-1/2' :
          step.position === 'bottom' ? 'bottom-full left-1/2 transform -translate-x-1/2 rotate-180' :
          step.position === 'left' ? 'left-full top-1/2 transform -translate-y-1/2 rotate-90' :
          'right-full top-1/2 transform -translate-y-1/2 -rotate-90'
        } text-purple-900/95`}>
          <svg width="12" height="8" viewBox="0 0 12 8" className="fill-current">
            <path d="M6 0L12 8H0z" />
          </svg>
        </div>
      )}
    </motion.div>
  )
}

// Spotlight overlay for highlighting elements
const SpotlightOverlay = ({ targetSelector }: { targetSelector: string }) => {
  const [targetRect, setTargetRect] = useState<DOMRect | null>(null)

  useEffect(() => {
    const updateTargetRect = () => {
      const element = document.querySelector(targetSelector) as HTMLElement
      if (element) {
        setTargetRect(element.getBoundingClientRect())
      }
    }

    updateTargetRect()
    window.addEventListener('resize', updateTargetRect)
    window.addEventListener('scroll', updateTargetRect)

    return () => {
      window.removeEventListener('resize', updateTargetRect)
      window.removeEventListener('scroll', updateTargetRect)
    }
  }, [targetSelector])

  if (!targetRect) return null

  return (
    <motion.div
      className="fixed inset-0 z-40 pointer-events-none"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      {/* Dark overlay with cutout */}
      <svg className="w-full h-full">
        <defs>
          <mask id="spotlight">
            <rect width="100%" height="100%" fill="white" />
            <ellipse
              cx={targetRect.left + targetRect.width / 2}
              cy={targetRect.top + targetRect.height / 2}
              rx={targetRect.width / 2 + 20}
              ry={targetRect.height / 2 + 20}
              fill="black"
            />
          </mask>
        </defs>
        <rect
          width="100%"
          height="100%"
          fill="rgba(0, 0, 0, 0.7)"
          mask="url(#spotlight)"
        />
      </svg>

      {/* Animated highlight ring */}
      <motion.div
        className="absolute border-4 border-purple-400 rounded-lg"
        style={{
          left: targetRect.left - 8,
          top: targetRect.top - 8,
          width: targetRect.width + 16,
          height: targetRect.height + 16
        }}
        animate={{
          borderColor: ['rgba(147, 51, 234, 0.8)', 'rgba(147, 51, 234, 0.3)', 'rgba(147, 51, 234, 0.8)']
        }}
        transition={{
          duration: 2,
          repeat: Infinity,
          ease: 'easeInOut'
        }}
      />
    </motion.div>
  )
}

export default function TutorialTooltip({ steps, isActive, onComplete, onSkip }: TutorialTooltipProps) {
  const [currentStep, setCurrentStep] = useState(0)
  const [targetPosition, setTargetPosition] = useState({ x: 0, y: 0 })

  const currentStepData = steps[currentStep]

  useEffect(() => {
    if (!isActive || !currentStepData) return

    const updateTargetPosition = () => {
      const element = document.querySelector(currentStepData.targetSelector) as HTMLElement
      if (element) {
        const rect = element.getBoundingClientRect()
        setTargetPosition({
          x: rect.left + rect.width / 2,
          y: rect.top + rect.height / 2
        })
      }
    }

    updateTargetPosition()
    window.addEventListener('resize', updateTargetPosition)
    window.addEventListener('scroll', updateTargetPosition)

    return () => {
      window.removeEventListener('resize', updateTargetPosition)
      window.removeEventListener('scroll', updateTargetPosition)
    }
  }, [currentStepData, isActive])

  const handleNext = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(prev => prev + 1)
    } else {
      onComplete()
    }
  }

  const handlePrevious = () => {
    if (currentStep > 0) {
      setCurrentStep(prev => prev - 1)
    }
  }

  const handleSkip = () => {
    onSkip()
  }

  if (!isActive || !currentStepData) return null

  return (
    <>
      {/* Spotlight overlay */}
      {currentStepData.highlight && (
        <SpotlightOverlay targetSelector={currentStepData.targetSelector} />
      )}

      {/* Floating control panel */}
      <motion.div
        className="fixed bottom-6 left-1/2 transform -translate-x-1/2 z-50"
        initial={{ y: 100, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.5 }}
      >
        <Card className="bg-gray-900/95 backdrop-blur-xl border-purple-500/30 shadow-2xl">
          <CardContent className="p-4">
            <div className="flex items-center gap-4">
              {/* Progress indicator */}
              <div className="flex items-center gap-2 text-sm text-purple-300">
                <Lightbulb className="h-4 w-4" />
                <span>{currentStep + 1} / {steps.length}</span>
              </div>

              {/* Navigation buttons */}
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handlePrevious}
                  disabled={currentStep === 0}
                  className="border-purple-500/30 text-purple-300 hover:bg-purple-500/10"
                >
                  <ArrowLeft className="h-4 w-4" />
                </Button>

                <Button
                  onClick={handleNext}
                  size="sm"
                  className="bg-gradient-to-r from-purple-500 to-blue-500 hover:from-purple-400 hover:to-blue-400 text-white"
                >
                  {currentStep === steps.length - 1 ? 'Complete' : 'Next'}
                  <ArrowRight className="ml-1 h-4 w-4" />
                </Button>
              </div>

              {/* Skip button */}
              <Button
                variant="ghost"
                size="sm"
                onClick={handleSkip}
                className="text-gray-400 hover:text-gray-300 hover:bg-gray-800"
              >
                <X className="h-4 w-4 mr-1" />
                Skip
              </Button>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Tooltip indicator */}
      <AnimatePresence mode="wait">
        <div
          key={currentStep}
          className="absolute"
          style={{
            left: targetPosition.x,
            top: targetPosition.y
          }}
        >
          <TutorialIndicator 
            step={currentStepData}
            position={targetPosition}
          />
        </div>
      </AnimatePresence>
    </>
  )
}

// Hook for managing tutorial state
export const useTutorial = (steps: TutorialStep[]) => {
  const [isActive, setIsActive] = useState(false)
  const [isCompleted, setIsCompleted] = useState(false)

  const startTutorial = () => {
    setIsActive(true)
    setIsCompleted(false)
  }

  const completeTutorial = () => {
    setIsActive(false)
    setIsCompleted(true)
    // Could save completion status to localStorage or API
    localStorage.setItem('dashboard-tutorial-completed', 'true')
  }

  const skipTutorial = () => {
    setIsActive(false)
    localStorage.setItem('dashboard-tutorial-skipped', 'true')
  }

  const resetTutorial = () => {
    setIsActive(false)
    setIsCompleted(false)
    localStorage.removeItem('dashboard-tutorial-completed')
    localStorage.removeItem('dashboard-tutorial-skipped')
  }

  // Check if tutorial should be shown automatically
  const shouldShowTutorial = () => {
    const completed = localStorage.getItem('dashboard-tutorial-completed')
    const skipped = localStorage.getItem('dashboard-tutorial-skipped')
    return !completed && !skipped
  }

  return {
    isActive,
    isCompleted,
    startTutorial,
    completeTutorial,
    skipTutorial,
    resetTutorial,
    shouldShowTutorial
  }
}