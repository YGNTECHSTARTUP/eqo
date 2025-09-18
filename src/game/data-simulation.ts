// Real-time Data Simulation System for EcoQuest RPG
// Smart meter, weather, and IoT data simulation for Visakhapatnam

import { SmartMeterReading, WeatherData, AirQualityData, SmartDevice } from '@/types/game'
import { generateId } from '@/lib/utils'

export class DataSimulationEngine {
  private isRunning = false
  private intervals: NodeJS.Timeout[] = []
  private subscribers: Map<string, (data: any) => void> = new Map()

  // Visakhapatnam coordinates
  private readonly VIZAG_COORDS = { lat: 17.7231, lon: 83.3012 }
  
  // Base patterns for realistic simulation
  private baseConsumption = 2500 // Base watts
  private weatherTemp = 28 // Base temperature in Celsius
  private humidity = 65
  private airQuality = 85 // AQI

  constructor() {
    this.initializeSimulation()
  }

  private initializeSimulation() {
    console.log('🔌 Initializing EcoQuest Data Simulation Engine')
    console.log('📍 Location: Visakhapatnam, India')
  }

  // Start real-time data simulation
  start() {
    if (this.isRunning) return
    
    this.isRunning = true
    console.log('🚀 Starting real-time data simulation...')

    // Smart meter data updates every 2 seconds
    this.intervals.push(setInterval(() => {
      this.generateSmartMeterData()
    }, 2000))

    // Weather updates every 30 seconds
    this.intervals.push(setInterval(() => {
      this.generateWeatherData()
    }, 30000))

    // Air quality updates every 60 seconds
    this.intervals.push(setInterval(() => {
      this.generateAirQualityData()
    }, 60000))

    // Device status updates every 10 seconds
    this.intervals.push(setInterval(() => {
      this.generateDeviceUpdates()
    }, 10000))

    // Generate initial data immediately
    this.generateSmartMeterData()
    this.generateWeatherData()
    this.generateAirQualityData()
    this.generateDeviceUpdates()
  }

  stop() {
    this.isRunning = false
    this.intervals.forEach(interval => clearInterval(interval))
    this.intervals = []
    console.log('⏹️ Data simulation stopped')
  }

  // Subscribe to real-time data updates
  subscribe(eventType: string, callback: (data: any) => void) {
    this.subscribers.set(eventType, callback)
  }

  unsubscribe(eventType: string) {
    this.subscribers.delete(eventType)
  }

  private emit(eventType: string, data: any) {
    const callback = this.subscribers.get(eventType)
    if (callback) {
      callback(data)
    }
  }

  // Generate realistic smart meter readings
  private generateSmartMeterData() {
    const now = new Date()
    const hour = now.getHours()
    const minute = now.getMinutes()
    
    // Realistic consumption patterns based on time of day
    let consumption = this.baseConsumption
    
    // Morning peak (6-9 AM)
    if (hour >= 6 && hour <= 9) {
      consumption += 600 + Math.random() * 400
    }
    
    // Evening peak (6-10 PM)
    if (hour >= 18 && hour <= 22) {
      consumption += 800 + Math.random() * 600
    }
    
    // Night low consumption (11 PM - 5 AM)
    if (hour >= 23 || hour <= 5) {
      consumption -= 400 + Math.random() * 300
    }
    
    // Lunch time spike (12-2 PM)
    if (hour >= 12 && hour <= 14) {
      consumption += 300 + Math.random() * 200
    }
    
    // Add some randomness and seasonal effects
    const seasonal = this.getSeasonalMultiplier()
    const randomVariation = (Math.random() - 0.5) * 100
    consumption = Math.max(200, (consumption + randomVariation) * seasonal)
    
    // Calculate efficiency based on consumption patterns
    const efficiency = this.calculateEfficiency(consumption, hour)
    
    const reading: SmartMeterReading = {
      timestamp: now,
      deviceId: 'smart-meter-001',
      powerConsumption: Math.round(consumption),
      voltage: 230 + (Math.random() - 0.5) * 10, // Indian standard voltage
      current: consumption / 230,
      frequency: 50 + (Math.random() - 0.5) * 0.2, // Indian standard frequency
      powerFactor: 0.85 + Math.random() * 0.1,
      energyUsed: consumption / 1000 / 60, // Convert to kWh per minute
      cost: (consumption / 1000) * 6.5, // ₹6.5 per kWh (Andhra Pradesh rate)
      efficiency: Math.round(efficiency),
      metadata: {
        temperature: this.weatherTemp + Math.random() * 2,
        humidity: this.humidity + (Math.random() - 0.5) * 5,
        location: 'Visakhapatnam, Andhra Pradesh'
      }
    }

    this.emit('smart-meter-update', reading)
  }

