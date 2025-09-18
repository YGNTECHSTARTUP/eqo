// Real-time Data Services
// WebSocket implementation for live device updates, energy monitoring, and quest progress

import { Server as SocketIOServer } from 'socket.io'
import { Server as HTTPServer } from 'http'
import { prisma } from '@/lib/database'
import { AuthService, TokenUtils } from '@/lib/auth'
import SmartHomeService from './smart-home-service'

// Types for real-time events
export interface RealTimeEvent {
  type: 'device_update' | 'energy_reading' | 'quest_progress' | 'achievement_unlock' | 'user_action'
  userId: string
  data: any
  timestamp: Date
}

export interface EnergyReading {
  deviceId?: string
  powerConsumption: number
  energyConsumed: number
  cost: number
  efficiency: number
  timestamp: Date
}

export interface DeviceUpdate {
  deviceId: string
  state: Record<string, any>
  isOnline: boolean
  powerConsumption: number
  timestamp: Date
}

export interface QuestProgress {
  questId: string
  progress: number
  completedObjectives: number
  totalObjectives: number
  isCompleted: boolean
  timestamp: Date
}

// Socket.IO server wrapper
export class RealTimeService {
  private io: SocketIOServer
  private connectedUsers: Map<string, string[]> = new Map() // userId -> socketIds
  private smartHomeServices: Map<string, SmartHomeService> = new Map()
  private energyPollingIntervals: Map<string, NodeJS.Timeout> = new Map()

  constructor(server: HTTPServer) {
    this.io = new SocketIOServer(server, {
      cors: {
        origin: process.env.FRONTEND_URL || "http://localhost:3000",
        methods: ["GET", "POST"],
        credentials: true
      },
      transports: ['websocket', 'polling']
    })

    this.setupSocketHandlers()
    this.startEnergyMonitoring()
  }

  // Setup Socket.IO event handlers
  private setupSocketHandlers() {
    this.io.on('connection', (socket) => {
      console.log(`Socket connected: ${socket.id}`)

      // Authenticate socket connection
      socket.on('authenticate', async (token: string) => {
        try {
          const payload = TokenUtils.verifyAccessToken(token)
          if (!payload) {
            socket.emit('auth_error', { message: 'Invalid token' })
            socket.disconnect()
            return
          }

          const user = await AuthService.getUserById(payload.userId)
          if (!user) {
            socket.emit('auth_error', { message: 'User not found' })
            socket.disconnect()
            return
          }

          // Store user association
          socket.data.userId = user.id
          socket.data.user = user

          // Add to connected users
          if (!this.connectedUsers.has(user.id)) {
            this.connectedUsers.set(user.id, [])
          }
          this.connectedUsers.get(user.id)!.push(socket.id)

          // Join user room
          socket.join(`user:${user.id}`)

          // Initialize smart home service for user
          if (!this.smartHomeServices.has(user.id)) {
            const smartHomeService = new SmartHomeService(user.id)
            await smartHomeService.initializePlatforms()
            this.smartHomeServices.set(user.id, smartHomeService)

            // Subscribe to smart home events
            smartHomeService.subscribeToAllEvents((event) => {
              this.emitToUser(user.id, 'device_update', event)
            })
          }

          socket.emit('authenticated', { success: true, user })

          // Send initial data
          await this.sendInitialData(socket, user.id)

        } catch (error) {
          console.error('Socket authentication error:', error)
          socket.emit('auth_error', { message: 'Authentication failed' })
          socket.disconnect()
        }
      })

      // Handle device control requests
      socket.on('device_action', async (data: { deviceId: string; action: any }) => {
        const userId = socket.data.userId
        if (!userId) return

        try {
          const smartHomeService = this.smartHomeServices.get(userId)
          if (!smartHomeService) return

          const success = await smartHomeService.executeDeviceAction(data.deviceId, data.action)
          
          if (success) {
            // Broadcast device update to user
            this.emitToUser(userId, 'device_action_result', {
              deviceId: data.deviceId,
              action: data.action,
              success: true,
              timestamp: new Date()
            })

            // Trigger quest progress check
            this.checkQuestProgress(userId, 'device_action', data)
          } else {
            socket.emit('device_action_result', {
              deviceId: data.deviceId,
              action: data.action,
              success: false,
              error: 'Action failed',
              timestamp: new Date()
            })
          }

        } catch (error) {
          console.error('Device action error:', error)
          socket.emit('device_action_result', {
            deviceId: data.deviceId,
            action: data.action,
            success: false,
            error: 'Internal error',
            timestamp: new Date()
          })
        }
      })

      // Handle quest subscription
      socket.on('subscribe_quests', async () => {
        const userId = socket.data.userId
        if (!userId) return

        try {
          const quests = await prisma.quest.findMany({
            where: { 
              userId,
              status: { in: ['active', 'completed'] }
            },
            include: {
              objectives: true
            }
          })

          socket.emit('quests_data', quests)
        } catch (error) {
          console.error('Quest subscription error:', error)
        }
      })

      // Handle energy data subscription
      socket.on('subscribe_energy', async () => {
        const userId = socket.data.userId
        if (!userId) return

        this.startUserEnergyPolling(userId)
      })

      // Handle disconnection
      socket.on('disconnect', () => {
        console.log(`Socket disconnected: ${socket.id}`)
        
        const userId = socket.data.userId
        if (userId) {
          // Remove from connected users
          const userSockets = this.connectedUsers.get(userId)
          if (userSockets) {
            const index = userSockets.indexOf(socket.id)
            if (index > -1) {
              userSockets.splice(index, 1)
            }

            // If no more sockets for user, clean up
            if (userSockets.length === 0) {
              this.connectedUsers.delete(userId)
              this.stopUserEnergyPolling(userId)
            }
          }
        }
      })
    })
  }

