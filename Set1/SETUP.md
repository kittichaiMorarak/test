# Docker Microservices Project - Setup & Run Guide

## 📋 Project Overview

This is a **microservices-based task management system** with the following architecture:

```
┌─────────────────────────────────────────────────────────┐
│                    NGINX (API Gateway)                   │
│           HTTP:80 → HTTPS:443 Redirect                   │
│        - Rate Limiting                                    │
│        - TLS/SSL Certificates                             │
└──────────────┬──────────────────────────────────────────┘
               │
     ┌─────────┴──────────┬──────────────┬─────────────────┐
     ▼                    ▼              ▼                 ▼
┌─────────────────┐ ┌──────────┐ ┌──────────┐ ┌──────────────┐
│  Frontend       │ │ Auth     │ │ Task     │ │ Log Service  │
│  (Static HTML)  │ │ Service  │ │ Service  │ │ (Logging)    │
│  Port: 80       │ │ Port:3001│ │ Port:3002│ │ Port: 3003   │
└─────────────────┘ └──────────┘ └──────────┘ └──────────────┘
                      │              │              │
                      └──────────┬───┴──────────────┘
                                 ▼
                     ┌─────────────────────────┐
                     │   PostgreSQL Database   │
                     │   Port: 5432            │
                     │   (Shared Database)     │
                     └─────────────────────────┘
```

### Services:
- **nginx**: API Gateway with HTTPS, reverse proxy, rate limiting
- **auth-service**: User authentication with JWT tokens (Port 3001)
- **task-service**: Task CRUD operations (Port 3002)
- **log-service**: Application logging and monitoring (Port 3003)
- **frontend**: Static HTML/CSS/JS frontend (Port 80 via nginx)
- **postgres**: PostgreSQL database with initialization

---

## 🚀 Quick Start

### Prerequisites
- Docker and Docker Compose installed
- Port 80 and 443 available (or customize in docker-compose.yml)
- ~2GB disk space for images and data

### 1. **Run the Project**

```bash
# Navigate to the project directory
cd /Users/k/engs207-final-lab2-67543210012-0-67543210007-0-/Set1

# Build and start all services
docker compose up --build

# Or run in background
docker compose up -d --build
```

### 2. **Access the Application**

- **Frontend**: https://localhost or http://localhost (redirects to HTTPS)
- **API Gateway**: https://localhost/api/*

### 3. **Check Service Status**

```bash
# View running containers
docker compose ps

# View logs from specific service
docker compose logs -f auth-service
docker compose logs -f task-service
docker compose logs -f log-service
docker compose logs -f postgres

# View all logs
docker compose logs -f
```

---

## 🔐 Default Test Credentials

The database is seeded with test users:

| Email | Password | Role |
|-------|----------|------|
| alice@lab.local | alice123 | member |
| bob@lab.local | bob456 | member |
| admin@lab.local | adminpass | admin |

### Login Flow:
1. Visit https://localhost
2. Click "Login" or "Register"
3. For login, use email and password from above
4. On successful login, you'll receive a JWT token
5. Token is stored in browser localStorage (as `token`)
6. Use the token in subsequent API requests

---

## 📝 Environment Variables

All configuration is in the `.env` file:

```bash
# Database Configuration
POSTGRES_DB=taskdb                    # Database name
POSTGRES_USER=postgres                # Database user
POSTGRES_PASSWORD=postgres123         # Database password

# JWT Configuration
JWT_SECRET=mysecretkey                # Secret key for JWT signing (shared across all services)
JWT_EXPIRES=1h                        # Token expiration time
```

⚠️ **IMPORTANT**: Change these values in production!

---

## 🔌 API Endpoints

All endpoints are accessed through the **NGINX gateway** at `https://localhost`:

### Auth Service
```
POST   /api/auth/login        - Login with email/password → get JWT
POST   /api/auth/register     - Register new user
GET    /api/auth/verify       - Verify JWT token
```

### Task Service (Requires JWT)
```
GET    /api/tasks             - Get all tasks (user's own or all if admin)
POST   /api/tasks             - Create new task
GET    /api/tasks/:id         - Get specific task
PUT    /api/tasks/:id         - Update task
DELETE /api/tasks/:id         - Delete task
```

