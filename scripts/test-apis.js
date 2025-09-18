// Comprehensive API endpoint testing script
const axios = require('axios')

const BASE_URL = 'http://localhost:3000/api'
let authToken = null
let testUserId = null

// Test credentials from database
const TEST_EMAIL = 'demo@ecoquest.com'
const TEST_PASSWORD = 'demo123'

// Colors for console output
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m'
}

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`)
}

function logSuccess(message) {
  log(`✅ ${message}`, 'green')
}

function logError(message) {
  log(`❌ ${message}`, 'red')
}

function logInfo(message) {
  log(`ℹ️  ${message}`, 'blue')
}

function logWarning(message) {
  log(`⚠️  ${message}`, 'yellow')
}

// Test authentication endpoints
async function testAuthEndpoints() {
  log('\n🔐 TESTING AUTHENTICATION ENDPOINTS', 'cyan')
  
  try {
    // Test login
    logInfo('Testing login...')
    const loginResponse = await axios.post(`${BASE_URL}/auth/login`, {
      email: TEST_EMAIL,
      password: TEST_PASSWORD
    })
    
    if (loginResponse.data.success && loginResponse.data.data.tokens) {
      authToken = loginResponse.data.data.tokens.accessToken
      testUserId = loginResponse.data.data.user.id
      logSuccess(`Login successful - Token acquired`)
      logInfo(`User: ${loginResponse.data.data.user.email} (${loginResponse.data.data.user.username})`)
    } else {
      logError('Login response structure invalid')
      return false
    }
    
    // Test current user endpoint
    logInfo('Testing /auth/me...')
    const meResponse = await axios.get(`${BASE_URL}/auth/me`, {
      headers: { Authorization: `Bearer ${authToken}` }
    })
    
    if (meResponse.data.success && meResponse.data.data.user) {
      logSuccess('/auth/me endpoint working')
      logInfo(`Current user: ${meResponse.data.data.user.email}`)
    } else {
      logError('/auth/me endpoint failed')
    }
    
  } catch (error) {
    logError(`Auth test failed: ${error.response?.data?.error || error.message}`)
    return false
  }
  
  return true
}

// Test dashboard endpoint
async function testDashboardEndpoint() {
  log('\n📊 TESTING DASHBOARD ENDPOINT', 'cyan')
  
  try {
    logInfo('Testing /dashboard...')
    const response = await axios.get(`${BASE_URL}/dashboard`, {
      headers: { Authorization: `Bearer ${authToken}` }
    })
    
    if (response.data.success && response.data.data) {
      logSuccess('Dashboard endpoint working')
      const data = response.data.data
      
      // Verify data structure
      logInfo(`User Level: ${data.user?.profile?.level || 'N/A'}`)
      logInfo(`Quests: ${data.quests?.length || 0}`)
      logInfo(`Devices: ${data.devices?.length || 0}`)
      logInfo(`Achievements: ${data.achievements?.length || 0}`)
      logInfo(`Energy Data: ${data.energyData ? 'Present' : 'Missing'}`)
      logInfo(`Live Metrics: ${data.liveMetrics ? 'Present' : 'Missing'}`)
      
      // Check for critical data
      if (!data.user) logWarning('User data missing')
      if (!data.quests) logWarning('Quests data missing')
      if (!data.devices) logWarning('Devices data missing')
      
    } else {
      logError('Dashboard response structure invalid')
    }
    
  } catch (error) {
    logError(`Dashboard test failed: ${error.response?.data?.error || error.message}`)
    if (error.response?.status === 500) {
      logError('Server error - check application logs')
    }
  }
}

// Test quests endpoints
async function testQuestsEndpoints() {
  log('\n⚔️ TESTING QUESTS ENDPOINTS', 'cyan')
  
  try {
    // Test get quests
    logInfo('Testing GET /quests...')
    const response = await axios.get(`${BASE_URL}/quests`, {
      headers: { Authorization: `Bearer ${authToken}` }
    })
    
    if (response.data.success && response.data.data && response.data.data.quests) {
      const quests = response.data.data.quests
      logSuccess(`Quests endpoint working - ${quests.length} quests found`)
      logInfo(`Total: ${response.data.data.total}, Page: ${response.data.data.page}`)
      
      quests.forEach((quest, i) => {
        logInfo(`${i + 1}. ${quest.title} (${quest.status}) - ${quest.progressPercentage}%`)
      })
      
      // Test quest filtering
      if (quests.length > 0) {
        logInfo('Testing quest filtering...')
        const filterResponse = await axios.get(`${BASE_URL}/quests?status=active`, {
          headers: { Authorization: `Bearer ${authToken}` }
        })
        
        if (filterResponse.data.success) {
          const activeQuests = filterResponse.data.data.quests.length
          logSuccess(`Quest filtering working - ${activeQuests} active quests`)
        }
      }
      
    } else {
      logError('Quests response structure invalid')
    }
    
  } catch (error) {
    logError(`Quests test failed: ${error.response?.data?.error || error.message}`)
  }
}

// Test devices endpoints
async function testDevicesEndpoints() {
  log('\n🏠 TESTING DEVICES ENDPOINTS', 'cyan')
  
  try {
    // Test get devices
    logInfo('Testing GET /devices...')
    const response = await axios.get(`${BASE_URL}/devices`, {
      headers: { Authorization: `Bearer ${authToken}` }
    })
    
    if (response.data.success && response.data.data && response.data.data.devices) {
      const devices = response.data.data.devices
      logSuccess(`Devices endpoint working - ${devices.length} devices found`)
      logInfo(`Total: ${response.data.data.total}, Page: ${response.data.data.page}`)
      
      devices.forEach((device, i) => {
        const status = device.isOnline ? '🟢' : '🔴'
        logInfo(`${i + 1}. ${device.name} (${device.type}) ${status}`)
        logInfo(`   Power: ${device.powerConsumption}W | Efficiency: ${device.energyEfficiency}%`)
      })
      
    } else {
      logError('Devices response structure invalid')
    }
    
  } catch (error) {
    logError(`Devices test failed: ${error.response?.data?.error || error.message}`)
  }
}

// Test achievements endpoints
async function testAchievementsEndpoints() {
  log('\n🏆 TESTING ACHIEVEMENTS ENDPOINTS', 'cyan')
  
  try {
    // Test get user achievements
    logInfo('Testing GET /achievements...')
    const response = await axios.get(`${BASE_URL}/achievements`, {
      headers: { Authorization: `Bearer ${authToken}` }
    })
    
    if (response.data.success && response.data.data && response.data.data.achievements) {
      const achievements = response.data.data.achievements
      logSuccess(`Achievements endpoint working - ${achievements.length} achievements found`)
      
      const stats = response.data.data.stats
      logInfo(`Progress: ${stats.completed}/${stats.total} achievements completed (${stats.completionRate.toFixed(1)}%)`)
      logInfo(`XP Earned: ${stats.totalXpEarned}, Points Earned: ${stats.totalPointsEarned}`)
      
      achievements.slice(0, 3).forEach((achievement, i) => {
        const status = achievement.completed ? '✅' : '⏳'
        logInfo(`${i + 1}. ${achievement.achievement.name} ${status} - ${achievement.progress}%`)
      })
      
    } else {
      logError('Achievements response structure invalid')
    }
    
  } catch (error) {
    logError(`Achievements test failed: ${error.response?.data?.error || error.message}`)
  }
}

// Test energy data endpoints
async function testEnergyEndpoints() {
  log('\n⚡ TESTING ENERGY ENDPOINTS', 'cyan')
  
  try {
    // Test get energy data
    logInfo('Testing GET /energy...')
    const response = await axios.get(`${BASE_URL}/energy`, {
      headers: { Authorization: `Bearer ${authToken}` }
    })
    
    if (response.data.success && response.data.data) {
      logSuccess('Energy endpoint working')
      logInfo(`Current readings: ${response.data.data.readings?.length || 0}`)
      logInfo(`Metrics: ${response.data.data.metrics ? 'Present' : 'Missing'}`)
    } else {
      logError('Energy response structure invalid')
    }
    
  } catch (error) {
    if (error.response?.status === 404) {
      logWarning('Energy endpoint not found - may not be implemented yet')
    } else {
      logError(`Energy test failed: ${error.response?.data?.error || error.message}`)
    }
  }
}

// Test all endpoints
async function runAllTests() {
  log('🧪 STARTING COMPREHENSIVE API TESTING', 'magenta')
  log('=====================================', 'magenta')
  
  // Check if server is running
  try {
    await axios.get(`${BASE_URL.replace('/api', '')}`)
    logInfo('Server is running')
  } catch (error) {
    logError('Server is not running! Please start with: npm run dev')
    process.exit(1)
  }
  
  // Run tests in sequence
  const authSuccess = await testAuthEndpoints()
  
  if (authSuccess) {
    await testDashboardEndpoint()
    await testQuestsEndpoints()
    await testDevicesEndpoints()
    await testAchievementsEndpoints()
    await testEnergyEndpoints()
  } else {
    logError('Authentication failed - skipping other tests')
  }
  
  log('\n🏁 API TESTING COMPLETE', 'magenta')
  log('========================', 'magenta')
}

// Handle errors gracefully
process.on('unhandledRejection', (error) => {
  logError(`Unhandled error: ${error.message}`)
})

// Run the tests
runAllTests().catch((error) => {
  logError(`Test runner failed: ${error.message}`)
  process.exit(1)
})