  // Generate weather data for Visakhapatnam
  private generateWeatherData() {
    const now = new Date()
    const hour = now.getHours()
    
    // Simulate realistic temperature variations
    let temperature = this.weatherTemp
    
    // Daily temperature cycle
    if (hour >= 6 && hour <= 18) {
      // Day time - temperature rises
      const dayProgress = (hour - 6) / 12
      temperature += Math.sin(dayProgress * Math.PI) * 8 // +8°C peak at noon
    } else {
      // Night time - temperature drops
      temperature -= 3 + Math.random() * 2
    }
    
    // Add seasonal and random variations
    temperature += (Math.random() - 0.5) * 2
    this.weatherTemp = temperature
    
    // Adjust humidity inversely to temperature
    this.humidity = Math.max(40, Math.min(90, 80 - (temperature - 25) * 2 + (Math.random() - 0.5) * 10))
    
    const conditions = this.getWeatherCondition(temperature, this.humidity)
    
    const weatherData: WeatherData = {
      location: {
        city: 'Visakhapatnam',
        country: 'India',
        coordinates: this.VIZAG_COORDS
      },
      current: {
        temperature: Math.round(temperature * 10) / 10,
        humidity: Math.round(this.humidity),
        windSpeed: 8 + Math.random() * 12, // 8-20 km/h typical for coastal city
        condition: conditions.condition,
        icon: conditions.icon,
        uvIndex: Math.max(0, Math.min(11, (hour - 6) / 2)), // UV peaks at noon
        pressure: 1013 + (Math.random() - 0.5) * 20,
        visibility: 8 + Math.random() * 7 // 8-15 km
      },
      forecast: this.generateForecast(),
      alerts: this.generateWeatherAlerts(temperature),
      timestamp: now
    }

    this.emit('weather-update', weatherData)
  }

  // Generate air quality data for Visakhapatnam
  private generateAirQualityData() {
    const hour = new Date().getHours()
    
    // Simulate AQI variations (Vizag being coastal has generally better air quality)
    let aqi = this.airQuality
    
    // Morning rush hour pollution
    if (hour >= 7 && hour <= 9) {
      aqi += 15 + Math.random() * 15
    }
    
    // Evening rush hour pollution
    if (hour >= 17 && hour <= 19) {
      aqi += 20 + Math.random() * 20
    }
    
    // Industrial activity during day
    if (hour >= 9 && hour <= 17) {
      aqi += 10 + Math.random() * 10
    }
    
    // Coastal breeze improvement
    aqi -= 5 + Math.random() * 5
    
    aqi = Math.max(15, Math.min(300, aqi + (Math.random() - 0.5) * 10))
    this.airQuality = aqi

    const level = this.getAQILevel(aqi)
    
    const airQualityData: AirQualityData = {
      aqi: Math.round(aqi),
      level,
      pollutants: {
        pm25: aqi * 0.6 + Math.random() * 10,
        pm10: aqi * 0.8 + Math.random() * 15,
        no2: aqi * 0.4 + Math.random() * 5,
        so2: aqi * 0.3 + Math.random() * 5,
        co: aqi * 0.2 + Math.random() * 2,
        o3: aqi * 0.5 + Math.random() * 8
      },
      healthRecommendations: this.getHealthRecommendations(level),
      timestamp: new Date()
    }

    this.emit('air-quality-update', airQualityData)
  }

