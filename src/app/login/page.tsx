'use client'

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useAuth, useDemoLogin } from '@/hooks/useApiData'
import { 
  Zap, 
  Mail, 
  Lock, 
  Eye, 
  EyeOff, 
  Sparkles,
  Shield,
  Crown,
  Star,
  Leaf,
  Bolt,
  Globe
} from 'lucide-react'

// Floating particle component
const FloatingParticle = ({ delay = 0, duration = 20 }) => (
  <motion.div
    className="absolute w-2 h-2 bg-green-400/30 rounded-full"
    initial={{ 
      x: Math.random() * window.innerWidth, 
      y: window.innerHeight + 10,
      opacity: 0 
    }}
    animate={{ 
      y: -10, 
      opacity: [0, 1, 0],
      scale: [0.5, 1, 0.5]
    }}
    transition={{ 
      duration, 
      delay, 
      repeat: Infinity, 
      ease: "linear" 
    }}
  />
)

// Energy orb component
const EnergyOrb = ({ className = "", size = "w-4 h-4" }) => (
  <motion.div
    className={`${size} bg-gradient-to-br from-green-400 to-emerald-500 rounded-full ${className}`}
    animate={{ 
      scale: [1, 1.2, 1],
      opacity: [0.7, 1, 0.7]
    }}
    transition={{ 
      duration: 2, 
      repeat: Infinity,
      ease: "easeInOut"
    }}
  />
)

