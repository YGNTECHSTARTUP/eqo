import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// Utility functions for EcoQuest RPG

export function formatNumber(num: number, decimals: number = 1): string {
  if (num >= 1000000) {
    return (num / 1000000).toFixed(decimals) + 'M'
  }
  if (num >= 1000) {
    return (num / 1000).toFixed(decimals) + 'K'
  }
  return num.toFixed(decimals)
}

export function formatEnergy(kwh: number): string {
  return `${kwh.toFixed(2)} kWh`
}

export function formatCurrency(amount: number, currency: string = '$'): string {
  return `${currency}${amount.toFixed(2)}`
}

export function formatPercentage(value: number): string {
  return `${Math.round(value)}%`
}

export function calculateLevel(xp: number): { level: number; currentXP: number; xpToNext: number } {
  // XP required for each level increases exponentially
  const baseXP = 1000
  const multiplier = 1.5
  
  let level = 1
  let totalXPForLevel = 0
  
  while (xp >= totalXPForLevel + (baseXP * Math.pow(multiplier, level - 1))) {
    totalXPForLevel += baseXP * Math.pow(multiplier, level - 1)
    level++
  }
  
  const currentLevelXP = xp - totalXPForLevel
  const xpForNextLevel = baseXP * Math.pow(multiplier, level - 1)
  
  return {
    level,
    currentXP: currentLevelXP,
    xpToNext: xpForNextLevel - currentLevelXP
  }
}

export function getRarityColor(rarity: 'common' | 'rare' | 'epic' | 'legendary'): string {
  const colors = {
    common: 'text-gray-600',
    rare: 'text-blue-500',
    epic: 'text-purple-500',
    legendary: 'text-yellow-500'
  }
  return colors[rarity]
}

export function getEnergyColor(efficiency: number): string {
  if (efficiency >= 80) return 'text-green-500'
  if (efficiency >= 60) return 'text-yellow-500'
  return 'text-red-500'
}

export function generateId(): string {
  return Math.random().toString(36).substr(2, 9)
}

export function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms))
}

export function debounce<T extends (...args: any[]) => any>(
  func: T,
  delay: number
): (...args: Parameters<T>) => void {
  let timeoutId: NodeJS.Timeout
  return (...args: Parameters<T>) => {
    clearTimeout(timeoutId)
    timeoutId = setTimeout(() => func(...args), delay)
  }
}

export function formatTimeRemaining(ms: number): string {
  const days = Math.floor(ms / (1000 * 60 * 60 * 24))
  const hours = Math.floor((ms % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60))
  const minutes = Math.floor((ms % (1000 * 60 * 60)) / (1000 * 60))
  
  if (days > 0) return `${days}d ${hours}h`
  if (hours > 0) return `${hours}h ${minutes}m`
  return `${minutes}m`
}

export function interpolateColor(color1: string, color2: string, factor: number): string {
  // Simple color interpolation for animations
  // This is a simplified version - in a real app you might want to use a proper color library
  return factor < 0.5 ? color1 : color2
}

export function getAvatarTypeInfo(type: 'eco_warrior' | 'tech_wizard' | 'green_guardian' | 'energy_sage') {
  const info = {
    eco_warrior: {
      name: 'Eco Warrior',
      description: 'A fierce defender of the environment with unmatched energy mastery',
      primaryStat: 'energyMastery',
      color: 'bg-green-500',
      icon: '🌱',
      specialAbility: 'Energy Sense - Can detect energy waste instantly'
    },
    tech_wizard: {
      name: 'Tech Wizard',
      description: 'Master of smart technology and automation systems',
      primaryStat: 'techSavvy',
      color: 'bg-blue-500',
      icon: '🔧',
      specialAbility: 'Device Control - Can optimize multiple devices simultaneously'
    },
    green_guardian: {
      name: 'Green Guardian',
      description: 'Nature\'s protector with deep understanding of environmental systems',
      primaryStat: 'greenThumb',
      color: 'bg-emerald-500',
      icon: '🌿',
      specialAbility: 'Nature\'s Wisdom - Weather-adaptive energy strategies'
    },
    energy_sage: {
      name: 'Energy Sage',
      description: 'Wise leader who inspires others to join the sustainability movement',
      primaryStat: 'leadership',
      color: 'bg-yellow-500',
      icon: '⚡',
      specialAbility: 'Inspiration - Boosts community quest rewards'
    }
  }
  
  return info[type]
}