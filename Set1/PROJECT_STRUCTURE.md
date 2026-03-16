# Project Folder Structure & File Guide

## Complete Project Structure

```
Set1/
├── auth-service/                    # Authentication microservice (port 3001)
│   ├── Dockerfile                   # Docker image definition
│   ├── package.json                 # npm dependencies + start script
│   ├── init.sql                     # Database schema initialization
│   └── src/
│       ├── index.js                 # Express app entry point (FIXED: health check, 0.0.0.0)
│       ├── db/
│       │   └── db.js                # PostgreSQL connection pool
│       ├── middleware/
│       │   ├── jwtUtils.js          # JWT token generation/verification
│       │   └── rateLimiter.js       # Rate limiting for login endpoint
│       └── routes/
│           └── auth.js              # Login, register, verify endpoints
│
├── task-service/                    # Task management microservice (port 3002)
│   ├── Dockerfile                   # Docker image definition
│   ├── package.json                 # npm dependencies + start script (FIXED: added)
│   ├── init.sql                     # Database schema initialization
│   └── src/
│       ├── index.js                 # Express app entry point (FIXED: health check, 0.0.0.0)
│       ├── db/
│       │   └── db.js                # PostgreSQL connection pool
│       ├── middleware/
│       │   ├── authMiddleware.js    # JWT verification middleware
│       │   └── jwtUtils.js          # JWT utilities
│       └── routes/
│           └── tasks.js             # CRUD endpoints for tasks (FIXED: no JOIN to users table)
│
├── user-service/                    # User profile microservice (port 3003)
│   ├── Dockerfile                   # Docker image definition
│   ├── package.json                 # npm dependencies (already correct)
│   ├── init.sql                     # Database schema initialization
│   └── src/
│       ├── index.js                 # Express app entry point (already correct)
│       ├── db/
│       │   └── db.js                # PostgreSQL connection pool
│       ├── middleware/
│       │   ├── authMiddleware.js    # JWT verification middleware
│       │   └── jwtUtils.js          # JWT utilities
│       └── routes/
│           └── users.js             # User profile endpoints
│
├── log-service/                     # Logging microservice (port 3004)
│   ├── Dockerfile                   # Docker image definition
│   ├── package.json                 # npm dependencies (already correct)
│   ├── init.sql                     # Database schema initialization
│   └── src/
│       ├── index.js                 # Express app entry point (FIXED: PORT 3004, 0.0.0.0)
│
├── nginx/                           # API Gateway / Reverse Proxy
│   ├── Dockerfile                   # Nginx container definition (FIXED: removed certs copy)
│   ├── nginx.conf                   # Nginx configuration (FIXED: removed SSL/TLS)
│   ├── certs/                       # TLS certificates (local dev only)
│   │   ├── cert.pem                 #   - Self-signed certificate
│   │   └── key.pem                  #   - Private key
│
├── frontend/                        # Static UI (served by nginx)
│   ├── Dockerfile                   # Nginx serving static files
│   ├── index.html                   # Main dashboard page
│   └── logs.html                    # Logs viewer page
│
├── docker-compose.yml               # Local development configuration
│                                    # (Database volumes, networking, services)
│
├── package.json                     # Root package (dotenv dependency)
│
├── .env                             # Local development variables (GITIGNORED)
│                                    # Do not commit - use .env.example as template
│
├── .env.example                     # Template for local development .env
│                                    # Safe to commit - shows structure
│
├── .env.railway.example             # Template for Railway deployment (NEW)
│                                    # Guide for setting Railway variables
│
├── .gitignore                       # Git ignore rules
│                                    # Excludes: .env, node_modules/, certs/*.pem, logs
│
├── RAILWAY.md                       # Railway deployment guide (NEW, comprehensive)
│
├── RAILWAY_DEPLOYMENT_CHECKLIST.md # Deployment verification checklist (NEW)
│
├── README.md                        # Project overview (if exists)
│
└── [Other docs]
    ├── SETUP.md                     # Initial setup instructions
    ├── CONFIG_VERIFICATION.md       # Configuration verification
    └── ... (other documentation)

```

## Key Files Modified for Railway Deployment

| File | Change | Reason |
|------|--------|--------|
| `auth-service/src/index.js` | Added health endpoint, 0.0.0.0 binding, DB retry logic | Railway requires health checks; services need 0.0.0.0 |
| `auth-service/package.json` | Added `"scripts": { "start": "node src/index.js" }` | Railway uses npm start to launch |
| `task-service/src/index.js` | Added health endpoint, 0.0.0.0 binding, DB retry logic | Same as auth-service |
| `task-service/package.json` | Added start script | Same as auth-service |
| `task-service/src/routes/tasks.js` | Removed SQL JOIN to non-existent users table | Database-per-service fix |
| `task-service/src/middleware/authMiddleware.js` | Fixed log-service port 3003→3004 | Correct service port |
| `log-service/src/index.js` | Fixed PORT default 3003→3004, added 0.0.0.0 | Correct port, Railway requirement |
| `auth-service/src/routes/auth.js` | Fixed log-service port 3003→3004 | Correct service port |
| `nginx/nginx.conf` | Removed HTTPS, port 443, certificate references, HTTP redirect | Railway handles HTTPS at edge |
| `nginx/Dockerfile` | Removed `COPY certs/` directive, removed port 443 | No self-signed certs in Railway |

