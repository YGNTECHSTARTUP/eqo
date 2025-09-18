// Simple database inspection
const { PrismaClient } = require('@prisma/client')

const prisma = new PrismaClient()

async function inspectDatabase() {
  try {
    console.log('🔍 Database Content Overview\n')
    
    // Users with game profiles
    const users = await prisma.user.findMany({
      include: {
        gameProfile: true
      }
    })
    
    console.log('👥 USERS:')
    for (let i = 0; i < users.length; i++) {
      const user = users[i]
      console.log(`${i + 1}. ${user.email} (@${user.username})`)
      console.log(`   Name: ${user.firstName || ''} ${user.lastName || ''}`)
      console.log(`   Level: ${user.gameProfile?.level || 1} | XP: ${user.gameProfile?.xp || 0}`)
      console.log(`   Title: ${user.gameProfile?.title || 'Eco Beginner'}`)
      console.log(`   Created: ${user.createdAt.toDateString()}`)
      console.log('')
    }
    
    // Achievements
    const achievements = await prisma.achievement.findMany({
      orderBy: { name: 'asc' }
    })
    
    console.log('🏆 ACHIEVEMENTS:')
    achievements.forEach((achievement, i) => {
      console.log(`${i + 1}. ${achievement.name} (${achievement.rarity})`)
      console.log(`   ${achievement.description}`)
      console.log(`   Icon: ${achievement.icon} | Rewards: ${achievement.xpReward} XP`)
      console.log('')
    })
    
    // Smart Devices
    const devices = await prisma.smartDevice.findMany({
      include: {
        user: { select: { username: true, email: true } }
      }
    })
    
    console.log('🏠 SMART DEVICES:')
    devices.forEach((device, i) => {
      console.log(`${i + 1}. ${device.name} (${device.type})`)
      console.log(`   Owner: ${device.user.email}`)
      console.log(`   ${device.brand} ${device.model} in ${device.room}`)
      console.log(`   Status: ${device.isOnline ? '🟢 Online' : '🔴 Offline'}`)
      console.log(`   Power: ${device.powerConsumption}W | Efficiency: ${device.energyEfficiency}%`)
      console.log('')
    })
    
    // Quests
    const quests = await prisma.quest.findMany({
      include: {
        user: { select: { username: true } }
      }
    })
    
    if (quests.length > 0) {
      console.log('⚔️ QUESTS:')
      quests.forEach((quest, i) => {
        console.log(`${i + 1}. ${quest.title} (${quest.difficulty})`)
        console.log(`   Owner: ${quest.user.username}`)
        console.log(`   Status: ${quest.status} | Progress: ${quest.progressPercentage}%`)
        console.log(`   Type: ${quest.type} | Category: ${quest.category}`)
        console.log(`   Rewards: ${quest.xpReward} XP, ${quest.pointsReward} points`)
        console.log('')
      })
    } else {
      console.log('⚔️ QUESTS: None created yet')
    }
    
    console.log('✅ Database inspection complete!')
    
  } catch (error) {
    console.error('❌ Error:', error.message)
  } finally {
    await prisma.$disconnect()
  }
}

inspectDatabase()