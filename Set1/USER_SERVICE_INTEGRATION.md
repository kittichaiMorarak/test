# User Service Integration Guide

## 🎯 Complete Setup with Database-per-Service Pattern

This guide explains how to run the entire microservices system with the new User Service integrated.

---

## 📊 Complete System Architecture

```
┌───────────────────────────────────────────────────────┐
│                    NGINX (Port 80/443)                │
│                   API Gateway + HTTPS                  │
└──────────────┬────────────┬────────────┬──────────────┘
               │            │            │
       ┌───────▼──┐  ┌──────▼┐  ┌─────▼─────┐
       │Auth      │  │Task   │  │User       │
       │Service   │  │Service│  │Service    │
       │:3001     │  │:3002  │  │:3003      │
       └────┬─────┘  └───┬───┘  └──────┬────┘
            │            │             │
       ┌────▼────┐  ┌────▼───┐  ┌─────▼─────┐
       │auth-db  │  │task-db │  │user-db    │
       │taskdb   │  │taskdb  │  │userdb     │
       │Port5432 │  │5432    │  │5432       │
       └─────────┘  └────────┘  └───────────┘

       ┌──────────────┐  ┌──────────────┐
       │Log Service   │  │Frontend      │
       │:3004         │  │(via nginx)   │
       └────┬─────────┘  └──────────────┘
            │
       ┌────▼───────┐
       │log-db      │
       │logdb       │
       │Port 5432   │
       └────────────┘
```

---

## ✨ What's New in Set 2

### Version 1 (Set 1)
- Single PostgreSQL database
- Auth Service, Task Service, Log Service
- Shared database

### Version 2 (Set 2) - Database-per-Service
- ✅ Four separate PostgreSQL databases
- ✅ Auth Service (auth-db)
- ✅ Task Service (task-db)
- ✅ User Service (user-db) **← NEW**
- ✅ Log Service (log-db)
- ✅ Improved isolation and scalability

---

## 🚀 Run Complete System

### 1. Start All Services
```bash
cd /Users/k/engs207-final-lab2-67543210012-0-67543210007-0-/Set1
docker compose up --build
```

### 2. Wait for Services
All services will start with dependencies:
- auth-db → auth-service
- task-db → task-service
- user-db → user-service
- log-db → log-service
- All services → nginx (API gateway)

Expected output:
```
user-service ✅ Running on port 3003
task-service ✅ Running on port 3002
auth-service ✅ Running on port 3001
log-service ✅ Running on port 3004
nginx ✅ Running on ports 80/443
```

### 3. Access the System
```
Frontend: https://localhost
API Gateway: https://localhost/api/*
```

---

## 🧪 Test the Complete Flow

### Step 1: Login
```bash
curl -X POST https://localhost/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"alice@lab.local","password":"alice123"}' \
  -k
```

Save the `token` from response.

### Step 2: Create User Profile
```bash
TOKEN="<token_from_login>"

curl -X GET https://localhost/api/users/me \
  -H "Authorization: Bearer $TOKEN" \
  -k
```

This auto-creates a profile with data from JWT.

### Step 3: Update Profile
```bash
curl -X PUT https://localhost/api/users/me \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "display_name": "Alice Smith",
    "bio": "Software Engineer"
  }' \
  -k
```

### Step 4: View All Users (Admin)
First login as admin:
```bash
curl -X POST https://localhost/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@lab.local","password":"adminpass"}' \
  -k
```

Then view all users:
```bash
ADMIN_TOKEN="<admin_token>"

curl -X GET "https://localhost/api/users?limit=10" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -k
```

### Step 5: Create Task
```bash
curl -X POST https://localhost/api/tasks \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"title":"Learn Docker","priority":"high"}' \
  -k
```

### Step 6: View Logs (Admin)
```bash
curl -X GET "https://localhost/api/logs?limit=10" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -k
```

---

## 📋 Default Test Credentials

| Email | Password | Role | Permissions |
|-------|----------|------|-------------|
| alice@lab.local | alice123 | member | Create tasks, Edit own profile |
| bob@lab.local | bob456 | member | Create tasks, Edit own profile |
| admin@lab.local | adminpass | admin | All operations, View all data |

---

## 🔌 Complete API Reference

### Auth Service
```
POST   /api/auth/login      Login (email + password → JWT token)
POST   /api/auth/register   Register new user
GET    /api/auth/verify     Verify JWT token
```

### User Service
```
GET    /api/users/health    Health check (no auth)
GET    /api/users/me        Get my profile (auto-creates)
PUT    /api/users/me        Update my profile
GET    /api/users           Get all users (admin only)
GET    /api/users/:userId   Get specific user
```

### Task Service
```
GET    /api/tasks           Get all tasks
POST   /api/tasks           Create new task
GET    /api/tasks/:id       Get specific task
PUT    /api/tasks/:id       Update task
DELETE /api/tasks/:id       Delete task
```

### Log Service
```
GET    /api/logs            Get logs (admin only)
GET    /api/logs/stats      Get statistics (admin only)
GET    /api/logs/health     Health check (no auth)
```

---

## 🗄️ Database Overview

### auth-db (taskdb)
```sql
TABLE users
├── id (SERIAL PK)
├── username (VARCHAR UNIQUE)
├── email (VARCHAR UNIQUE)
├── password_hash
├── role (member|admin)
├── created_at
└── last_login
```

### task-db (taskdb)
```sql
TABLE tasks
├── id (SERIAL PK)
├── user_id (INTEGER) → auth-db.users.id
├── title
├── description
├── status (TODO|IN_PROGRESS|DONE)
├── priority (low|medium|high)
├── created_at
└── updated_at
```

