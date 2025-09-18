# EcoQuest RPG - API Testing Script
param(
    [string]$BaseUrl = "http://localhost:3000/api"
)

$authToken = $null
$testResults = @()

function Test-ApiEndpoint {
    param(
        [string]$Name,
        [string]$Method = "GET",
        [string]$Endpoint,
        [object]$Body = $null,
        [bool]$RequireAuth = $false
    )
    
    Write-Host "`n🧪 Testing: $Name" -ForegroundColor Cyan
    
    $headers = @{ "Content-Type" = "application/json" }
    if ($RequireAuth -and $script:authToken) {
        $headers["Authorization"] = "Bearer $($script:authToken)"
    }
    
    $uri = "$BaseUrl$Endpoint"
    Write-Host "   $Method $uri" -ForegroundColor Gray
    
    try {
        $params = @{
            Uri = $uri
            Method = $Method
            Headers = $headers
            UseBasicParsing = $true
        }
        
        if ($Body -and $Method -ne "GET") {
            $params.Body = ($Body | ConvertTo-Json -Depth 10)
        }
        
        $response = Invoke-WebRequest @params
        $data = $response.Content | ConvertFrom-Json -ErrorAction SilentlyContinue
        
        Write-Host "   ✅ Status: $($response.StatusCode)" -ForegroundColor Green
        
        # Store auth tokens if available
        if ($data.tokens) {
            $script:authToken = $data.tokens.accessToken
            Write-Host "   🔐 Auth token stored" -ForegroundColor Yellow
        }
        
        $script:testResults += @{ Name = $Name; Success = $true; StatusCode = $response.StatusCode }
        return @{ Success = $true; Data = $data; StatusCode = $response.StatusCode }
    }
    catch {
        $statusCode = 0
        if ($_.Exception.Response) {
            $statusCode = [int]$_.Exception.Response.StatusCode
        }
        
        Write-Host "   ❌ Failed: $($_.Exception.Message)" -ForegroundColor Red
        if ($statusCode -gt 0) {
            Write-Host "   Status Code: $statusCode" -ForegroundColor Red
        }
        
        $script:testResults += @{ Name = $Name; Success = $false; StatusCode = $statusCode }
        return @{ Success = $false; Error = $_.Exception.Message; StatusCode = $statusCode }
    }
}

Write-Host "🚀 EcoQuest RPG API Testing" -ForegroundColor Green
Write-Host "Base URL: $BaseUrl" -ForegroundColor Gray
Write-Host "Time: $(Get-Date)" -ForegroundColor Gray

# 1. Authentication Tests
Write-Host "`n🔐 AUTHENTICATION TESTS" -ForegroundColor Yellow

# Register new user
$timestamp = Get-Date -Format "yyyyMMddHHmmss"
$newUser = @{
    email = "test.$timestamp@ecoquest.com"
    username = "testuser$timestamp"
    password = "TestPass123!"
    firstName = "Test"
    lastName = "User"
}
Test-ApiEndpoint -Name "User Registration" -Method "POST" -Endpoint "/auth/register" -Body $newUser

# Login with demo user
$loginData = @{
    email = "demo@ecoquest.com"
    password = "demo123"
}
Test-ApiEndpoint -Name "Demo User Login" -Method "POST" -Endpoint "/auth/login" -Body $loginData

# Get current user
Test-ApiEndpoint -Name "Get Current User" -Method "GET" -Endpoint "/auth/me" -RequireAuth $true

# 2. Dashboard Tests  
Write-Host "`n📊 DASHBOARD TESTS" -ForegroundColor Yellow
Test-ApiEndpoint -Name "Dashboard Data" -Method "GET" -Endpoint "/dashboard" -RequireAuth $true

# 3. Device Tests
Write-Host "`n🏠 DEVICE TESTS" -ForegroundColor Yellow
Test-ApiEndpoint -Name "Get All Devices" -Method "GET" -Endpoint "/devices" -RequireAuth $true

$newDevice = @{
    name = "Test Light Bulb"
    type = "light"
    brand = "TestBrand"
    model = "TL-001"
    room = "Test Room"
    powerConsumption = 12.5
    energyEfficiency = 88.5
    platform = "test"
    platformData = @{
        deviceId = "test_light_001"
        isOn = $false
    }
}
$deviceResult = Test-ApiEndpoint -Name "Create Device" -Method "POST" -Endpoint "/devices" -Body $newDevice -RequireAuth $true

