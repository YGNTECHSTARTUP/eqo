// API Client for EcoQuest RPG
// Centralized HTTP client with authentication handling

import axios, { AxiosInstance, AxiosRequestConfig, AxiosResponse } from 'axios'

// Types
interface ApiResponse<T = any> {
  success: boolean
  data?: T
  error?: string
  message?: string
}

interface AuthTokens {
  accessToken: string
  refreshToken: string
  expiresIn: number
}

class ApiClient {
  private client: AxiosInstance
  private accessToken: string | null = null
  private refreshToken: string | null = null

  constructor() {
    this.client = axios.create({
      baseURL: process.env.NEXT_PUBLIC_API_URL || '/api',
      timeout: 10000,
      headers: {
        'Content-Type': 'application/json',
      },
    })

    // Load tokens from localStorage on initialization
    this.loadTokensFromStorage()

    // Setup request interceptor to add auth headers
    this.client.interceptors.request.use(
      (config) => {
        if (this.accessToken) {
          config.headers.Authorization = `Bearer ${this.accessToken}`
        }
        return config
      },
      (error) => Promise.reject(error)
    )

    // Setup response interceptor to handle token refresh
    this.client.interceptors.response.use(
      (response) => response,
      async (error) => {
        const originalRequest = error.config

        if (error.response?.status === 401 && !originalRequest._retry) {
          originalRequest._retry = true

          try {
            const success = await this.refreshAccessToken()
            if (success) {
              // Retry the original request with new token
              originalRequest.headers.Authorization = `Bearer ${this.accessToken}`
              return this.client.request(originalRequest)
            }
          } catch (refreshError) {
            // Refresh failed, redirect to login
            this.clearTokens()
            window.location.href = '/login'
            return Promise.reject(refreshError)
          }
        }

        return Promise.reject(error)
      }
    )
  }

  // Token management
  private loadTokensFromStorage() {
    if (typeof window !== 'undefined') {
      this.accessToken = localStorage.getItem('accessToken')
      this.refreshToken = localStorage.getItem('refreshToken')
    }
  }

  private saveTokensToStorage(tokens: AuthTokens) {
    if (typeof window !== 'undefined') {
      localStorage.setItem('accessToken', tokens.accessToken)
      localStorage.setItem('refreshToken', tokens.refreshToken)
      // Store expiry time
      const expiryTime = Date.now() + (tokens.expiresIn * 1000)
      localStorage.setItem('tokenExpiry', expiryTime.toString())
    }
    this.accessToken = tokens.accessToken
    this.refreshToken = tokens.refreshToken
  }