  // Send initial data to newly connected socket
  private async sendInitialData(socket: any, userId: string) {
    try {
      // Send device data
      const devices = await prisma.smartDevice.findMany({
        where: { userId }
      })
      socket.emit('devices_data', devices)

      // Send recent energy data
      const recentEnergyData = await prisma.energyReading.findMany({
        where: { 
          userId,
          timestamp: {
            gte: new Date(Date.now() - 24 * 60 * 60 * 1000) // Last 24 hours
          }
        },
        orderBy: { timestamp: 'desc' },
        take: 100
      })
      socket.emit('energy_data', recentEnergyData)

      // Send active quests
      const activeQuests = await prisma.quest.findMany({
        where: { 
          userId,
          status: { in: ['active'] }
        },
        include: {
          objectives: true
        }
      })
      socket.emit('quests_data', activeQuests)

    } catch (error) {
      console.error('Failed to send initial data:', error)
    }
  }

  // Start energy monitoring for all users
  private startEnergyMonitoring() {
    setInterval(async () => {
      try {
        // Generate simulated energy readings for all connected users
        for (const userId of this.connectedUsers.keys()) {
          await this.generateEnergyReading(userId)
        }
      } catch (error) {
        console.error('Energy monitoring error:', error)
      }
    }, 60000) // Every minute
  }

  // Start energy polling for specific user
  private startUserEnergyPolling(userId: string) {
    if (this.energyPollingIntervals.has(userId)) return

    const interval = setInterval(async () => {
      try {
        const energyData = await this.getCurrentEnergyData(userId)
        this.emitToUser(userId, 'energy_update', energyData)
      } catch (error) {
        console.error(`Energy polling error for user ${userId}:`, error)
      }
    }, 30000) // Every 30 seconds

    this.energyPollingIntervals.set(userId, interval)
  }

  // Stop energy polling for specific user
  private stopUserEnergyPolling(userId: string) {
    const interval = this.energyPollingIntervals.get(userId)
    if (interval) {
      clearInterval(interval)
      this.energyPollingIntervals.delete(userId)
    }
  }

  // Generate simulated energy reading
  private async generateEnergyReading(userId: string) {
    try {
      const devices = await prisma.smartDevice.findMany({
        where: { userId, isOnline: true }
      })

      let totalPowerConsumption = 0
      const readings: any[] = []

      for (const device of devices) {
        // Add some realistic variation to power consumption
        const variation = (Math.random() - 0.5) * 0.2 // ±10% variation
        const powerConsumption = device.powerConsumption * (1 + variation)
        totalPowerConsumption += powerConsumption

        const reading = {
          userId,
          deviceId: device.id,
          powerConsumption,
          energyConsumed: powerConsumption / 60000, // Convert to kWh per minute
          cost: (powerConsumption * 0.15) / 1000, // $0.15 per kWh
          timestamp: new Date()
        }

        readings.push(reading)

        // Save to database
        await prisma.energyReading.create({ data: reading })
      }

      // Emit total consumption to user
      this.emitToUser(userId, 'energy_update', {
        totalPowerConsumption,
        deviceReadings: readings,
        timestamp: new Date()
      })

      // Update daily statistics
      const today = new Date()
      today.setHours(0, 0, 0, 0)

      await prisma.gameStatistics.upsert({
        where: {
          userId_date: { userId, date: today }
        },
        update: {
          totalEnergySaved: { increment: totalPowerConsumption / 60000 }
        },
        create: {
          userId,
          date: today,
          totalEnergySaved: totalPowerConsumption / 60000
        }
      })

    } catch (error) {
      console.error('Failed to generate energy reading:', error)
    }
  }

