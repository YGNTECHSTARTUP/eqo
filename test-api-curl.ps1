# EcoQuest RPG API Testing with curl
$baseUrl = "http://localhost:3000/api"
$authToken = ""
$testCount = 0
$passCount = 0

function Test-Api {
    param(
        [string]$Name,
        [string]$Method = "GET", 
        [string]$Endpoint,
        [string]$Data = "",
        [bool]$Auth = $false
    )
    
    $script:testCount++
    Write-Host "`n🧪 $script:testCount. Testing: $Name" -ForegroundColor Cyan
    
    $url = "$baseUrl$Endpoint"
    $headers = @("-H", "Content-Type: application/json")
    
    if ($Auth -and $script:authToken) {
        $headers += @("-H", "Authorization: Bearer $script:authToken")
    }
    
    $curlArgs = @("-s", "-w", "`n%{http_code}", "-X", $Method) + $headers
    
    if ($Data -and $Method -ne "GET") {
        $curlArgs += @("-d", $Data)
    }
    
    $curlArgs += $url
    
    try {
        $response = & curl @curlArgs
        $lines = $response -split "`n"
        $statusCode = $lines[-1]
        $body = ($lines[0..($lines.Length-2)] -join "`n")
        
        Write-Host "   URL: $Method $url" -ForegroundColor Gray
        
        if ($statusCode -match "^[23]\d\d$") {
            Write-Host "   ✅ Status: $statusCode" -ForegroundColor Green
            $script:passCount++
            
            # Try to extract auth token
            if ($body -match '"accessToken":"([^"]+)"') {
                $script:authToken = $matches[1]
                Write-Host "   🔐 Auth token captured" -ForegroundColor Yellow
            }
            
            # Show response data (first 200 chars)
            if ($body.Length -gt 0) {
                $preview = if ($body.Length -gt 200) { $body.Substring(0, 200) + "..." } else { $body }
                Write-Host "   📄 Response: $preview" -ForegroundColor White
            }
            
            return @{ Success = $true; StatusCode = $statusCode; Body = $body }
        } else {
            Write-Host "   ❌ Status: $statusCode" -ForegroundColor Red
            if ($body) {
                Write-Host "   Error: $body" -ForegroundColor Red
            }
            return @{ Success = $false; StatusCode = $statusCode; Body = $body }
        }
    }
    catch {
        Write-Host "   ❌ Error: $($_.Exception.Message)" -ForegroundColor Red
        return @{ Success = $false; Error = $_.Exception.Message }
    }
}

Write-Host "🚀 EcoQuest RPG API Testing" -ForegroundColor Green
Write-Host "Base URL: $baseUrl" -ForegroundColor Gray

# Test server availability
Write-Host "`n🔍 Checking server availability..." -ForegroundColor Yellow
try {
    $ping = Invoke-WebRequest -Uri "http://localhost:3000" -UseBasicParsing -TimeoutSec 5
    Write-Host "✅ Server is running" -ForegroundColor Green
} catch {
    Write-Host "❌ Server not available. Please start with 'npm run dev'" -ForegroundColor Red
    exit 1
}

# 1. Authentication Tests
Write-Host "`n🔐 AUTHENTICATION ENDPOINTS" -ForegroundColor Yellow

# Register new user  
$timestamp = Get-Date -Format "yyyyMMddHHmmss"
$userData = @{
    email = "test$timestamp@test.com"
    username = "test$timestamp"
    password = "Test123!"
    firstName = "Test"
    lastName = "User"
} | ConvertTo-Json

Test-Api -Name "User Registration" -Method "POST" -Endpoint "/auth/register" -Data $userData

# Login demo user
$loginData = @{
    email = "demo@ecoquest.com"
    password = "demo123"
} | ConvertTo-Json

Test-Api -Name "Demo User Login" -Method "POST" -Endpoint "/auth/login" -Data $loginData

# Get current user info
Test-Api -Name "Get Current User Info" -Method "GET" -Endpoint "/auth/me" -Auth $true

# 2. Dashboard Tests
Write-Host "`n📊 DASHBOARD ENDPOINTS" -ForegroundColor Yellow
Test-Api -Name "Dashboard Overview" -Method "GET" -Endpoint "/dashboard" -Auth $true

# 3. Device Tests
Write-Host "`n🏠 DEVICE ENDPOINTS" -ForegroundColor Yellow

Test-Api -Name "Get All Devices" -Method "GET" -Endpoint "/devices" -Auth $true

$deviceData = @{
    name = "Test Smart Bulb"
    type = "light"
    brand = "TestBrand" 
    model = "TB-100"
    room = "Test Room"
    powerConsumption = 12.0
    energyEfficiency = 85.5
    platform = "test"
    platformData = @{
        deviceId = "test_bulb_001"
        isOn = $false
    }
} | ConvertTo-Json