  // Generate smart device updates
  private generateDeviceUpdates() {
    const devices: SmartDevice[] = [
      {
        id: 'thermostat-001',
        name: 'Smart Thermostat',
        type: 'thermostat',
        location: 'Living Room',
        status: 'online',
        currentPower: 450 + Math.random() * 100,
        isControllable: true,
        capabilities: [
          {
            type: 'temperature',
            currentValue: 22 + (Math.random() - 0.5) * 2,
            range: { min: 16, max: 30 },
            unit: '°C'
          }
        ],
        settings: {
          targetTemp: 22,
          mode: 'auto',
          schedules: []
        },
        energyImpact: {
          estimatedSavings: 2.5,
          co2Reduction: 1.2,
          costSavings: 16.25
        }
      },
      {
        id: 'lights-001',
        name: 'Smart LED Lights',
        type: 'lights',
        location: 'Multiple Rooms',
        status: 'online',
        currentPower: 120 + Math.random() * 50,
        isControllable: true,
        capabilities: [
          {
            type: 'brightness',
            currentValue: 70 + Math.random() * 20,
            range: { min: 0, max: 100 },
            unit: '%'
          }
        ],
        settings: {
          brightness: 80,
          schedules: []
        },
        energyImpact: {
          estimatedSavings: 1.8,
          co2Reduction: 0.9,
          costSavings: 11.70
        }
      },
      {
        id: 'plugs-001',
        name: 'Smart Plugs',
        type: 'plugs',
        location: 'Various',
        status: 'online',
        currentPower: 340 + Math.random() * 80,
        isControllable: true,
        capabilities: [
          {
            type: 'power_control',
            currentValue: Math.random() > 0.3 ? 1 : 0,
            range: { min: 0, max: 1 },
            unit: 'on/off'
          }
        ],
        settings: {
          autoShutoff: true,
          schedules: []
        },
        energyImpact: {
          estimatedSavings: 3.2,
          co2Reduction: 1.6,
          costSavings: 20.80
        }
      }
    ]

    devices.forEach(device => {
      this.emit('device-update', device)
    })
  }

  // Helper methods
  private getSeasonalMultiplier(): number {
    const month = new Date().getMonth()
    
    // Summer months (March-June) higher AC usage
    if (month >= 2 && month <= 5) return 1.3
    
    // Monsoon months (July-September) moderate usage
    if (month >= 6 && month <= 8) return 1.1
    
    // Winter months (December-February) lower usage
    if (month >= 11 || month <= 1) return 0.9
    
    // Post-monsoon (October-November) moderate usage
    return 1.0
  }

  private calculateEfficiency(consumption: number, hour: number): number {
    const optimal = this.baseConsumption * this.getSeasonalMultiplier()
    const efficiency = Math.max(0, Math.min(100, 100 - ((consumption - optimal) / optimal) * 100))
    
    // Add time-based efficiency bonus for off-peak hours
    if (hour >= 2 && hour <= 6) return Math.min(100, efficiency + 10)
    if (hour >= 10 && hour <= 16) return Math.min(100, efficiency + 5)
    
    return efficiency
  }

  private getWeatherCondition(temp: number, humidity: number) {
    if (temp > 35 && humidity < 50) {
      return { condition: 'hot', icon: '☀️' }
    } else if (temp > 30 && humidity > 80) {
      return { condition: 'humid', icon: '🌡️' }
    } else if (humidity > 85) {
      return { condition: 'rainy', icon: '🌧️' }
    } else if (temp < 20) {
      return { condition: 'cool', icon: '🌤️' }
    } else {
      return { condition: 'pleasant', icon: '☀️' }
    }
  }

