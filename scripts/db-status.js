// Simple database status checker
const { PrismaClient } = require('@prisma/client')

const prisma = new PrismaClient()

async function checkDatabaseStatus() {
  try {
    console.log('🔍 Checking database status...')
    
    // Test connection
    await prisma.$queryRaw`SELECT 1`
    console.log('✅ Database connection successful')
    
    // Check data counts
    const userCount = await prisma.user.count()
    const achievementCount = await prisma.achievement.count()
    const deviceCount = await prisma.smartDevice.count()
    const questCount = await prisma.quest.count()
    
    console.log('\n📊 Database Status:')
    console.log(`👥 Users: ${userCount}`)
    console.log(`🏆 Achievements: ${achievementCount}`)
    console.log(`🏠 Smart devices: ${deviceCount}`)
    console.log(`⚔️ Quests: ${questCount}`)
    
    if (userCount === 0 && achievementCount === 0) {
      console.log('\n🌱 Database is empty - needs seeding!')
      console.log('Run: npm run seed')
    } else {
      console.log('\n✅ Database has data!')
      
      // Show first user
      const firstUser = await prisma.user.findFirst({
        include: { gameProfile: true }
      })
      if (firstUser) {
        console.log(`\n👤 First user: ${firstUser.email}`)
        console.log(`   Username: ${firstUser.username}`)
        console.log(`   Level: ${firstUser.gameProfile?.level || 1}`)
      }
    }
    
  } catch (error) {
    console.error('❌ Database error:', error.message)
  } finally {
    await prisma.$disconnect()
  }
}

checkDatabaseStatus()