### Log Service (Requires JWT + Admin Role)
```
GET    /api/logs              - Get logs with filters
GET    /api/logs/stats        - Get logging statistics
GET    /api/logs/health       - Health check
POST   /api/logs/internal     - Internal logging endpoint (called by services)
```

---

## 📊 Database Schema

### Users Table
```sql
CREATE TABLE users (
  id            SERIAL PRIMARY KEY,
  username      VARCHAR(50) UNIQUE NOT NULL,
  email         VARCHAR(100) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role          VARCHAR(20) DEFAULT 'member',  -- 'member' | 'admin'
  created_at    TIMESTAMP DEFAULT NOW(),
  last_login    TIMESTAMP
);
```

### Tasks Table
```sql
CREATE TABLE tasks (
  id          SERIAL PRIMARY KEY,
  user_id     INTEGER NOT NULL REFERENCES users(id),
  title       VARCHAR(200) NOT NULL,
  description TEXT,
  status      VARCHAR(20) DEFAULT 'TODO',    -- 'TODO' | 'IN_PROGRESS' | 'DONE'
  priority    VARCHAR(10) DEFAULT 'medium',  -- 'low' | 'medium' | 'high'
  created_at  TIMESTAMP DEFAULT NOW(),
  updated_at  TIMESTAMP DEFAULT NOW()
);
```

### Logs Table
```sql
CREATE TABLE logs (
  id         SERIAL PRIMARY KEY,
  service    VARCHAR(50) NOT NULL,           -- 'auth-service' | 'task-service'
  level      VARCHAR(10) NOT NULL,           -- 'INFO' | 'WARN' | 'ERROR'
  event      VARCHAR(100) NOT NULL,          -- 'LOGIN_SUCCESS' | 'JWT_INVALID' | ...
  user_id    INTEGER,                        -- nullable
  ip_address VARCHAR(45),
  method     VARCHAR(10),                    -- HTTP method
  path       VARCHAR(255),                   -- request path
  status_code INTEGER,                       -- HTTP response code
  message    TEXT,
  meta       JSONB,
  created_at TIMESTAMP DEFAULT NOW()
);
```

---

## 🔒 TLS/HTTPS Configuration

The nginx service is configured with self-signed certificates for local development:

- **Certificate**: `/nginx/certs/cert.pem`
- **Private Key**: `/nginx/certs/key.pem`

### For Production:
1. Replace self-signed certificates with valid certificates from Let's Encrypt
2. Update nginx.conf with your domain
3. Enable HSTS headers (already configured)

---

## 🛠️ Common Commands

### Start Services
```bash
docker compose up -d --build
```

### Stop Services
```bash
docker compose down
```

### Stop and Remove All Data
```bash
docker compose down -v
```

### View Specific Service Logs
```bash
docker compose logs -f auth-service
docker compose logs -f postgres
docker compose logs -f nginx
```

### Execute SQL Commands
```bash
docker compose exec postgres psql -U postgres -d taskdb
```

### Rebuild a Specific Service
```bash
docker compose build auth-service
docker compose up -d auth-service
```

---

## 🧪 Testing the Services

### 1. **Test Auth Service**

```bash
# Register new user
curl -X POST https://localhost/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password123","username":"testuser"}' \
  -k

# Login (get JWT token)
curl -X POST https://localhost/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"alice@lab.local","password":"alice123"}' \
  -k

# Response will include:
# {"message":"Login สำเร็จ","token":"eyJhbGc...","user":{...}}
```

### 2. **Test Task Service**

```bash
# Set token variable (get from login response)
TOKEN="your_jwt_token_here"

# Get all tasks (requires JWT)
curl -X GET https://localhost/api/tasks \
  -H "Authorization: Bearer $TOKEN" \
  -k

# Create new task
curl -X POST https://localhost/api/tasks \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"title":"New Task","description":"Test","priority":"high"}' \
  -k
```

### 3. **Test Log Service (Admin Only)**

