# EcoQuest Backend API Architecture

## Overview
This document outlines the backend architecture for EcoQuest RPG, designed to support real-time smart home gamification with scalable data processing and third-party integrations.

## Tech Stack
- **Framework**: Next.js 15 with API Routes
- **Database**: PostgreSQL with Prisma ORM
- **Real-time**: WebSocket with Socket.io
- **Caching**: Redis for session management and real-time data
- **Authentication**: NextAuth.js with JWT
- **External APIs**: Smart home platforms, energy providers, weather services
- **File Storage**: AWS S3 or Cloudinary for user avatars and assets

## API Endpoints

### Authentication
```
POST   /api/auth/register       - User registration
POST   /api/auth/login          - User login
POST   /api/auth/logout         - User logout
GET    /api/auth/me             - Get current user profile
PUT    /api/auth/profile        - Update user profile
```

### Game Data
```
GET    /api/game/dashboard      - Get user dashboard data
GET    /api/game/profile        - Get user game profile
PUT    /api/game/profile        - Update game profile (level, XP, etc.)
GET    /api/game/leaderboard    - Get community leaderboard
```

### Quests
```
GET    /api/quests              - Get user's active/available quests
POST   /api/quests              - Create new quest (admin/AI)
PUT    /api/quests/:id          - Update quest progress
DELETE /api/quests/:id          - Cancel/complete quest
GET    /api/quests/:id          - Get specific quest details
POST   /api/quests/:id/complete - Complete quest and claim rewards
```

### Achievements
```
GET    /api/achievements        - Get user achievements
POST   /api/achievements        - Unlock new achievement
GET    /api/achievements/all    - Get all available achievements
PUT    /api/achievements/:id    - Update achievement progress
```

### Smart Home Devices
```
GET    /api/devices             - Get user's connected devices
POST   /api/devices             - Add new device
PUT    /api/devices/:id         - Update device settings/status
DELETE /api/devices/:id         - Remove device
POST   /api/devices/:id/action  - Execute device action
GET    /api/devices/status      - Get real-time device status
```

### Energy Data
```
GET    /api/energy/current      - Get current energy consumption
GET    /api/energy/history      - Get historical energy data
GET    /api/energy/analytics    - Get energy analytics and insights
POST   /api/energy/reading      - Add new energy reading (from smart meter)
GET    /api/energy/goals        - Get user's energy goals
PUT    /api/energy/goals        - Update energy goals
```

### Real-time Data
```
WebSocket /api/socket            - Real-time updates (energy, devices, quests)
GET    /api/weather/current     - Current weather data
GET    /api/weather/forecast    - Weather forecast
GET    /api/air-quality         - Current air quality data
```

### Analytics & Insights
```
GET    /api/analytics/energy    - Energy usage analytics
GET    /api/analytics/devices   - Device performance analytics
GET    /api/analytics/game      - Game progress analytics
GET    /api/analytics/impact    - Environmental impact metrics
```

### Settings & Preferences
```
GET    /api/settings            - Get user settings
PUT    /api/settings            - Update user settings
GET    /api/settings/notifications - Get notification preferences
PUT    /api/settings/notifications - Update notification preferences
```

## Database Schema

### Users Table
```sql
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    username VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    avatar_url VARCHAR(500),
    first_name VARCHAR(100),
    last_name VARCHAR(100),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    is_active BOOLEAN DEFAULT true,
    email_verified BOOLEAN DEFAULT false,
    last_login TIMESTAMP
);
```

### Game Profiles Table
```sql
CREATE TABLE game_profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    level INTEGER DEFAULT 1,
    xp INTEGER DEFAULT 0,
    total_points INTEGER DEFAULT 0,
    current_streak INTEGER DEFAULT 0,
    longest_streak INTEGER DEFAULT 0,
    energy_goal FLOAT DEFAULT 50.0,
    co2_goal FLOAT DEFAULT 25.0,
    cost_savings_goal FLOAT DEFAULT 100.0,
    title VARCHAR(100),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);
```

### Quests Table
```sql
CREATE TABLE quests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(200) NOT NULL,
    description TEXT,
    type VARCHAR(50) NOT NULL, -- energy_optimization, device_control, etc.
    difficulty VARCHAR(20) DEFAULT 'medium', -- easy, medium, hard, legendary
    category VARCHAR(50),
    status VARCHAR(20) DEFAULT 'active', -- active, completed, failed, expired
    progress_percentage FLOAT DEFAULT 0,
    xp_reward INTEGER DEFAULT 0,
    points_reward INTEGER DEFAULT 0,
    currency_reward INTEGER DEFAULT 0,
    expires_at TIMESTAMP,
    completed_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);
```

### Quest Objectives Table
```sql
CREATE TABLE quest_objectives (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    quest_id UUID REFERENCES quests(id) ON DELETE CASCADE,
    description TEXT NOT NULL,
    type VARCHAR(50) NOT NULL, -- action, measurement, threshold
    target FLOAT,
    current FLOAT DEFAULT 0,
    unit VARCHAR(20),
    completed BOOLEAN DEFAULT false,
    completed_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT NOW()
);
```

### Achievements Table
```sql
CREATE TABLE achievements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(200) NOT NULL,
    description TEXT,
    category VARCHAR(50),
    rarity VARCHAR(20) DEFAULT 'common', -- common, rare, epic, legendary
    icon VARCHAR(100),
    badge_icon VARCHAR(100),
    badge_color VARCHAR(7),
    xp_reward INTEGER DEFAULT 0,
    points_reward INTEGER DEFAULT 0,
    currency_reward INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT NOW()
);
```