## New Files Created for Railway

| File | Purpose |
|------|---------|
| `RAILWAY.md` | Complete Railway deployment guide with step-by-step instructions |
| `RAILWAY_DEPLOYMENT_CHECKLIST.md` | Verification checklist for deployment |
| `.env.railway.example` | Template showing Railway environment variables |

## Files NOT Modified (Working Correctly)

- `user-service/` - Already properly configured with 0.0.0.0, health checks, start script
- `docker-compose.yml` - Used for local development, not needed for Railway
- `frontend/` - Already correct (serves on port 80)
- All database init.sql files - Correct schema for database-per-service
- .gitignore - Already properly configured
- Service Dockerfiles (basic but correct) - node:18-alpine, npm install, start

## File Descriptions

### Configuration Files

**docker-compose.yml**
- Defines all services for local Docker development
- Creates 4 PostgreSQL databases with separate volumes
- Sets up Docker bridge network for service communication
- NOT used on Railway (Railway manages service deployment)

**.env** (Local Development)
- Contains database credentials and JWT_SECRET for local testing
- MUST be in .gitignore (never commit to git)
- Copy from .env.example and customize locally

**.env.example** (Template)
- Safe template showing structure for local .env
- Can be committed to git
- Shows default values and explanations

**.env.railway.example** (Railway Template)
- Shows how to set Railway environment variables
- Explains how to extract from Railway DATABASE_URL
- Provides security best practices

### Dockerfile Specifications

All Dockerfiles follow standard Node.js pattern:
```dockerfile
FROM node:18-alpine      # Lightweight base image
WORKDIR /app             # Set working directory
COPY package*.json ./    # Copy npm manifest
RUN npm install          # Install dependencies (production only)
COPY . .                 # Copy application code
EXPOSE 3001              # Expose appropriate port
CMD ["node", "src/index.js"]  # Start with npm start or node
```

### Database Schemas

Each service has its own PostgreSQL database:

**auth-db** (auth-service/init.sql)
- `users` table: id, username, email, password_hash, role, created_at, last_login

**task-db** (task-service/init.sql)
- `tasks` table: id, user_id, title, description, status, priority, created_at, updated_at

**user-db** (user-service/init.sql)
- `user_profiles` table: id, user_id, username, email, role, display_name, bio, avatar_url, created_at, updated_at

**log-db** (log-service/init.sql)
- `logs` table: id, service, level, event, user_id, ip_address, method, path, status_code, message, meta, created_at

### Service Entry Points

Each service's `src/index.js`:
- Loads Express and middleware (cors, json parser, trust proxy)
- Defines health check endpoint: `GET /api/{service}/health`
- Waits for database connection with retry logic
- Listens on port from `process.env.PORT` and `0.0.0.0` host
- Logs startup status with emoji indicators

### Environment Variables Used

**Common to All Services**
- `PORT` - Service port (3001-3004)
- `NODE_ENV` - environment (production for Railway)
- `JWT_SECRET` - Shared across all services for token validation
- `JWT_EXPIRES` - Token expiration time
- `DB_HOST` - PostgreSQL hostname
- `DB_PORT` - PostgreSQL port (usually 5432)
- `DB_NAME` - Database name
- `DB_USER` - Database username
- `DB_PASSWORD` - Database password

**Notes**
- All services MUST use the same JWT_SECRET
- Each service connects to its own database
- Services communicate via HTTP to each other (internal Docker network on local, HTTP calls on Railway)

## Directory Naming Conventions

- `src/` - Source code (JavaScript)
- `db/` - Database connection and utilities
- `middleware/` - Express middleware (auth, validation, etc.)
- `routes/` - API endpoint definitions
- `certs/` - TLS certificates (local development only)

## Test Endpoints by Service

| Service | Method | Endpoint | Auth Required |
|---------|--------|----------|---|
| auth-service | POST | /api/auth/login | No |
| auth-service | GET | /api/auth/verify | No |
| auth-service | GET | /api/auth/health | No |
| task-service | GET | /api/tasks | Yes |
| task-service | POST | /api/tasks | Yes |
| task-service | GET | /api/tasks/health | No |
| user-service | GET | /api/users/me | Yes |
| user-service | GET | /api/users | Yes (admin) |
| user-service | GET | /api/users/health | No |
| log-service | GET | /api/logs | Yes (admin) |
| log-service | GET | /api/logs/health | No |

## Git Status After Fixes

```
Modified:
  - auth-service/src/index.js
  - auth-service/package.json
  - task-service/src/index.js
  - task-service/package.json
  - task-service/src/routes/tasks.js
  - task-service/src/middleware/authMiddleware.js
  - log-service/src/index.js
  - auth-service/src/routes/auth.js
  - nginx/nginx.conf
  - nginx/Dockerfile

Added:
  - RAILWAY.md
  - RAILWAY_DEPLOYMENT_CHECKLIST.md
  - .env.railway.example
```

---

**Last Updated:** March 2026
**System:** ENGSE207 Final Lab - Set 2 - Railway Ready
**Version:** 1.0