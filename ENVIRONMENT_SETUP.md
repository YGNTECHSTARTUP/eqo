# EcoQuest RPG - Environment Setup Guide

This guide explains how to configure the environment variables for the EcoQuest RPG application.

## 🚀 Quick Start (Development)

The application is already configured with development defaults. To get started immediately:

1. **Database**: SQLite is preconfigured - no additional setup needed
2. **Authentication**: JWT secrets are set for development
3. **Demo Mode**: Enabled with sample user credentials

Simply run:
```bash
npm install
npm run dev
```

## 📋 Environment Variables Reference

### Core Configuration

| Variable | Required | Description | Default/Example |
|----------|----------|-------------|-----------------|
| `NODE_ENV` | Yes | Environment (development/production) | `development` |
| `APP_NAME` | Yes | Application name | `"EcoQuest RPG"` |
| `APP_URL` | Yes | Full application URL | `http://localhost:3000` |
| `PORT` | No | Server port | `3000` |

### Database

| Variable | Required | Description |
|----------|----------|-------------|
| `DATABASE_URL` | Yes | Database connection string |

**Development**: Uses SQLite (`file:./prisma/dev.db`)
**Production**: Replace with PostgreSQL/MySQL connection string

### Authentication (JWT)

| Variable | Required | Description |
|----------|----------|-------------|
| `JWT_SECRET` | Yes | Secret for access tokens |
| `JWT_REFRESH_SECRET` | Yes | Secret for refresh tokens |
| `JWT_EXPIRES_IN` | No | Access token expiry (default: 15m) |
| `REFRESH_TOKEN_EXPIRES_IN` | No | Refresh token expiry (default: 7d) |

**Security Note**: Generate secure secrets for production:
```bash
openssl rand -base64 32
```

### Smart Home Integrations

#### TP-Link Kasa
| Variable | Required | Description |
|----------|----------|-------------|
| `KASA_USERNAME` | Optional | Your TP-Link Kasa account email |
| `KASA_PASSWORD` | Optional | Your TP-Link Kasa account password |

#### Philips Hue
| Variable | Required | Description |
|----------|----------|-------------|
| `PHILIPS_HUE_API_KEY` | Optional | Philips Hue Bridge API key |
| `PHILIPS_HUE_URL` | Optional | Hue Bridge URL |

### External APIs

#### Weather (OpenWeatherMap)
| Variable | Required | Description |
|----------|----------|-------------|
| `WEATHER_API_KEY` | Optional | OpenWeatherMap API key |
| `WEATHER_API_URL` | No | Weather API base URL |

**Get API Key**: [OpenWeatherMap](https://openweathermap.org/api)

#### AI/ML (Google Genkit)
| Variable | Required | Description |
|----------|----------|-------------|
| `GOOGLE_GENAI_API_KEY` | Optional | Google Generative AI API key |

**Get API Key**: [Google AI Studio](https://makersuite.google.com/app/apikey)

### Infrastructure

#### Redis (Caching & Real-time)
| Variable | Required | Description |
|----------|----------|-------------|
| `REDIS_URL` | Optional | Redis connection URL |
| `REDIS_PASSWORD` | Optional | Redis password |

**Development**: Redis is optional - features gracefully degrade without it

#### Email (Notifications)
| Variable | Required | Description |
|----------|----------|-------------|
| `SMTP_HOST` | Optional | SMTP server hostname |
| `SMTP_PORT` | Optional | SMTP server port |
| `SMTP_USER` | Optional | Email username |
| `SMTP_PASSWORD` | Optional | Email password/app password |
| `EMAIL_FROM` | Optional | From email address |

#### AWS (File Storage)
| Variable | Required | Description |
|----------|----------|-------------|
| `AWS_ACCESS_KEY_ID` | Optional | AWS access key |
| `AWS_SECRET_ACCESS_KEY` | Optional | AWS secret key |
| `AWS_REGION` | Optional | AWS region |
| `AWS_S3_BUCKET` | Optional | S3 bucket name |

## 🔧 Setup Instructions by Priority

### Priority 1: Essential (Required for basic functionality)
1. **Database**: Already configured with SQLite ✅
2. **JWT Secrets**: Already configured for development ✅
3. **Next.js Public Variables**: Already configured ✅

### Priority 2: Demo Enhancement
1. **Weather API**: For realistic energy efficiency recommendations
   ```bash
   # Get free API key from OpenWeatherMap
   WEATHER_API_KEY=your_openweathermap_api_key_here
   ```

2. **Google AI**: For intelligent quest generation and tips
   ```bash
   # Get API key from Google AI Studio
   GOOGLE_GENAI_API_KEY=your_google_genai_api_key_here
   ```

### Priority 3: Smart Home Integration
1. **Philips Hue**: If you have Hue bulbs
2. **TP-Link Kasa**: If you have Kasa smart devices

### Priority 4: Production Features
1. **Redis**: For caching and real-time features
2. **Email SMTP**: For user notifications
3. **AWS S3**: For file uploads and avatars

## 🎮 Demo Mode

The application includes a demo mode with:
- Pre-seeded sample user: `demo@ecoquest.com` / `demo123`
- Sample smart devices and data
- All game features enabled

Demo mode is controlled by:
```env
ENABLE_DEMO_MODE=true
SEED_DATABASE=true
```

## 🚀 Production Deployment

For production deployment:

1. **Replace all development secrets**:
   ```bash
   openssl rand -base64 32  # Generate secure JWT secrets
   ```

2. **Use production database**:
   ```env
   DATABASE_URL="postgresql://user:password@localhost:5432/ecoquest"
   ```

3. **Configure external services**:
   - Set up Redis for caching
   - Configure SMTP for emails
   - Add real API keys for weather and AI services

4. **Security settings**:
   ```env
   NODE_ENV=production
   COOKIE_SECURE=true
   LOG_LEVEL=info
   ```

## 🔍 Verification

Test your configuration:

1. **Database connection**: Run `npm run dev` - should start without database errors
2. **API endpoints**: Visit `http://localhost:3000/api/health` 
3. **Demo login**: Use `demo@ecoquest.com` / `demo123`

## 🆘 Troubleshooting

**Database Issues**: 
- Ensure `prisma/` directory exists
- Run `npx prisma migrate dev` if needed

**Missing API Keys**:
- App gracefully handles missing optional API keys
- Check console for warnings about disabled features

**Port Conflicts**:
- Change `PORT` environment variable if 3000 is in use
- Update `NEXT_PUBLIC_API_URL` accordingly

## 📞 Support

For hackathon support or questions:
- Check the main README.md
- Review the API documentation in `/docs`
- Test with the pre-configured demo environment first