// Detailed database inspection
const { PrismaClient } = require('@prisma/client')

const prisma = new PrismaClient()

async function inspectDatabase() {
  try {
    console.log('🔍 Detailed Database Inspection\n')
    
    // Users
    const users = await prisma.user.findMany({
      include: {
        gameProfile: true,
        _count: {
          quests: true,
          userAchievements: true
        }
      }
    })
    
    console.log('👥 USERS:')
    users.forEach((user, i) => {
      console.log(`${i + 1}. ${user.email} (@${user.username})`)
      console.log(`   Level: ${user.gameProfile?.level || 1} | XP: ${user.gameProfile?.xp || 0}`)
      console.log(`   Title: ${user.gameProfile?.title || 'None'}`)
      console.log(`   Quests: ${user._count.quests}`)
      console.log(`   Achievements: ${user._count.userAchievements}`)
      console.log('')
    })
    
    // Achievements
    const achievements = await prisma.achievement.findMany()
    console.log('🏆 ACHIEVEMENTS:')
    achievements.forEach((achievement, i) => {
      console.log(`${i + 1}. ${achievement.name} (${achievement.rarity})`)
      console.log(`   ${achievement.description}`)
      console.log(`   Rewards: ${achievement.xpReward} XP, ${achievement.pointsReward} points`)
      console.log('')
    })
    
    // Smart Devices
    const devices = await prisma.smartDevice.findMany({
      include: {
        user: { select: { username: true } }
      }
    })
    console.log('🏠 SMART DEVICES:')
    devices.forEach((device, i) => {
      console.log(`${i + 1}. ${device.name} (${device.type})`)
      console.log(`   Owner: ${device.user.username}`)
      console.log(`   Brand: ${device.brand} ${device.model}`)
      console.log(`   Room: ${device.room} | Online: ${device.isOnline ? '✅' : '❌'}`)
      console.log(`   Power: ${device.powerConsumption}W | Efficiency: ${device.energyEfficiency}%`)
      console.log('')
    })
    
    // Quests
    const quests = await prisma.quest.findMany({
      include: {
        user: { select: { username: true } },
        objectives: true
      }
    })
    console.log('⚔️ QUESTS:')
    quests.forEach((quest, i) => {
      console.log(`${i + 1}. ${quest.title} (${quest.difficulty})`)
      console.log(`   Owner: ${quest.user.username} | Status: ${quest.status}`)
      console.log(`   Progress: ${quest.progressPercentage}%`)
      console.log(`   Rewards: ${quest.xpReward} XP, ${quest.pointsReward} points`)
      console.log(`   Objectives: ${quest.objectives.length}`)
      console.log('')
    })
    
    console.log('✅ Database inspection complete!')
    
  } catch (error) {
    console.error('❌ Error:', error.message)
  } finally {
    await prisma.$disconnect()
  }
}

inspectDatabase()