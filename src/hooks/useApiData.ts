// React hooks for API data fetching
// Provides easy-to-use hooks for dashboard data

import { useState, useEffect, useCallback } from 'react'
import apiClient from '@/lib/api-client'

// Types
interface ApiState<T> {
  data: T | null
  loading: boolean
  error: string | null
}

interface DashboardData {
  user: any
  quests: any[]
  devices: any[]
  energyData: any
  achievements: any[]
  environmentalData: any
  liveMetrics: any
  summary: any
}

// Generic hook for API calls
export function useApiCall<T>(
  apiCall: () => Promise<T>,
  dependencies: any[] = [],
  autoFetch: boolean = true
): ApiState<T> & { refetch: () => Promise<void> } {
  const [state, setState] = useState<ApiState<T>>({
    data: null,
    loading: false,
    error: null
  })

  const fetchData = useCallback(async () => {
    setState(prev => ({ ...prev, loading: true, error: null }))
    
    try {
      const data = await apiCall()
      setState({ data, loading: false, error: null })
    } catch (error: any) {
      setState({ data: null, loading: false, error: error.message || 'An error occurred' })
    }
  }, dependencies)

  useEffect(() => {
    if (autoFetch) {
      fetchData()
    }
  }, [fetchData, autoFetch])

  return {
    ...state,
    refetch: fetchData
  }
}

// Dashboard data hook
export function useDashboard() {
  return useApiCall<DashboardData>(
    () => apiClient.getDashboardData(),
    [],
    true
  )
}

// User data hook
export function useUser() {
  const [state, setState] = useState<ApiState<any>>({
    data: null,
    loading: false,
    error: null
  })

  const fetchUser = useCallback(async () => {
    // Check if user is authenticated first
    if (!apiClient.isAuthenticated()) {
      setState({ data: null, loading: false, error: null })
      return
    }

    setState(prev => ({ ...prev, loading: true, error: null }))
    
    try {
      const userData = await apiClient.getCurrentUser()
      setState({ data: userData.user, loading: false, error: null })
    } catch (error: any) {
      setState({ data: null, loading: false, error: error.message })
    }
  }, [])

  useEffect(() => {
    fetchUser()
  }, [fetchUser])

  return {
    ...state,
    refetch: fetchUser,
    isAuthenticated: apiClient.isAuthenticated()
  }
}

// Quests hook
export function useQuests(params?: { status?: string; type?: string }) {
  return useApiCall(
    () => apiClient.getQuests(params),
    [params],
    true
  )
}

// Devices hook
export function useDevices() {
  return useApiCall(
    () => apiClient.getDevices(),
    [],
    true
  )
}

// Quest actions hook
export function useQuestActions() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const completeQuest = useCallback(async (questId: string) => {
    setLoading(true)
    setError(null)
    
    try {
      const result = await apiClient.completeQuest(questId)
      setLoading(false)
      return result
    } catch (error: any) {
      setError(error.message)
      setLoading(false)
      throw error
    }
  }, [])

  return {
    completeQuest,
    loading,
    error
  }
}

// Device control hook
export function useDeviceControl() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const controlDevice = useCallback(async (deviceId: string, action: string, parameters?: any) => {
    setLoading(true)
    setError(null)
    
    try {
      const result = await apiClient.controlDevice(deviceId, action, parameters)
      setLoading(false)
      return result
    } catch (error: any) {
      setError(error.message)
      setLoading(false)
      throw error
    }
  }, [])

  return {
    controlDevice,
    loading,
    error
  }
}

// Authentication hook
export function useAuth() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [user, setUser] = useState<any>(null)

  useEffect(() => {
    // Check if authenticated and load user
    if (apiClient.isAuthenticated()) {
      apiClient.getCurrentUser()
        .then(userData => setUser(userData.user))
        .catch(error => console.error('Failed to load user:', error))
    }
  }, [])

  const login = useCallback(async (email: string, password: string) => {
    setLoading(true)
    setError(null)
    
    try {
      const result = await apiClient.login(email, password)
      
      if (!result) {
        throw new Error('Login returned undefined result')
      }
      
      const { user, tokens } = result
      setUser(user)
      setLoading(false)
      return { user, tokens }
    } catch (error: any) {
      setError(error.message)
      setLoading(false)
      throw error
    }
  }, [])

  const register = useCallback(async (userData: {
    email: string
    username: string
    password: string
    firstName?: string
    lastName?: string
  }) => {
    setLoading(true)
    setError(null)
    
    try {
      const { user, tokens } = await apiClient.register(userData)
      setUser(user)
      setLoading(false)
      return { user, tokens }
    } catch (error: any) {
      setError(error.message)
      setLoading(false)
      throw error
    }
  }, [])

  const logout = useCallback(async () => {
    setLoading(true)
    
    try {
      await apiClient.logout()
      setUser(null)
      setLoading(false)
    } catch (error: any) {
      setError(error.message)
      setLoading(false)
    }
  }, [])

  return {
    user,
    loading,
    error,
    login,
    register,
    logout,
    isAuthenticated: apiClient.isAuthenticated()
  }
}

// Auto-login with demo account for hackathon
export function useDemoLogin() {
  const { login, loading, error } = useAuth()

  const loginAsDemo = useCallback(async () => {
    try {
      return await login('demo@ecoquest.com', 'demo123')
    } catch (error) {
      console.error('Demo login failed:', error)
      throw error
    }
  }, [login])

  return {
    loginAsDemo,
    loading,
    error
  }
}

// Periodic data refresh hook
export function usePeriodicRefresh<T>(
  fetcher: () => Promise<T>,
  interval: number = 30000, // 30 seconds default
  enabled: boolean = true
) {
  const [data, setData] = useState<T | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const fetch = useCallback(async () => {
    if (loading) return // Prevent concurrent fetches

    setLoading(true)
    setError(null)
    
    try {
      const result = await fetcher()
      setData(result)
    } catch (error: any) {
      setError(error.message)
    } finally {
      setLoading(false)
    }
  }, [fetcher, loading])

  useEffect(() => {
    if (!enabled) return

    // Initial fetch
    fetch()

    // Set up interval
    const intervalId = setInterval(fetch, interval)

    return () => clearInterval(intervalId)
  }, [fetch, interval, enabled])

  return {
    data,
    loading,
    error,
    refetch: fetch
  }
}

// Real-time dashboard data with periodic updates
export function useLiveDashboard(refreshInterval: number = 30000) {
  return usePeriodicRefresh(
    () => apiClient.getDashboardData(),
    refreshInterval,
    apiClient.isAuthenticated()
  )
}