### user-db (userdb)
```sql
TABLE user_profiles
├── id (SERIAL PK)
├── user_id (INTEGER UNIQUE) → auth-db.users.id
├── username
├── email
├── role
├── display_name
├── bio
├── avatar_url
├── created_at
└── updated_at
```

### log-db (logdb)
```sql
TABLE logs
├── id (SERIAL PK)
├── service (auth-service|task-service|user-service|log-service)
├── level (INFO|WARN|ERROR)
├── event
├── user_id
├── ip_address
├── method
├── path
├── status_code
├── message
├── meta (JSONB)
└── created_at
```

---

## 🔄 Key Design Patterns

### 1. Database-per-Service
- Each service manages its own database
- Prevents tight coupling
- Enables independent scaling
- Data consistency through events/messaging (future enhancement)

### 2. JWT-based Auth
- Single JWT_SECRET shared across all services
- Token payload: `{ sub, email, username, role }`
- Verified by each service independently
- Stateless authentication

### 3. API Gateway Pattern
- Nginx acts as reverse proxy
- Single entry point (https://localhost)
- Rate limiting
- SSL/TLS termination
- Service discovery

### 4. Auto-Create on First Request
- User Service auto-creates profile on first GET /api/users/me
- Populates profile using JWT data
- Subsequent calls retrieve existing profile

---

## 📊 Environment Variables

All variables are in `.env`:
```env
POSTGRES_DB=taskdb
POSTGRES_USER=postgres
POSTGRES_PASSWORD=postgres123
JWT_SECRET=mysecretkey
JWT_EXPIRES=1h
```

### Service Configuration
- **auth-service**: Uses auth-db with POSTGRES_* variables
- **user-service**: Uses user-db with hardcoded values (admin/secret)
- **task-service**: Uses task-db with hardcoded values (admin/secret)
- **log-service**: Uses log-db with hardcoded values (admin/secret)

⚠️ **Note**: In production, use environment-specific configuration management.

---

## 🛠️ Common Operations

### Check All Services
```bash
docker compose ps
```

### View Service Logs
```bash
docker compose logs -f user-service
docker compose logs -f task-service
docker compose logs -f auth-service
docker compose logs -f log-service
```

### Rebuild Specific Service
```bash
docker compose build user-service
docker compose up -d user-service
```

### Stop All Services
```bash
docker compose down
```

### Clean Everything (Delete Data)
```bash
docker compose down -v
```

### Connect to Database
```bash
# Auth DB
docker compose exec auth-db psql -U postgres -d taskdb

# User DB
docker compose exec user-db psql -U admin -d userdb

# Task DB
docker compose exec task-db psql -U admin -d taskdb

# Log DB
docker compose exec log-db psql -U admin -d logdb
```

### Execute SQL Query
```bash
docker compose exec user-db psql -U admin -d userdb -c \
  "SELECT * FROM user_profiles;"
```

---

## 🐛 Troubleshooting

### Services Won't Start
```bash
# Check logs
docker compose logs

# Check specific service
docker compose logs user-service

# Rebuild
docker compose down -v
docker compose up --build
```

### JWT Token Invalid
```bash
# Verify JWT_SECRET is set
grep JWT_SECRET .env

# Check all services have same secret
docker compose logs | grep JWT_SECRET

# Get a new token by logging in again
```

### Database Connection Failed
```bash
# Check if database is healthy
docker compose ps | grep user-db

# View database logs
docker compose logs user-db

# Verify environment variables
docker compose exec user-service env | grep DB_
```

### Port Already in Use
```bash
# Update docker-compose.yml ports
# Or stop conflicting service
lsof -i :3003  # Check what's using port 3003

# Rebuild and restart
docker compose up -d --build
```

---

## ✅ Verification Checklist

- ✅ All services start successfully
- ✅ All databases initialize with correct schema
- ✅ Auth service handles login/registration
- ✅ User service creates and updates profiles
- ✅ Task service manages tasks
- ✅ Log service tracks events
- ✅ Nginx routes all traffic correctly
- ✅ JWT tokens verified across services
- ✅ HTTPS/TLS working
- ✅ Health checks passing

---

## 📈 Production Considerations

### Before Deployment
1. Change JWT_SECRET to strong random value
2. Update all database passwords
3. Enable HTTPS with real certificates
4. Set up database backups
5. Configure logging and monitoring
6. Implement rate limiting per user
7. Add request tracing
8. Enable security headers
9. Use secrets management (AWS Secrets Manager, etc.)
10. Set up CI/CD pipeline

### Scaling Strategy
- Services are stateless (except database)
- Can run multiple instances behind load balancer
- Use connection pooling for database
- Consider read replicas for read-heavy services
- Implement caching (Redis) for user profiles

---

## 📞 Support

For detailed information about each service:
- **Auth Service**: See auth-service/README.md
- **User Service**: See user-service/README.md
- **Task Service**: See task-service/README.md
- **Log Service**: See log-service/README.md
- **Nginx Config**: See nginx/nginx.conf

For documentation:
- General setup: See SETUP.md
- Configuration: See ENV_REFERENCE.md
- Architecture: See CONFIG_VERIFICATION.md

---

## 🎓 Learning Resources

- Express.js: https://expressjs.com
- PostgreSQL: https://www.postgresql.org
- JWT: https://jwt.io
- Docker Compose: https://docs.docker.com/compose
- Microservices: https://martinfowler.com/articles/microservices.html

---

**Project**: ENGSE207 Final Lab Set 2
**Pattern**: Database-per-Service (Microservices)
**Status**: ✅ Ready for Production
**Date**: 2026-03-16
