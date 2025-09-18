# EcoQuest RPG - Comprehensive API Testing Script
# This script tests all API endpoints systematically

$baseUrl = "http://localhost:3000/api"
$authToken = $null
$refreshToken = $null

# Function to make HTTP requests with better error handling
function Invoke-ApiRequest {
    param(
        [string]$Method = "GET",
        [string]$Endpoint,
        [hashtable]$Body = @{},
        [hashtable]$Headers = @{},
        [bool]$RequireAuth = $false
    )
    
    $url = "$baseUrl$Endpoint"
    $requestHeaders = @{
        "Content-Type" = "application/json"
    }
    
    # Add auth header if required and token available
    if ($RequireAuth -and $authToken) {
        $requestHeaders["Authorization"] = "Bearer $authToken"
    }
    
    # Merge additional headers
    foreach ($key in $Headers.Keys) {
        $requestHeaders[$key] = $Headers[$key]
    }
    
    try {
        $params = @{
            Uri = $url
            Method = $Method
            Headers = $requestHeaders
            UseBasicParsing = $true
        }
        
        if ($Body.Count -gt 0 -and $Method -ne "GET") {
            $params.Body = ($Body | ConvertTo-Json -Depth 10)
        }
        
        Write-Host "`n🔍 Testing: $Method $Endpoint" -ForegroundColor Cyan
        Write-Host "URL: $url" -ForegroundColor Gray
        
        $response = Invoke-WebRequest @params
        $responseBody = $response.Content | ConvertFrom-Json
        
        Write-Host "✅ Status: $($response.StatusCode)" -ForegroundColor Green
        Write-Host "📄 Response:" -ForegroundColor Yellow
        Write-Host ($responseBody | ConvertTo-Json -Depth 3) -ForegroundColor White
        
        return @{
            Success = $true
            StatusCode = $response.StatusCode
            Data = $responseBody
            Headers = $response.Headers
        }
    }
    catch {
        Write-Host "❌ Error: $($_.Exception.Message)" -ForegroundColor Red
        if ($_.Exception.Response) {
            $statusCode = [int]$_.Exception.Response.StatusCode
            Write-Host "Status Code: $statusCode" -ForegroundColor Red
            
            try {
                $errorBody = $_.Exception.Response | Get-Content | ConvertFrom-Json
                Write-Host "Error Body: $($errorBody | ConvertTo-Json)" -ForegroundColor Red
            } catch {
                # Ignore JSON parsing errors for error responses
            }
        }
        
        return @{
            Success = $false
            Error = $_.Exception.Message
            StatusCode = if ($_.Exception.Response) { [int]$_.Exception.Response.StatusCode } else { 0 }
        }
    }
}

# Function to test endpoint with summary
function Test-Endpoint {
    param(
        [string]$Name,
        [string]$Method = "GET",
        [string]$Endpoint,
        [hashtable]$Body = @{},
        [hashtable]$Headers = @{},
        [bool]$RequireAuth = $false,
        [string]$Description = ""
    )
    
    Write-Host "`n" + "="*80 -ForegroundColor Magenta
    Write-Host "🧪 TEST: $Name" -ForegroundColor Magenta
    if ($Description) {
        Write-Host "📝 Description: $Description" -ForegroundColor Gray
    }
    Write-Host "="*80 -ForegroundColor Magenta
    
    $result = Invoke-ApiRequest -Method $Method -Endpoint $Endpoint -Body $Body -Headers $Headers -RequireAuth $RequireAuth
    
    # Store tokens if this is an auth endpoint
    if ($result.Success -and $result.Data.tokens) {
        $script:authToken = $result.Data.tokens.accessToken
        $script:refreshToken = $result.Data.tokens.refreshToken
        Write-Host "🔐 Auth tokens stored for subsequent requests" -ForegroundColor Green
    }
    
    return $result
}

Write-Host "🚀 Starting EcoQuest RPG API Testing..." -ForegroundColor Green
Write-Host "Base URL: $baseUrl" -ForegroundColor Gray
Write-Host "Time: $(Get-Date)" -ForegroundColor Gray

