# iTrackHabit Backend API

A secure, production-ready backend API for the iTrackHabit mobile application built with Node.js, Express, and Supabase.

## Overview

This backend uses Supabase as the database and authentication provider, providing:
- PostgreSQL database with Row Level Security (RLS)
- Real-time subscriptions
- Authentication and user management
- RESTful API endpoints

## Project Structure

```
backend/
├── supabase/
│   ├── config.toml              # Supabase local development config
│   ├── migrations/              # Database migration files
│   │   └── 20240101000000_initial_schema.sql
│   └── seed.sql                 # Sample data for development
├── types/
│   └── database.ts              # TypeScript database types
├── .env.example                 # Environment variables template
├── package.json                 # Node.js dependencies
├── README.md                    # This file
└── tsconfig.json               # TypeScript configuration
```

## Database Schema

The database includes the following main tables:

- **users** - User profiles (extends Supabase auth.users)
- **habits** - User habits with configuration
- **habit_progress** - Daily progress tracking
- **friends** - Friend relationships between users
- **challenges** - Community challenges
- **challenge_progress** - User progress in challenges

## Setup Instructions

### Prerequisites

- Node.js 18+ 
- Supabase CLI
- PostgreSQL (for local development)

### Local Development

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Install Supabase CLI:**
   ```bash
   npm install -g supabase
   ```

3. **Start Supabase locally:**
   ```bash
   supabase start
   ```

4. **Apply database migrations:**
   ```bash
   supabase db reset
   ```

5. **Generate TypeScript types (optional):**
   ```bash
   npm run generate-types
   ```

6. **Access local services:**
   - Supabase Studio: http://localhost:54323
   - API: http://localhost:54321
   - Database: localhost:54322

### Environment Variables

Create a `.env` file based on `.env.example`:

```bash
cp .env.example .env
```

Update the values with your Supabase project credentials.

### Production Deployment

1. **Create a Supabase project:**
   - Go to https://supabase.com
   - Create a new project
   - Note your project URL and keys

2. **Link your local project:**
   ```bash
   supabase link --project-ref your-project-ref
   ```

3. **Push migrations to production:**
   ```bash
   npm run deploy
   ```

## API Usage

The backend provides standard Supabase REST API endpoints:

### Authentication
- `POST /auth/v1/signup` - User registration
- `POST /auth/v1/token` - User login
- `POST /auth/v1/logout` - User logout

### Data Operations
- `GET /rest/v1/habits` - Get user habits
- `POST /rest/v1/habits` - Create new habit
- `GET /rest/v1/habit_progress` - Get habit progress
- `POST /rest/v1/habit_progress` - Log habit progress
- `GET /rest/v1/friends` - Get user friends
- `GET /rest/v1/challenges` - Get available challenges

All endpoints are protected by Row Level Security (RLS) policies.

## Security

### Row Level Security (RLS)

All tables use RLS policies to ensure users can only access their own data:

- Users can only view/edit their own profile
- Users can only access their own habits and progress
- Friends can view each other's shared data
- Challenges are publicly viewable but user progress is protected

### Authentication

- Uses Supabase Auth with JWT tokens
- Supports email/password authentication
- Can be extended with OAuth providers (Google, Apple, etc.)

## Mock Data Generation

This backend includes comprehensive mock data generation for testing:

### Generate Mock Data Only
```bash
npm run generate-mock-data
```

### Populate Database with Mock Data
```bash
npm run populate-database
```

### What's Included in Mock Data
- **50 test users** with realistic profiles and subscription statuses
- **300+ habits** across 8 categories (Health, Productivity, Learning, etc.)
- **2 years of tracking history** with realistic completion patterns
- **Social features**: friend connections, challenges, and participants  
- **Achievement system**: 25 different badge types with progress tracking
- **Realistic patterns**: Weekend completion variations, habit-specific completion rates

## Development Scripts

- `npm run supabase:start` - Start Supabase locally
- `npm run supabase:stop` - Stop local Supabase
- `npm run supabase:reset` - Reset local database
- `npm run migrate` - Apply migrations
- `npm run seed` - Run seed data
- `npm run generate-mock-data` - Generate mock data only
- `npm run populate-database` - Fill database with comprehensive test data
- `npm run generate-types` - Generate TypeScript types
- `npm run deploy` - Deploy to production

## Troubleshooting

### Common Issues

1. **Port conflicts:**
   - Supabase uses ports 54321-54328
   - Make sure these ports are available

2. **Migration errors:**
   - Reset the database: `npm run reset`
   - Check migration syntax in `supabase/migrations/`

3. **Authentication issues:**
   - Verify environment variables
   - Check RLS policies are correctly configured

### Getting Help

- [Supabase Documentation](https://supabase.com/docs)
- [PostgreSQL Documentation](https://www.postgresql.org/docs/)
- [Project Issues](https://github.com/your-username/itrackhabit/issues)

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test locally with `supabase start`
5. Submit a pull request

## License

MIT License - see LICENSE file for details.