export default function LoginPage() {
  const [isLogin, setIsLogin] = useState(true)
  const [showPassword, setShowPassword] = useState(false)
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    username: '',
    firstName: '',
    lastName: ''
  })
  const [particles, setParticles] = useState<number[]>([])
  
  const { login, register, loading, error, user } = useAuth()
  const { loginAsDemo, loading: demoLoading } = useDemoLogin()
  const router = useRouter()

  // Generate particles for background effect
  useEffect(() => {
    setParticles(Array.from({ length: 15 }, (_, i) => i))
  }, [])

  // Redirect if already authenticated
  useEffect(() => {
    if (user) {
      router.push('/dashboard')
    }
  }, [user, router])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    try {
      if (isLogin) {
        await login(formData.email, formData.password)
        // Existing users go directly to dashboard
        router.push('/dashboard')
      } else {
        await register({
          email: formData.email,
          password: formData.password,
          username: formData.username,
          firstName: formData.firstName,
          lastName: formData.lastName
        })
        // New users go through onboarding quest
        router.push('/onboarding')
      }
    } catch (err) {
      console.error('Auth error:', err)
    }
  }

  const handleDemoLogin = async () => {
    try {
      await loginAsDemo()
      router.push('/dashboard')
    } catch (err) {
      console.error('Demo login error:', err)
    }
  }

  const toggleMode = () => {
    setIsLogin(!isLogin)
    setFormData({
      email: '',
      password: '',
      username: '',
      firstName: '',
      lastName: ''
    })
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-green-900 to-emerald-900 relative overflow-hidden">
      {/* Animated Background */}
      <div className="absolute inset-0">
        {/* Floating particles */}
        {particles.map((i) => (
          <FloatingParticle 
            key={i} 
            delay={i * 1.5} 
            duration={15 + Math.random() * 10}
          />
        ))}
        
        {/* Energy grid effect */}
        <div className="absolute inset-0 opacity-10">
          <div className="grid grid-cols-20 grid-rows-20 h-full w-full">
            {Array.from({ length: 400 }).map((_, i) => (
              <motion.div
                key={i}
                className="border border-green-400/20"
                animate={{
                  opacity: [0.1, 0.3, 0.1],
                }}
                transition={{
                  duration: 3,
                  delay: Math.random() * 5,
                  repeat: Infinity,
                  ease: "easeInOut"
                }}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="relative z-10 min-h-screen flex items-center justify-center p-6">
        <div className="w-full max-w-6xl grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
          
          {/* Left Side - Brand/Welcome */}
          <motion.div
            initial={{ opacity: 0, x: -50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8 }}
            className="text-center lg:text-left"
          >
            {/* Logo */}
            <motion.div
              className="flex items-center justify-center lg:justify-start gap-4 mb-8"
              animate={{ 
                scale: [1, 1.05, 1]
              }}
              transition={{ 
                duration: 4, 
                repeat: Infinity,
                ease: "easeInOut"
              }}
            >
              <div className="relative">
                <div className="w-16 h-16 bg-gradient-to-br from-green-400 to-emerald-600 rounded-2xl flex items-center justify-center text-3xl font-bold text-white shadow-lg">
                  ⚡
                </div>
                <EnergyOrb className="absolute -top-1 -right-1" size="w-3 h-3" />
                <EnergyOrb className="absolute -bottom-1 -left-1" size="w-2 h-2" />
              </div>
              <div>
                <h1 className="text-4xl font-bold bg-gradient-to-r from-green-400 to-emerald-400 bg-clip-text text-transparent">
                  EcoQuest RPG
                </h1>
                <p className="text-green-300 text-sm">Save Energy • Save the World</p>
              </div>
            </motion.div>

            {/* Welcome Message */}
            <div className="space-y-6 mb-8">
              <motion.h2
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3, duration: 0.6 }}
                className="text-5xl lg:text-6xl font-bold text-white leading-tight"
              >
                Begin Your
                <span className="block bg-gradient-to-r from-green-400 via-emerald-400 to-green-300 bg-clip-text text-transparent">
                  Epic Adventure
                </span>
              </motion.h2>

              <motion.p
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5, duration: 0.6 }}
                className="text-xl text-green-100 leading-relaxed"
              >
                Transform your home into a smart energy command center. Complete quests, unlock achievements, and become the ultimate eco-warrior in this immersive RPG experience.
              </motion.p>

              {/* Feature highlights */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.7, duration: 0.6 }}
                className="grid grid-cols-2 gap-4 mt-8"
              >
                {[
                  { icon: Zap, text: "Smart Device Control", color: "text-yellow-400" },
                  { icon: Star, text: "Epic Achievements", color: "text-purple-400" },
                  { icon: Leaf, text: "Environmental Impact", color: "text-green-400" },
                  { icon: Crown, text: "Leaderboard Rankings", color: "text-orange-400" }
                ].map(({ icon: Icon, text, color }, index) => (
                  <motion.div
                    key={text}
                    className="flex items-center gap-3 text-white/80"
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.8 + index * 0.1 }}
                  >
                    <Icon className={`h-5 w-5 ${color}`} />
                    <span className="text-sm font-medium">{text}</span>
                  </motion.div>
                ))}
              </motion.div>
            </div>
          </motion.div>

          {/* Right Side - Auth Form */}
          <motion.div
            initial={{ opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="relative"
          >
            {/* Glowing background effect */}
            <div className="absolute inset-0 bg-gradient-to-r from-green-500/10 to-emerald-500/10 rounded-3xl blur-xl transform scale-110" />
            
            <Card className="relative bg-black/40 backdrop-blur-xl border-green-500/20 shadow-2xl">
              <CardHeader className="text-center pb-8">
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
                  className="mx-auto w-16 h-16 bg-gradient-to-br from-green-400 to-emerald-500 rounded-full flex items-center justify-center mb-4"
                >
                  <Shield className="h-8 w-8 text-white" />
                </motion.div>
                
                <CardTitle className="text-3xl font-bold text-white">
                  {isLogin ? 'Enter the Portal' : 'Create Your Legend'}
                </CardTitle>
                
                <CardDescription className="text-purple-200">
                  {isLogin 
                    ? 'Welcome back, eco-warrior! Continue your quest to save the planet.'
                    : 'Create your account and choose your character class to begin your epic journey!'
                  }
                </CardDescription>
              </CardHeader>

              <CardContent className="space-y-6">
                <form onSubmit={handleSubmit} className="space-y-4">
                  
                  <AnimatePresence mode="wait">
                    {!isLogin && (
                      <motion.div
                        key="register-fields"
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.3 }}
                        className="space-y-4"
                      >
                        {/* Username */}
                        <div className="relative">
                          <div className="absolute left-3 top-1/2 transform -translate-y-1/2">
                            <Sparkles className="h-5 w-5 text-green-400" />
                          </div>
                          <input
                            type="text"
                            placeholder="Choose your warrior name"
                            value={formData.username}
                            onChange={(e) => setFormData(prev => ({ ...prev, username: e.target.value }))}
                            className="w-full pl-12 pr-4 py-3 bg-black/20 border border-green-500/30 rounded-xl text-white placeholder-green-300/50 focus:border-green-400 focus:ring-2 focus:ring-green-400/20 transition-all"
                            required={!isLogin}
                          />
                        </div>

                        {/* Name fields */}
                        <div className="grid grid-cols-2 gap-4">
                          <input
                            type="text"
                            placeholder="First name"
                            value={formData.firstName}
                            onChange={(e) => setFormData(prev => ({ ...prev, firstName: e.target.value }))}
                            className="px-4 py-3 bg-black/20 border border-green-500/30 rounded-xl text-white placeholder-green-300/50 focus:border-green-400 focus:ring-2 focus:ring-green-400/20 transition-all"
                          />
                          <input
                            type="text"
                            placeholder="Last name"
                            value={formData.lastName}
                            onChange={(e) => setFormData(prev => ({ ...prev, lastName: e.target.value }))}
                            className="px-4 py-3 bg-black/20 border border-green-500/30 rounded-xl text-white placeholder-green-300/50 focus:border-green-400 focus:ring-2 focus:ring-green-400/20 transition-all"
                          />
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Email */}
                  <div className="relative">
                    <div className="absolute left-3 top-1/2 transform -translate-y-1/2">
                      <Mail className="h-5 w-5 text-green-400" />
                    </div>
                    <input
                      type="email"
                      placeholder="Enter your email address"
                      value={formData.email}
                      onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                      className="w-full pl-12 pr-4 py-3 bg-black/20 border border-green-500/30 rounded-xl text-white placeholder-green-300/50 focus:border-green-400 focus:ring-2 focus:ring-green-400/20 transition-all"
                      required
                    />
                  </div>

                  {/* Password */}
                  <div className="relative">
                    <div className="absolute left-3 top-1/2 transform -translate-y-1/2">
                      <Lock className="h-5 w-5 text-green-400" />
                    </div>
                    <input
                      type={showPassword ? "text" : "password"}
                      placeholder="Enter your password"
                      value={formData.password}
                      onChange={(e) => setFormData(prev => ({ ...prev, password: e.target.value }))}
                      className="w-full pl-12 pr-12 py-3 bg-black/20 border border-green-500/30 rounded-xl text-white placeholder-green-300/50 focus:border-green-400 focus:ring-2 focus:ring-green-400/20 transition-all"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 transform -translate-y-1/2 text-green-400 hover:text-green-300 transition-colors"
                    >
                      {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                    </button>
                  </div>

                  {/* Error message */}
                  {error && (
                    <motion.div
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="bg-red-500/20 border border-red-500/30 rounded-lg p-3 text-red-200 text-sm"
                    >
                      ⚠️ {error}
                    </motion.div>
                  )}

                  {/* Submit button */}
                  <Button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3 bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-400 hover:to-emerald-400 text-white font-semibold rounded-xl shadow-lg transform hover:scale-105 transition-all duration-200 disabled:opacity-50 disabled:transform-none"
                  >
                    {loading ? (
                      <div className="flex items-center gap-2">
                        <div className="animate-spin w-5 h-5 border-2 border-white/30 border-t-white rounded-full" />
                        {isLogin ? 'Entering Portal...' : 'Creating Legend...'}
                      </div>
                    ) : (
                      <div className="flex items-center gap-2">
                        <Bolt className="h-5 w-5" />
                        {isLogin ? 'Enter Portal' : 'Create Legend'}
                      </div>
                    )}
                  </Button>
                </form>

                {/* Demo login button */}
                <div className="relative">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-green-500/20" />
                  </div>
                  <div className="relative flex justify-center text-sm">
                    <span className="px-2 bg-black/40 text-green-200">or</span>
                  </div>
                </div>

                <Button
                  onClick={handleDemoLogin}
                  disabled={demoLoading}
                  variant="outline"
                  className="w-full py-3 border-green-500/30 text-green-200 hover:bg-green-500/10 hover:text-green-100 transition-all"
                >
                  {demoLoading ? (
                    <div className="flex items-center gap-2">
                      <div className="animate-spin w-5 h-5 border-2 border-green-500/30 border-t-green-500 rounded-full" />
                      Entering Demo...
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      <Globe className="h-5 w-5" />
                      Try Demo Adventure
                    </div>
                  )}
                </Button>

                {/* Toggle login/register */}
                <div className="text-center pt-4">
                  <button
                    onClick={toggleMode}
                    className="text-green-300 hover:text-green-200 transition-colors"
                  >
                    {isLogin ? (
                      <>New to the adventure? <span className="font-semibold">Create your legend →</span></>
                    ) : (
                      <>Already have an account? <span className="font-semibold">Enter portal →</span></>
                    )}
                  </button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </div>
    </div>
  )
}