$deviceResult = Test-Api -Name "Create New Device" -Method "POST" -Endpoint "/devices" -Data $deviceData -Auth $true

# Extract device ID from response for further tests
$deviceId = $null
if ($deviceResult.Success -and $deviceResult.Body) {
    try {
        $deviceObj = $deviceResult.Body | ConvertFrom-Json
        if ($deviceObj.id) {
            $deviceId = $deviceObj.id
            Write-Host "   📝 Device ID captured: $deviceId" -ForegroundColor Gray
        }
    } catch {
        # Continue without device ID if parsing fails
    }
}

if ($deviceId) {
    Test-Api -Name "Get Device by ID" -Method "GET" -Endpoint "/devices/$deviceId" -Auth $true
    
    $updateData = @{
        name = "Updated Test Bulb"
        powerConsumption = 10.0
    } | ConvertTo-Json
    
    Test-Api -Name "Update Device" -Method "PUT" -Endpoint "/devices/$deviceId" -Data $updateData -Auth $true
    
    $controlData = @{
        action = "toggle"
        parameters = @{ brightness = 75 }
    } | ConvertTo-Json
    
    Test-Api -Name "Control Device" -Method "POST" -Endpoint "/devices/$deviceId/control" -Data $controlData -Auth $true
    
    Test-Api -Name "Device Energy Data" -Method "GET" -Endpoint "/devices/$deviceId/energy" -Auth $true
}

# 4. Energy Tests
Write-Host "`n⚡ ENERGY ENDPOINTS" -ForegroundColor Yellow
Test-Api -Name "Energy Overview" -Method "GET" -Endpoint "/energy" -Auth $true

# 5. Quest Tests
Write-Host "`n🎯 QUEST ENDPOINTS" -ForegroundColor Yellow

Test-Api -Name "Get All Quests" -Method "GET" -Endpoint "/quests" -Auth $true

$questData = @{
    title = "Test Energy Saving Quest"
    description = "Turn off unused lights for 2 hours"
    category = "energy_saving"
    difficulty = "easy"
    xpReward = 100
    pointsReward = 50
    requirements = @{
        energySaving = 5.0
        duration = 2
    }
    expiresAt = (Get-Date).AddDays(7).ToString("yyyy-MM-ddTHH:mm:ssZ")
} | ConvertTo-Json

$questResult = Test-Api -Name "Create New Quest" -Method "POST" -Endpoint "/quests" -Data $questData -Auth $true

# Extract quest ID for further tests
$questId = $null
if ($questResult.Success -and $questResult.Body) {
    try {
        $questObj = $questResult.Body | ConvertFrom-Json
        if ($questObj.id) {
            $questId = $questObj.id
            Write-Host "   📝 Quest ID captured: $questId" -ForegroundColor Gray
        }
    } catch {
        # Continue without quest ID if parsing fails
    }
}

if ($questId) {
    Test-Api -Name "Get Quest by ID" -Method "GET" -Endpoint "/quests/$questId" -Auth $true
    
    $completeData = @{
        completionData = @{
            energySaved = 7.5
            timeSpent = 120
        }
    } | ConvertTo-Json
    
    Test-Api -Name "Complete Quest" -Method "POST" -Endpoint "/quests/$questId/complete" -Data $completeData -Auth $true
}

# 6. Achievement Tests  
Write-Host "`n🏆 ACHIEVEMENT ENDPOINTS" -ForegroundColor Yellow
Test-Api -Name "Get All Achievements" -Method "GET" -Endpoint "/achievements" -Auth $true

# 7. Logout
Write-Host "`n🚪 LOGOUT" -ForegroundColor Yellow
Test-Api -Name "User Logout" -Method "POST" -Endpoint "/auth/logout" -Auth $true

# Summary
Write-Host "`n" + "="*50 -ForegroundColor Green
Write-Host "📋 API TEST SUMMARY" -ForegroundColor Green  
Write-Host "="*50 -ForegroundColor Green

$failCount = $testCount - $passCount
$successRate = if ($testCount -gt 0) { [math]::Round(($passCount / $testCount) * 100, 1) } else { 0 }

Write-Host "`n📊 Results:" -ForegroundColor Yellow
Write-Host "   Total Tests: $testCount" -ForegroundColor White
Write-Host "   Passed: $passCount" -ForegroundColor Green
Write-Host "   Failed: $failCount" -ForegroundColor Red  
Write-Host "   Success Rate: $successRate%" -ForegroundColor Cyan

Write-Host "`n🕐 Completed: $(Get-Date)" -ForegroundColor Gray

if ($failCount -eq 0) {
    Write-Host "`n🎉 All tests passed! API is fully functional." -ForegroundColor Green
} else {
    Write-Host "`n⚠️  $failCount test(s) failed. Review the output above." -ForegroundColor Yellow
}

Write-Host "="*50 -ForegroundColor Green