  private getAQILevel(aqi: number): AirQualityData['level'] {
    if (aqi <= 50) return 'good'
    if (aqi <= 100) return 'moderate'
    if (aqi <= 150) return 'unhealthy_sensitive'
    if (aqi <= 200) return 'unhealthy'
    if (aqi <= 300) return 'very_unhealthy'
    return 'hazardous'
  }

  private getHealthRecommendations(level: AirQualityData['level']): string[] {
    const recommendations = {
      good: ['Perfect air quality! Great for outdoor activities.'],
      moderate: ['Air quality is acceptable for most people.'],
      unhealthy_sensitive: ['Sensitive individuals should limit outdoor activities.'],
      unhealthy: ['Everyone should limit prolonged outdoor activities.'],
      very_unhealthy: ['Avoid outdoor activities. Keep windows closed.'],
      hazardous: ['Stay indoors. Use air purifiers if available.']
    }
    return recommendations[level] || ['Monitor air quality levels.']
  }

  private generateForecast() {
    const forecast = []
    for (let i = 1; i <= 5; i++) {
      const date = new Date()
      date.setDate(date.getDate() + i)
      
      forecast.push({
        date,
        high: this.weatherTemp + Math.random() * 4,
        low: this.weatherTemp - 5 - Math.random() * 3,
        condition: 'partly_cloudy',
        icon: '⛅',
        precipitation: Math.random() * 20,
        humidity: this.humidity + (Math.random() - 0.5) * 10,
        windSpeed: 8 + Math.random() * 8
      })
    }
    return forecast
  }

  private generateWeatherAlerts(temp: number) {
    const alerts = []
    
    if (temp > 38) {
      alerts.push({
        id: 'heat-warning',
        type: 'heatwave' as const,
        severity: 'high' as const,
        title: 'Heat Wave Warning',
        description: 'Extremely high temperatures expected. Stay hydrated and avoid outdoor activities during peak hours.',
        startTime: new Date(),
        endTime: new Date(Date.now() + 24 * 60 * 60 * 1000),
        recommendations: [
          'Increase AC usage moderately',
          'Use fans to circulate air',
          'Stay hydrated',
          'Avoid outdoor activities 10 AM - 4 PM'
        ]
      })
    }
    
    return alerts
  }

  // Public methods for manual data requests
  async getHistoricalData(deviceId: string, hours: number = 24) {
    const data = []
    const now = new Date()
    
    for (let i = hours; i >= 0; i--) {
      const timestamp = new Date(now.getTime() - i * 60 * 60 * 1000)
      const hour = timestamp.getHours()
      
      let consumption = this.baseConsumption
      if (hour >= 6 && hour <= 9) consumption += 600
      if (hour >= 18 && hour <= 22) consumption += 800
      if (hour >= 23 || hour <= 5) consumption -= 400
      
      consumption += (Math.random() - 0.5) * 200
      
      data.push({
        timestamp,
        powerConsumption: Math.max(200, consumption),
        efficiency: this.calculateEfficiency(consumption, hour),
        cost: (consumption / 1000) * 6.5
      })
    }
    
    return data
  }

  // Simulate energy-saving actions
  simulateEnergyAction(action: string, deviceId?: string) {
    console.log(`🔋 Simulating energy action: ${action}`)
    
    switch (action) {
      case 'reduce_thermostat':
        this.baseConsumption -= 150
        this.emit('energy-action', { action, impact: -150, device: deviceId })
        break
      case 'turn_off_lights':
        this.baseConsumption -= 80
        this.emit('energy-action', { action, impact: -80, device: deviceId })
        break
      case 'optimize_devices':
        this.baseConsumption -= 200
        this.emit('energy-action', { action, impact: -200, device: deviceId })
        break
      case 'enable_eco_mode':
        this.baseConsumption *= 0.9
        this.emit('energy-action', { action, impact: this.baseConsumption * -0.1, device: deviceId })
        break
    }

    // Reset to normal after some time
    setTimeout(() => {
      this.baseConsumption = 2500
    }, 30000)
  }
}

// Global simulation engine instance
export const dataSimulation = new DataSimulationEngine()