```bash
TOKEN="your_admin_jwt_token_here"

# Get logs
curl -X GET "https://localhost/api/logs?limit=10" \
  -H "Authorization: Bearer $TOKEN" \
  -k

# Get statistics
curl -X GET https://localhost/api/logs/stats \
  -H "Authorization: Bearer $TOKEN" \
  -k
```

---

## 🐛 Troubleshooting

### Services won't start
```bash
# Check logs
docker compose logs

# Verify postgres is healthy
docker compose ps postgres

# Check if ports are already in use
lsof -i :80
lsof -i :443
```

### Database connection issues
```bash
# Verify database is running
docker compose exec postgres pg_isready

# Check database exists
docker compose exec postgres psql -U postgres -l
```

### JWT token errors
- Ensure `JWT_SECRET` is the same across all services (check .env)
- Tokens expire after 1 hour (JWT_EXPIRES=1h)
- Log in again to get a new token

### HTTPS certificate warnings
- Self-signed certificates will trigger browser warnings (expected)
- Use `-k` flag with curl to ignore certificate warnings
- For production, use proper certificates from a Certificate Authority

### Port conflicts
- Change port mappings in docker-compose.yml
- Rebuild with `docker compose up -d --build`

---

## 📂 Project Structure

```
Set1/
├── docker-compose.yml        # Main orchestration file
├── .env                       # Environment variables
├── .env.example               # Example env file
├── SETUP.md                   # This file
├── db/
│   └── init.sql               # Database initialization script
├── auth-service/
│   ├── Dockerfile
│   ├── package.json
│   ├── src/
│   │   ├── index.js           # Express server
│   │   ├── db/
│   │   │   └── db.js          # Database connection
│   │   ├── middleware/
│   │   │   └── jwtUtils.js    # JWT generation/verification
│   │   └── routes/
│   │       └── auth.js        # Auth endpoints
├── task-service/
│   ├── Dockerfile
│   ├── package.json
│   ├── src/
│   │   ├── index.js
│   │   ├── db/
│   │   │   └── db.js
│   │   ├── middleware/
│   │   │   └── authMiddleware.js
│   │   └── routes/
│   │       └── tasks.js
├── log-service/
│   ├── Dockerfile
│   ├── package.json
│   └── src/
│       └── index.js
├── frontend/
│   ├── Dockerfile
│   ├── index.html             # Main UI
│   └── logs.html              # Logs dashboard
├── nginx/
│   ├── Dockerfile
│   ├── nginx.conf             # Reverse proxy config
│   └── certs/
│       ├── cert.pem           # SSL certificate
│       └── key.pem            # SSL private key
└── screenshot/                # Project screenshots
```

---

## ✅ Verification Checklist

- ✅ Docker Compose builds all services successfully
- ✅ PostgreSQL database initializes with tables and seed data
- ✅ Auth Service can authenticate users and generate JWT tokens
- ✅ Task Service validates JWT tokens and performs CRUD operations
- ✅ Log Service records application events
- ✅ Nginx reverse proxy routes all traffic correctly
- ✅ Frontend loads and communicates with backend APIs
- ✅ All services share the same JWT_SECRET from .env
- ✅ Health checks ensure proper startup order

---

## 🎓 Reference Architecture

This project follows the reference repository structure from:
https://github.com/se-rmutl/engse207/tree/main/final/set2

Key architectural patterns:
- **Microservices**: Each service has its own responsibility
- **Shared Database**: All services use the same PostgreSQL database
- **API Gateway**: Nginx acts as reverse proxy with SSL/TLS
- **JWT Authentication**: Stateless token-based auth across services
- **Health Checks**: Services wait for dependencies before starting
- **Docker Networking**: Services communicate via Docker bridge network

---

## 📞 Support

If you encounter issues:
1. Check the logs: `docker compose logs -f`
2. Verify .env configuration
3. Ensure all ports are available
4. Rebuild with: `docker compose up -d --build`
5. Clear images and volumes: `docker compose down -v`

---

## 📄 License

This is an educational project for ENGSE207 Final Lab Set 2.