  private clearTokens() {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('accessToken')
      localStorage.removeItem('refreshToken')
      localStorage.removeItem('tokenExpiry')
    }
    this.accessToken = null
    this.refreshToken = null
  }

  private async refreshAccessToken(): Promise<boolean> {
    if (!this.refreshToken) {
      return false
    }

    try {
      const response = await this.client.post('/auth/refresh', {
        refreshToken: this.refreshToken
      })

      const { data } = response.data as ApiResponse<{ tokens: AuthTokens }>
      if (data?.tokens) {
        this.saveTokensToStorage(data.tokens)
        return true
      }
    } catch (error) {
      console.error('Token refresh failed:', error)
    }

    return false
  }

  // Public methods
  public setTokens(tokens: AuthTokens) {
    this.saveTokensToStorage(tokens)
  }

  public clearAuth() {
    this.clearTokens()
  }

  public isAuthenticated(): boolean {
    if (!this.accessToken) return false
    
    // Check if token is expired
    if (typeof window !== 'undefined') {
      const expiryTime = localStorage.getItem('tokenExpiry')
      if (expiryTime && Date.now() > parseInt(expiryTime)) {
        return false
      }
    }
    
    return true
  }

  // HTTP methods
  public async get<T = any>(url: string, config?: AxiosRequestConfig): Promise<T> {
    const response: AxiosResponse<ApiResponse<T>> = await this.client.get(url, config)
    return response.data.data || response.data as T
  }

  public async post<T = any>(url: string, data?: any, config?: AxiosRequestConfig): Promise<T> {
    const response: AxiosResponse<ApiResponse<T>> = await this.client.post(url, data, config)
    return response.data.data || response.data as T
  }

  public async put<T = any>(url: string, data?: any, config?: AxiosRequestConfig): Promise<T> {
    const response: AxiosResponse<ApiResponse<T>> = await this.client.put(url, data, config)
    return response.data.data || response.data as T
  }

  public async patch<T = any>(url: string, data?: any, config?: AxiosRequestConfig): Promise<T> {
    const response: AxiosResponse<ApiResponse<T>> = await this.client.patch(url, data, config)
    return response.data.data || response.data as T
  }

  public async delete<T = any>(url: string, config?: AxiosRequestConfig): Promise<T> {
    const response: AxiosResponse<ApiResponse<T>> = await this.client.delete(url, config)
    return response.data.data || response.data as T
  }

  // Authentication methods
  public async login(email: string, password: string): Promise<{ user: any; tokens: AuthTokens }> {
    try {
      const response = await this.client.post('/auth/login', { email, password })
      const { data } = response.data as ApiResponse<{ user: any; tokens: AuthTokens }>
      
      if (data?.tokens) {
        this.saveTokensToStorage(data.tokens)
      }
      
      if (!data) {
        throw new Error('No data received from login endpoint')
      }
      
      return data
    } catch (error: any) {
      throw new Error(error.response?.data?.error || error.message || 'Login failed')
    }
  }

  public async register(userData: {
    email: string
    username: string
    password: string
    firstName?: string
    lastName?: string
  }): Promise<{ user: any; tokens: AuthTokens }> {
    try {
      const response = await this.client.post('/auth/register', userData)
      const { data } = response.data as ApiResponse<{ user: any; tokens: AuthTokens }>
      
      if (data?.tokens) {
        this.saveTokensToStorage(data.tokens)
      }
      
      return data!
    } catch (error: any) {
      throw new Error(error.response?.data?.error || 'Registration failed')
    }
  }

  public async logout(): Promise<void> {
    try {
      if (this.accessToken) {
        await this.client.post('/auth/logout')
      }
    } catch (error) {
      // Continue with logout even if API call fails
      console.error('Logout API call failed:', error)
    } finally {
      this.clearTokens()
    }
  }

  public async getCurrentUser(): Promise<{ user: any }> {
    try {
      const response = await this.get('/auth/me')
      return response
    } catch (error) {
      throw new Error('Failed to get current user')
    }
  }

  // Dashboard data
  public async getDashboardData(): Promise<any> {
    try {
      return await this.get('/dashboard')
    } catch (error) {
      throw new Error('Failed to fetch dashboard data')
    }
  }

  // Quests
  public async getQuests(params?: { status?: string; type?: string }): Promise<any[]> {
    try {
      const query = params ? '?' + new URLSearchParams(params).toString() : ''
      return await this.get(`/quests${query}`)
    } catch (error) {
      throw new Error('Failed to fetch quests')
    }
  }

  public async completeQuest(questId: string): Promise<any> {
    try {
      return await this.post(`/quests/${questId}/complete`)
    } catch (error) {
      throw new Error('Failed to complete quest')
    }
  }

  // Devices
  public async getDevices(): Promise<any[]> {
    try {
      return await this.get('/devices')
    } catch (error) {
      throw new Error('Failed to fetch devices')
    }
  }

  public async controlDevice(deviceId: string, action: string, parameters?: any): Promise<any> {
    try {
      return await this.post(`/devices/${deviceId}/control`, { action, parameters })
    } catch (error) {
      throw new Error('Failed to control device')
    }
  }

  public async getDeviceEnergy(deviceId: string, period?: string): Promise<any> {
    try {
      const query = period ? `?period=${period}` : ''
      return await this.get(`/devices/${deviceId}/energy${query}`)
    } catch (error) {
      throw new Error('Failed to fetch device energy data')
    }
  }
}

// Create singleton instance
const apiClient = new ApiClient()

export default apiClient
export { ApiClient }
export type { ApiResponse, AuthTokens }