  // Get current energy data for user
  private async getCurrentEnergyData(userId: string) {
    try {
      const devices = await prisma.smartDevice.findMany({
        where: { userId }
      })

      const recentReadings = await prisma.energyReading.findMany({
        where: {
          userId,
          timestamp: {
            gte: new Date(Date.now() - 60 * 60 * 1000) // Last hour
          }
        },
        orderBy: { timestamp: 'desc' }
      })

      return {
        devices,
        recentReadings,
        currentTime: new Date()
      }

    } catch (error) {
      console.error('Failed to get current energy data:', error)
      return null
    }
  }

  // Check quest progress based on user actions
  private async checkQuestProgress(userId: string, actionType: string, actionData: any) {
    try {
      const activeQuests = await prisma.quest.findMany({
        where: { 
          userId,
          status: 'active'
        },
        include: {
          objectives: true
        }
      })

      for (const quest of activeQuests) {
        let questUpdated = false
        let completedObjectives = 0

        for (const objective of quest.objectives) {
          if (objective.completed) {
            completedObjectives++
            continue
          }

          // Check if action contributes to objective
          let progressMade = false

          switch (objective.type) {
            case 'device_action':
              if (actionType === 'device_action') {
                progressMade = true
                objective.current += 1
              }
              break
            case 'energy_saved':
              if (actionType === 'device_action' && actionData.action.energyImpact) {
                progressMade = true
                objective.current += actionData.action.energyImpact
              }
              break
          }

          if (progressMade) {
            // Check if objective is completed
            if (objective.current >= (objective.target || 1)) {
              objective.completed = true
              objective.completedAt = new Date()
              completedObjectives++

              await prisma.questObjective.update({
                where: { id: objective.id },
                data: {
                  current: objective.current,
                  completed: true,
                  completedAt: new Date()
                }
              })
            } else {
              await prisma.questObjective.update({
                where: { id: objective.id },
                data: { current: objective.current }
              })
            }

            questUpdated = true
          }
        }

        if (questUpdated) {
          // Update quest progress
          const progressPercentage = (completedObjectives / quest.objectives.length) * 100
          const isCompleted = completedObjectives === quest.objectives.length

          await prisma.quest.update({
            where: { id: quest.id },
            data: {
              progressPercentage,
              status: isCompleted ? 'completed' : 'active',
              completedAt: isCompleted ? new Date() : null
            }
          })

          // Emit quest progress update
          this.emitToUser(userId, 'quest_progress', {
            questId: quest.id,
            progress: progressPercentage,
            completedObjectives,
            totalObjectives: quest.objectives.length,
            isCompleted,
            timestamp: new Date()
          })

          // If quest is completed, trigger celebration and rewards
          if (isCompleted) {
            await this.handleQuestCompletion(userId, quest)
          }
        }
      }

    } catch (error) {
      console.error('Failed to check quest progress:', error)
    }
  }

  // Handle quest completion
  private async handleQuestCompletion(userId: string, quest: any) {
    try {
      // Update user's game profile with rewards
      await prisma.gameProfile.update({
        where: { userId },
        data: {
          xp: { increment: quest.xpReward },
          totalPoints: { increment: quest.pointsReward }
        }
      })

      // Emit quest completion event
      this.emitToUser(userId, 'quest_completed', {
        quest,
        rewards: {
          xp: quest.xpReward,
          points: quest.pointsReward,
          currency: quest.currencyReward
        },
        timestamp: new Date()
      })

      // Check for level up
      const gameProfile = await prisma.gameProfile.findUnique({
        where: { userId }
      })

      if (gameProfile) {
        const newLevel = Math.floor(gameProfile.xp / 1000) + 1
        if (newLevel > gameProfile.level) {
          await prisma.gameProfile.update({
            where: { userId },
            data: { level: newLevel }
          })

          this.emitToUser(userId, 'level_up', {
            newLevel,
            totalXP: gameProfile.xp,
            timestamp: new Date()
          })
        }
      }

    } catch (error) {
      console.error('Failed to handle quest completion:', error)
    }
  }

  // Emit event to specific user
  public emitToUser(userId: string, event: string, data: any) {
    this.io.to(`user:${userId}`).emit(event, data)
  }

  // Emit event to all users
  public emitToAll(event: string, data: any) {
    this.io.emit(event, data)
  }

  // Get connected user count
  public getConnectedUserCount(): number {
    return this.connectedUsers.size
  }

  // Get socket count for user
  public getUserSocketCount(userId: string): number {
    return this.connectedUsers.get(userId)?.length || 0
  }

  // Shutdown service
  public shutdown() {
    // Clear all intervals
    for (const interval of this.energyPollingIntervals.values()) {
      clearInterval(interval)
    }
    this.energyPollingIntervals.clear()

    // Close socket server
    this.io.close()
  }
}

export default RealTimeService