# Test Results Summary
$testResults = @()

# 1. AUTH ENDPOINTS
Write-Host "`n" + "🔐 AUTHENTICATION ENDPOINTS" + "`n" -ForegroundColor Yellow

# Test 1.1: User Registration
$result = Test-Endpoint -Name "User Registration" -Method "POST" -Endpoint "/auth/register" `
    -Description "Register a new user account" `
    -Body @{
        email = "test.user.$(Get-Date -Format 'yyyyMMddHHmmss')@ecoquest.com"
        username = "testuser$(Get-Date -Format 'HHmmss')"
        password = "TestPass123!"
        firstName = "Test"
        lastName = "User"
    }
$testResults += @{ Name = "User Registration"; Success = $result.Success }

# Test 1.2: User Login (Demo User)
$result = Test-Endpoint -Name "User Login (Demo)" -Method "POST" -Endpoint "/auth/login" `
    -Description "Login with demo user credentials" `
    -Body @{
        email = "demo@ecoquest.com"
        password = "demo123"
    }
$testResults += @{ Name = "User Login"; Success = $result.Success }

# Test 1.3: Get Current User Info
$result = Test-Endpoint -Name "Get Current User" -Method "GET" -Endpoint "/auth/me" `
    -Description "Get currently authenticated user information" `
    -RequireAuth $true
$testResults += @{ Name = "Get Current User"; Success = $result.Success }

# Test 1.4: Refresh Token
if ($refreshToken) {
    $result = Test-Endpoint -Name "Refresh Token" -Method "POST" -Endpoint "/auth/refresh" `
        -Description "Refresh authentication token" `
        -Body @{ refreshToken = $refreshToken }
    $testResults += @{ Name = "Refresh Token"; Success = $result.Success }
}

# 2. DASHBOARD ENDPOINTS
Write-Host "`n" + "📊 DASHBOARD ENDPOINTS" + "`n" -ForegroundColor Yellow

# Test 2.1: Dashboard Data
$result = Test-Endpoint -Name "Dashboard Data" -Method "GET" -Endpoint "/dashboard" `
    -Description "Get dashboard overview data" `
    -RequireAuth $true
$testResults += @{ Name = "Dashboard Data"; Success = $result.Success }

# 3. DEVICE ENDPOINTS
Write-Host "`n" + "🏠 DEVICE ENDPOINTS" + "`n" -ForegroundColor Yellow

# Test 3.1: Get All Devices
$result = Test-Endpoint -Name "Get All Devices" -Method "GET" -Endpoint "/devices" `
    -Description "Get all user devices" `
    -RequireAuth $true
$testResults += @{ Name = "Get All Devices"; Success = $result.Success }

# Test 3.2: Create New Device
$result = Test-Endpoint -Name "Create Device" -Method "POST" -Endpoint "/devices" `
    -Description "Create a new smart device" `
    -RequireAuth $true `
    -Body @{
        name = "Test Smart Bulb"
        type = "light"
        brand = "TestBrand"
        model = "TB-001"
        room = "Test Room"
        powerConsumption = 15.5
        energyEfficiency = 85.0
        platform = "test"
        platformData = @{
            deviceId = "test_device_001"
            isOn = $false
        }
    }
$testResults += @{ Name = "Create Device"; Success = $result.Success }

# Store device ID for further tests
$deviceId = $null
if ($result.Success -and $result.Data.id) {
    $deviceId = $result.Data.id
    Write-Host "📝 Device ID stored: $deviceId" -ForegroundColor Green
}

# Test 3.3: Get Specific Device
if ($deviceId) {
    $result = Test-Endpoint -Name "Get Device by ID" -Method "GET" -Endpoint "/devices/$deviceId" `
        -Description "Get specific device details" `
        -RequireAuth $true
    $testResults += @{ Name = "Get Device by ID"; Success = $result.Success }
}

# Test 3.4: Update Device
if ($deviceId) {
    $result = Test-Endpoint -Name "Update Device" -Method "PUT" -Endpoint "/devices/$deviceId" `
        -Description "Update device information" `
        -RequireAuth $true `
        -Body @{
            name = "Updated Test Smart Bulb"
            powerConsumption = 12.0
            energyEfficiency = 90.0
        }
    $testResults += @{ Name = "Update Device"; Success = $result.Success }
}