### User Achievements Table
```sql
CREATE TABLE user_achievements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    achievement_id UUID REFERENCES achievements(id) ON DELETE CASCADE,
    progress FLOAT DEFAULT 0,
    completed BOOLEAN DEFAULT false,
    unlocked_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(user_id, achievement_id)
);
```

### Smart Devices Table
```sql
CREATE TABLE smart_devices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    device_id VARCHAR(100), -- External device ID from smart home platform
    name VARCHAR(200) NOT NULL,
    type VARCHAR(50) NOT NULL, -- thermostat, light, plug, etc.
    brand VARCHAR(50),
    model VARCHAR(100),
    room VARCHAR(100),
    is_online BOOLEAN DEFAULT true,
    power_consumption FLOAT DEFAULT 0, -- Current power consumption in watts
    energy_efficiency FLOAT DEFAULT 80, -- Efficiency percentage
    platform VARCHAR(50), -- philips_hue, nest, smartthings, etc.
    platform_data JSONB, -- Platform-specific device data
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);
```

### Energy Readings Table
```sql
CREATE TABLE energy_readings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    device_id UUID REFERENCES smart_devices(id) ON DELETE SET NULL,
    timestamp TIMESTAMP DEFAULT NOW(),
    power_consumption FLOAT NOT NULL, -- Watts
    voltage FLOAT,
    current FLOAT,
    frequency FLOAT,
    power_factor FLOAT,
    energy_consumed FLOAT, -- kWh since last reading
    cost FLOAT, -- Cost in currency
    created_at TIMESTAMP DEFAULT NOW()
);
```

### Device Actions Table
```sql
CREATE TABLE device_actions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    device_id UUID REFERENCES smart_devices(id) ON DELETE CASCADE,
    action_type VARCHAR(50) NOT NULL, -- turn_on, turn_off, set_temperature, etc.
    action_data JSONB, -- Action-specific parameters
    energy_impact FLOAT, -- Estimated energy impact
    cost_impact FLOAT, -- Estimated cost impact
    triggered_by VARCHAR(50), -- user, automation, quest
    quest_id UUID REFERENCES quests(id) ON DELETE SET NULL,
    executed_at TIMESTAMP DEFAULT NOW(),
    created_at TIMESTAMP DEFAULT NOW()
);
```

### Environmental Data Table
```sql
CREATE TABLE environmental_data (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    location VARCHAR(200),
    timestamp TIMESTAMP DEFAULT NOW(),
    temperature FLOAT,
    humidity FLOAT,
    air_quality_index INTEGER,
    pm25 FLOAT,
    co2_level FLOAT,
    weather_condition VARCHAR(50),
    wind_speed FLOAT,
    created_at TIMESTAMP DEFAULT NOW()
);
```

### User Settings Table
```sql
CREATE TABLE user_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    settings_data JSONB NOT NULL, -- All settings as JSON
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);
```

### Game Statistics Table
```sql
CREATE TABLE game_statistics (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    date DATE DEFAULT CURRENT_DATE,
    total_energy_saved FLOAT DEFAULT 0,
    total_co2_reduced FLOAT DEFAULT 0,
    total_cost_saved FLOAT DEFAULT 0,
    quests_completed INTEGER DEFAULT 0,
    achievements_unlocked INTEGER DEFAULT 0,
    device_actions INTEGER DEFAULT 0,
    time_spent_minutes INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(user_id, date)
);
```

## Indexes for Performance
```sql
-- User indexes
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_username ON users(username);

-- Quest indexes
CREATE INDEX idx_quests_user_id ON quests(user_id);
CREATE INDEX idx_quests_status ON quests(status);
CREATE INDEX idx_quests_expires_at ON quests(expires_at);

-- Device indexes
CREATE INDEX idx_devices_user_id ON smart_devices(user_id);
CREATE INDEX idx_devices_type ON smart_devices(type);
CREATE INDEX idx_devices_online ON smart_devices(is_online);

-- Energy readings indexes
CREATE INDEX idx_energy_user_id ON energy_readings(user_id);
CREATE INDEX idx_energy_timestamp ON energy_readings(timestamp);
CREATE INDEX idx_energy_device_timestamp ON energy_readings(device_id, timestamp);

-- Statistics indexes
CREATE INDEX idx_stats_user_date ON game_statistics(user_id, date);
```

## External Integrations

### Smart Home Platforms
- **Philips Hue API**: Light control and energy monitoring
- **Nest API**: Thermostat and energy optimization
- **SmartThings API**: Multi-device platform integration
- **TP-Link Kasa**: Smart plugs and energy monitoring

### Energy Providers
- **Utility Company APIs**: Real-time energy pricing and usage
- **Smart Meter Integration**: Direct meter reading integration
- **Green Energy Data**: Renewable energy percentage tracking

### Weather & Environmental
- **OpenWeatherMap API**: Weather data for optimization
- **AirVisual API**: Air quality monitoring
- **Carbon Intensity API**: Grid carbon intensity data

## Security Considerations
- JWT tokens with refresh mechanism
- Rate limiting on all endpoints
- Input validation and sanitization
- HTTPS enforcement
- Database connection encryption
- Environment variable management
- CORS policy configuration
- API key rotation strategy

## Scalability Features
- Database connection pooling
- Redis caching for frequently accessed data
- CDN for static assets
- Horizontal scaling capability
- Background job processing for heavy tasks
- Database partitioning for historical data

This architecture provides a solid foundation for the EcoQuest backend while maintaining scalability, security, and real-time capabilities.