# Test device-specific endpoints if device was created
if ($deviceResult.Success -and $deviceResult.Data.id) {
    $deviceId = $deviceResult.Data.id
    Write-Host "   📝 Device ID: $deviceId" -ForegroundColor Gray
    
    Test-ApiEndpoint -Name "Get Device by ID" -Method "GET" -Endpoint "/devices/$deviceId" -RequireAuth $true
    
    $updateData = @{
        name = "Updated Test Light"
        powerConsumption = 10.0
    }
    Test-ApiEndpoint -Name "Update Device" -Method "PUT" -Endpoint "/devices/$deviceId" -Body $updateData -RequireAuth $true
    
    $controlData = @{
        action = "toggle"
        parameters = @{ brightness = 80 }
    }
    Test-ApiEndpoint -Name "Control Device" -Method "POST" -Endpoint "/devices/$deviceId/control" -Body $controlData -RequireAuth $true
    
    Test-ApiEndpoint -Name "Device Energy Data" -Method "GET" -Endpoint "/devices/$deviceId/energy" -RequireAuth $true
}

# 4. Energy Tests
Write-Host "`n⚡ ENERGY TESTS" -ForegroundColor Yellow
Test-ApiEndpoint -Name "Energy Overview" -Method "GET" -Endpoint "/energy" -RequireAuth $true

# 5. Quest Tests
Write-Host "`n🎯 QUEST TESTS" -ForegroundColor Yellow
Test-ApiEndpoint -Name "Get All Quests" -Method "GET" -Endpoint "/quests" -RequireAuth $true

$newQuest = @{
    title = "Test Energy Quest"
    description = "Save energy by turning off lights"
    category = "energy_saving"
    difficulty = "easy"
    xpReward = 100
    pointsReward = 50
    requirements = @{
        energySaving = 5.0
        duration = 12
    }
    expiresAt = (Get-Date).AddDays(3).ToString("yyyy-MM-ddTHH:mm:ssZ")
}
$questResult = Test-ApiEndpoint -Name "Create Quest" -Method "POST" -Endpoint "/quests" -Body $newQuest -RequireAuth $true

if ($questResult.Success -and $questResult.Data.id) {
    $questId = $questResult.Data.id
    Write-Host "   📝 Quest ID: $questId" -ForegroundColor Gray
    
    Test-ApiEndpoint -Name "Get Quest by ID" -Method "GET" -Endpoint "/quests/$questId" -RequireAuth $true
    
    $completionData = @{
        completionData = @{
            energySaved = 8.0
            timeSpent = 720
        }
    }
    Test-ApiEndpoint -Name "Complete Quest" -Method "POST" -Endpoint "/quests/$questId/complete" -Body $completionData -RequireAuth $true
}

# 6. Achievement Tests
Write-Host "`n🏆 ACHIEVEMENT TESTS" -ForegroundColor Yellow
Test-ApiEndpoint -Name "Get Achievements" -Method "GET" -Endpoint "/achievements" -RequireAuth $true

# 7. Logout Test
Write-Host "`n🚪 LOGOUT TEST" -ForegroundColor Yellow
Test-ApiEndpoint -Name "User Logout" -Method "POST" -Endpoint "/auth/logout" -RequireAuth $true

# Summary Report
Write-Host "`n" + "="*60 -ForegroundColor Green
Write-Host "📋 TEST SUMMARY REPORT" -ForegroundColor Green
Write-Host "="*60 -ForegroundColor Green

$totalTests = $testResults.Count
$passedTests = ($testResults | Where-Object { $_.Success }).Count
$failedTests = $totalTests - $passedTests
$successRate = if ($totalTests -gt 0) { [math]::Round(($passedTests / $totalTests) * 100, 1) } else { 0 }

Write-Host "`n📊 Statistics:" -ForegroundColor Yellow
Write-Host "   Total Tests: $totalTests" -ForegroundColor White
Write-Host "   Passed: $passedTests" -ForegroundColor Green  
Write-Host "   Failed: $failedTests" -ForegroundColor Red
Write-Host "   Success Rate: $successRate%" -ForegroundColor Cyan

Write-Host "`n📝 Test Results:" -ForegroundColor Yellow
foreach ($test in $testResults) {
    $icon = if ($test.Success) { "✅" } else { "❌" }
    $color = if ($test.Success) { "Green" } else { "Red" }
    Write-Host "   $icon $($test.Name) [$($test.StatusCode)]" -ForegroundColor $color
}

Write-Host "`n🕐 Completed: $(Get-Date)" -ForegroundColor Gray
Write-Host "="*60 -ForegroundColor Green

if ($failedTests -eq 0) {
    Write-Host "`n🎉 All tests passed! API is working correctly." -ForegroundColor Green
} else {
    Write-Host "`n⚠️  $failedTests test(s) failed. Check the output above for details." -ForegroundColor Yellow
}