# Test 3.5: Device Control
if ($deviceId) {
    $result = Test-Endpoint -Name "Device Control" -Method "POST" -Endpoint "/devices/$deviceId/control" `
        -Description "Control device (turn on/off)" `
        -RequireAuth $true `
        -Body @{
            action = "toggle"
            parameters = @{
                brightness = 75
            }
        }
    $testResults += @{ Name = "Device Control"; Success = $result.Success }
}

# Test 3.6: Device Energy Data
if ($deviceId) {
    $result = Test-Endpoint -Name "Device Energy Data" -Method "GET" -Endpoint "/devices/$deviceId/energy" `
        -Description "Get device energy consumption data" `
        -RequireAuth $true
    $testResults += @{ Name = "Device Energy Data"; Success = $result.Success }
}

# 4. ENERGY ENDPOINTS
Write-Host "`n" + "⚡ ENERGY ENDPOINTS" + "`n" -ForegroundColor Yellow

# Test 4.1: Energy Overview
$result = Test-Endpoint -Name "Energy Overview" -Method "GET" -Endpoint "/energy" `
    -Description "Get comprehensive energy statistics" `
    -RequireAuth $true
$testResults += @{ Name = "Energy Overview"; Success = $result.Success }

# 5. QUESTS ENDPOINTS
Write-Host "`n" + "🎯 QUESTS ENDPOINTS" + "`n" -ForegroundColor Yellow

# Test 5.1: Get All Quests
$result = Test-Endpoint -Name "Get All Quests" -Method "GET" -Endpoint "/quests" `
    -Description "Get all available quests" `
    -RequireAuth $true
$testResults += @{ Name = "Get All Quests"; Success = $result.Success }

# Test 5.2: Create New Quest
$result = Test-Endpoint -Name "Create Quest" -Method "POST" -Endpoint "/quests" `
    -Description "Create a new quest" `
    -RequireAuth $true `
    -Body @{
        title = "Test Energy Quest"
        description = "A test quest for saving energy"
        category = "energy_saving"
        difficulty = "easy"
        xpReward = 100
        pointsReward = 50
        requirements = @{
            energySaving = 10.0
            duration = 24
        }
        expiresAt = (Get-Date).AddDays(7).ToString("yyyy-MM-ddTHH:mm:ssZ")
    }
$testResults += @{ Name = "Create Quest"; Success = $result.Success }

# Store quest ID for further tests
$questId = $null
if ($result.Success -and $result.Data.id) {
    $questId = $result.Data.id
    Write-Host "📝 Quest ID stored: $questId" -ForegroundColor Green
}

# Test 5.3: Get Specific Quest
if ($questId) {
    $result = Test-Endpoint -Name "Get Quest by ID" -Method "GET" -Endpoint "/quests/$questId" `
        -Description "Get specific quest details" `
        -RequireAuth $true
    $testResults += @{ Name = "Get Quest by ID"; Success = $result.Success }
}

# Test 5.4: Complete Quest
if ($questId) {
    $result = Test-Endpoint -Name "Complete Quest" -Method "POST" -Endpoint "/quests/$questId/complete" `
        -Description "Mark quest as completed" `
        -RequireAuth $true `
        -Body @{
            completionData = @{
                energySaved = 15.0
                timeSpent = 1440
            }
        }
    $testResults += @{ Name = "Complete Quest"; Success = $result.Success }
}

# Test 5.5: Abandon Quest (create new quest first)
$result = Test-Endpoint -Name "Create Quest for Abandon" -Method "POST" -Endpoint "/quests" `
    -Description "Create quest to test abandon functionality" `
    -RequireAuth $true `
    -Body @{
        title = "Test Abandon Quest"
        description = "A quest to test abandon functionality"
        category = "test"
        difficulty = "easy"
        xpReward = 50
        pointsReward = 25
        requirements = @{}
        expiresAt = (Get-Date).AddDays(1).ToString("yyyy-MM-ddTHH:mm:ssZ")
    }

$abandonQuestId = $null
if ($result.Success -and $result.Data.id) {
    $abandonQuestId = $result.Data.id
    
    $result = Test-Endpoint -Name "Abandon Quest" -Method "POST" -Endpoint "/quests/$abandonQuestId/abandon" `
        -Description "Abandon a quest" `
        -RequireAuth $true
    $testResults += @{ Name = "Abandon Quest"; Success = $result.Success }
}

# 6. ACHIEVEMENTS ENDPOINTS
Write-Host "`n" + "🏆 ACHIEVEMENTS ENDPOINTS" + "`n" -ForegroundColor Yellow

# Test 6.1: Get All Achievements
$result = Test-Endpoint -Name "Get Achievements" -Method "GET" -Endpoint "/achievements" `
    -Description "Get all available achievements" `
    -RequireAuth $true
$testResults += @{ Name = "Get Achievements"; Success = $result.Success }

# Test 6.2: Create Achievement (if endpoint supports it)
$result = Test-Endpoint -Name "Create Achievement" -Method "POST" -Endpoint "/achievements" `
    -Description "Create a new achievement" `
    -RequireAuth $true `
    -Body @{
        name = "Test Achievement"
        description = "A test achievement for API testing"
        category = "testing"
        rarity = "common"
        icon = "🧪"
        badgeIcon = "🎯"
        badgeColor = "#10B981"
        xpReward = 25
        pointsReward = 10
        currencyReward = 5
    }
$testResults += @{ Name = "Create Achievement"; Success = $result.Success }

# 7. USER LOGOUT
Write-Host "`n" + "🚪 LOGOUT" + "`n" -ForegroundColor Yellow

# Test 7.1: User Logout
$result = Test-Endpoint -Name "User Logout" -Method "POST" -Endpoint "/auth/logout" `
    -Description "Logout current user" `
    -RequireAuth $true
$testResults += @{ Name = "User Logout"; Success = $result.Success }

# 8. SUMMARY REPORT
Write-Host "`n" + "="*80 -ForegroundColor Green
Write-Host "📋 API TESTING SUMMARY REPORT" -ForegroundColor Green
Write-Host "="*80 -ForegroundColor Green

$totalTests = $testResults.Count
$passedTests = ($testResults | Where-Object { $_.Success -eq $true }).Count
$failedTests = $totalTests - $passedTests

Write-Host "`n📊 Test Statistics:" -ForegroundColor Yellow
Write-Host "Total Tests: $totalTests" -ForegroundColor White
Write-Host "Passed: $passedTests" -ForegroundColor Green
Write-Host "Failed: $failedTests" -ForegroundColor Red
Write-Host "Success Rate: $([math]::Round(($passedTests / $totalTests) * 100, 2))%" -ForegroundColor Cyan

Write-Host "`n📝 Detailed Results:" -ForegroundColor Yellow
foreach ($test in $testResults) {
    $status = if ($test.Success) { "✅ PASS" } else { "❌ FAIL" }
    $color = if ($test.Success) { "Green" } else { "Red" }
    Write-Host "$status - $($test.Name)" -ForegroundColor $color
}

if ($failedTests -gt 0) {
    Write-Host "`n⚠️  Some tests failed. Check the detailed output above for error information." -ForegroundColor Yellow
} else {
    Write-Host "`n🎉 All tests passed! Your API is working correctly." -ForegroundColor Green
}

Write-Host "`n🕐 Testing completed at: $(Get-Date)" -ForegroundColor Gray
Write-Host "="*80 -ForegroundColor Green