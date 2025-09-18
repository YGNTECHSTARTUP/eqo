// Database checker and seeder script
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

// Simple database connection check
async function checkDatabaseConnection() {
  try {
    await prisma.$queryRaw`SELECT 1`
    console.log('✅ Database connection successful')
    return true
  } catch (error) {
    console.error('❌ Database connection failed:', error)
    return false
  }
}

async function checkDatabase() {
  try {
    console.log('🔍 Checking database connection...')
    const isConnected = await checkDatabaseConnection()
    
    if (!isConnected) {
      console.error('❌ Database connection failed!')
      return
    }

    console.log('📊 Checking existing data...')
    
    // Check users
    const userCount = await prisma.user.count()
    console.log(`👥 Users in database: ${userCount}`)
    
    // Check achievements
    const achievementCount = await prisma.achievement.count()
    console.log(`🏆 Achievements in database: ${achievementCount}`)
    
    // Check devices
    const deviceCount = await prisma.smartDevice.count()
    console.log(`🏠 Smart devices in database: ${deviceCount}`)
    
    // Check quests
    const questCount = await prisma.quest.count()
    console.log(`⚔️ Quests in database: ${questCount}`)
    
    if (userCount === 0 || achievementCount === 0) {
      console.log('\n🌱 Database appears empty, needs seeding!')
      console.log('Please run: npm run seed')
    } else {
      console.log('\n✅ Database already contains data!')
      
      // Show sample user info
      const sampleUser = await prisma.user.findFirst({
        include: {
          gameProfile: true
        }
      })
      
      if (sampleUser) {
        console.log(`\n👤 Sample user: ${sampleUser.email}`)
        console.log(`   Level: ${sampleUser.gameProfile?.level || 1}`)
        console.log(`   XP: ${sampleUser.gameProfile?.xp || 0}`)
      }
    }
    
  } catch (error) {
    console.error('❌ Error checking database:', error)
  } finally {
    await prisma.$disconnect()
  }
}

checkDatabase()