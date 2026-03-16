# Railway Deployment Guide

## Overview

This guide covers deploying the ENGSE207 Final Lab microservices system on **Railway.app**, a modern cloud hosting platform.

The system architecture consists of:
- **4 Node.js/Express Microservices** (auth, task, user, log)
- **4 PostgreSQL Databases** (one per service - database-per-service pattern)
- **Nginx API Gateway** (routes requests to services)
- **Static Frontend** (served via nginx)

## Key Differences: Local vs Railway

| Aspect | Local Docker | Railway |
|--------|------------|---------|
| **HTTPS/TLS** | Self-signed certs in nginx | Automatic HTTPS at edge |
| **Port Binding** | Services can use localhost | **Must bind to 0.0.0.0** |
| **HTTP→HTTPS** | nginx redirects | Not needed (Railway handles) |
| **Database** | Local containers | Separate Railway PostgreSQL plugins |
| **Domain** | localhost | `*.railway.app` or custom domain |
| **Environment** | .env file | Railway secrets/variables dashboard |

## Prerequisites

1. **Railway Account** - Sign up at https://railway.app
2. **GitHub Repository** - Your code must be on GitHub
3. **Docker Basic Knowledge** - Understand how containers work
4. **PostgreSQL Knowledge** - Understand database setup

## Architecture on Railway

```
┌─────────────────────────────────────────────────────────┐
│        Railway Edge (Automatic HTTPS/CDN)                │
└──────────────┬──────────────────────────────────────────┘
               │ HTTP:80
┌──────────────▼──────────────────────────────────────────┐
│              Nginx (API Gateway)                         │
│  Routes:                                                 │
│  / → frontend:80                                         │
│  /api/auth → auth-service:3001                           │
│  /api/tasks → task-service:3002                          │
│  /api/users → user-service:3003                          │
│  /api/logs → log-service:3004                            │
└──┬──────────┬──────────────┬──────────────┬──────────────┘
   │          │              │              │
   ▼          ▼              ▼              ▼
┌─────┐  ┌────────┐  ┌─────────┐  ┌──────────┐
│FE   │  │Auth    │  │Task     │  │User      │
│:80  │  │:3001   │  │:3002    │  │:3003     │
└─────┘  └────┬───┘  └────┬────┘  └────┬─────┘
              │            │            │
        ┌─────▼──┐    ┌────▼───┐  ┌────▼───┐     ┌──────┐
        │Auth-DB │    │Task-DB │  │User-DB │     │Log   │
        │PostgreS│    │PostgreS│  │PostgreS│     │:3004 │
        └────────┘    └────────┘  └────────┘     └──┬───┘
                                                     │
                                                  ┌──▼────┐
                                                  │Log-DB │
                                                  │Postgre│
                                                  └───────┘
```

## Deployment Steps

### Step 1: Prepare Your Repository

Make sure your GitHub repository is up-to-date with all fixes:

```bash
git add -A
git commit -m "Railway deployment: fix nginx TLS, add health checks, fix port bindings"
git push origin main
```

### Step 2: Create Railway Projects

On Railway.app, create 7 independent projects (in this order):

**Database Projects** (create first):
1. **auth-db** (PostgreSQL)
2. **task-db** (PostgreSQL)
3. **user-db** (PostgreSQL)
4. **log-db** (PostgreSQL)

**Service Projects**:
5. **auth-service**
6. **task-service**
7. **user-service**
8. **log-service**
9. **nginx-gateway** (API Gateway)

### Step 3: Configure Each PostgreSQL Database

For each database (auth-db, task-db, user-db, log-db):

1. Click **+ Add** on the project card
2. Select **Database > PostgreSQL**
3. Click **Deploy**
4. Once created, go to **Variables** tab
5. Note down (you'll need these):
   - `DATABASE_URL`
   - Extract credentials:
     - `DB_HOST` (from `postgres://user:pass@host:port/dbname`)
     - `DB_PORT`
     - `DB_NAME`
     - `DB_USER`
     - `DB_PASSWORD`

#### Initialize Database Schema

For each service's database, run the initialization SQL:

**For auth-db:**
```sql
-- Run the SQL from: /auth-service/init.sql
```

Railway will provide a SQL editor in the PostgreSQL plugin interface. Copy the contents of each service's `init.sql` file and run them in the respective databases.

### Step 4: Deploy auth-service

1. Create new project: **auth-service**
2. Click **+ Add** > **GitHub Repo**
3. Select your repository
4. Set Root Directory: `Set1/auth-service`
5. Click **Deploy**
6. Once built, go to **Variables** tab
7. Add these variables:

```
PORT=3001
DB_HOST=<from auth-db DATABASE_URL>
DB_PORT=5432
DB_NAME=<database-name>
DB_USER=<username>
DB_PASSWORD=<password>
JWT_SECRET=your-super-secret-jwt-key-256-chars-min
JWT_EXPIRES=24h
NODE_ENV=production
```

8. Add Health Check:
   - Path: `/api/auth/health`
   - Port: `3001`
   - Interval: 30 seconds

9. Click **Deploy**

### Step 5: Deploy Remaining Services

Repeat **Step 4** for:
- **task-service** (port 3002, task-db, same JWT_SECRET)
- **user-service** (port 3003, user-db, same JWT_SECRET)
- **log-service** (port 3004, log-db, same JWT_SECRET)

⚠️ **IMPORTANT:** Use the **same JWT_SECRET** for all services.

### Step 6: Deploy nginx Gateway

1. Create new project: **nginx-gateway**
2. Click **+ Add** > **GitHub Repo**
3. Select your repository
4. Set Root Directory: `Set1/nginx`
5. Set Dockerfile: `Dockerfile`
6. Once built, Railway will assign a public URL
7. No environment variables needed (services communicate via Docker network concept - actually Railway internal networking)
8. Note the public URL (e.g., `https://nginx-gateway-prod.up.railway.app`)

### Step 7: Test Deployment

Once all services are running:

```bash
# Check health endpoints
curl https://<your-railway-domain>/api/auth/health
curl https://<your-railway-domain>/api/tasks/health
curl https://<your-railway-domain>/api/users/health
curl https://<your-railway-domain>/api/logs/health

# Test authentication
curl -X POST https://<your-railway-domain>/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"alice@lab.local","password":"alice123"}'

# The endpoints should respond successfully
```

## Environment Variables Guide

### For Each Microservice

All services need these variables:

```
# Service Configuration
PORT=3001  # 3001=auth, 3002=task, 3003=user, 3004=log
NODE_ENV=production

# Database Connection (connect to the respective database)
DB_HOST=<host from Railway PostgreSQL>
DB_PORT=5432
DB_NAME=<database name from init.sql>
DB_USER=<username from Railway>
DB_PASSWORD=<password from Railway>

# JWT (MUST be identical across all services)
JWT_SECRET=your-super-secured-secret-key-minimum-32-chars-recommended-64+
JWT_EXPIRES=24h
```

### Extracting from DATABASE_URL

Railway provides `DATABASE_URL` like:
```
postgres://username:password@host.railway.internal:5432/railway
```

Extract as:
- `DB_USER` = `username`
- `DB_PASSWORD` = `password`
- `DB_HOST` = `host.railway.internal`
- `DB_PORT` = `5432`
- `DB_NAME` = `railway`

## Health Checks

Railway uses health checks to verify services are running:

| Service | Health Check Endpoint |
|---------|---------------------|
| auth-service | `GET /api/auth/health` |
| task-service | `GET /api/tasks/health` |
| user-service | `GET /api/users/health` |
| log-service | `GET /api/logs/health` |

Configure in Railway project settings:
- **Path:** `/api/<service>/health`
- **Port:** `300X` (service port)
- **Interval:** 30 seconds
- **Timeout:** 5 seconds

## Troubleshooting

### Services Won't Start

**Error:** `connect ECONNREFUSED 127.0.0.1:5432`

**Cause:** Database not connected or wrong credentials

**Fix:**
1. Verify `DB_HOST`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` are correct
2. Wait 30 seconds for database to initialize
3. Check Railway database logs for errors

### Database Connection Timeout

**Error:** `Database not ready, retrying...`

**Cause:** Services started before database was ready

**Fix:**
1. All services have retry logic (up to 10 retries)
2. Check database health check is configured
3. Restart services from Railway dashboard

### JWT Token Errors

**Error:** `Invalid token` or `Unauthorized` responses

**Cause:** Different JWT_SECRET across services

**Fix:**
1. Verify ALL services use identical JWT_SECRET
2. Generate a new secret: `openssl rand -base64 64`
3. Update all services with same secret
4. Restart services

### Nginx Routing Errors

**Error:** `502 Bad Gateway` when accessing `/api/...`

**Cause:** Nginx can't reach backend services

**Fix:**
1. Verify service names in nginx config match Railway service names
2. Check all backend services have health checks passing
3. Restart nginx gateway service

### Frontend Can't Reach API

**Error:** CORS errors in browser console

**Cause:** Wrong API domain in frontend

**Fix:**
1. Frontend should call `/api/...` (relative paths)
2. Or update to `https://<your-domain>/api/...`
3. All services have CORS enabled

## Monitoring & Logs

### View Logs in Railway

For each service:
1. Click on service project
2. Go to **Deployments** tab
3. Click latest deployment
4. View **Logs** tab

### Common Log Patterns

**Successful startup:**
```
[Auth-Service] ✅ Connected to database
[Auth-Service] 🚀 Running on 0.0.0.0:3001
[Auth-Service] JWT_SECRET: ✅ Set
```

**Service communication working:**
```
[Task-Service] TASK_CREATED event sent to log-service
```

## Custom Domain Setup

To use a custom domain instead of `*.railway.app`:

1. In your Railway project settings
2. Go to **Networking** tab
3. Click **+ Add Domain**
4. Enter your domain (e.g., `api.example.com`)
5. Configure DNS records as shown by Railway
6. Wait for SSL certificate (automated)

## Database Backups

Railway provides automated backups for PostgreSQL:

1. On each database project
2. Go to **Plugin Settings**
3. Configure backup retention policy
4. Backups are taken daily

To manually backup:
```bash
# With Railway CLI
railway database export <name>
```

## Cost Optimization

- **Monitor resource usage** in Railway dashboard
- **Scale down** services with low traffic (optional)
- **Set resource limits** to prevent runaway costs
- **Use caching** for frequently accessed data

Tips:
- Stop unused services in development
- Railway bills per running service, not by traffic
- Database storage is separate billing

## Rolling Back Deployment

If a deployment fails:

1. Go to service project
2. Click **Deployments** tab
3. Select previous working deployment
4. Click **Revert**

Railway keeps last 10 deployments.

## Next Steps

1. ✅ Deploy all services
2. ✅ Run health checks
3. ✅ Test API endpoints
4. ✅ Set up monitoring/alerts
5. ✅ Configure custom domain
6. ✅ Set appropriate resource limits
7. ✅ Document API endpoints for frontend team

## Support & Resources

- Railway Docs: https://docs.railway.app
- PostgreSQL Docs: https://www.postgresql.org/docs
- Express Docs: https://expressjs.com
- JWT Debugging: https://jwt.io

---

**Last Updated:** March 2026
**System:** ENGSE207 Final Lab - Set 2
**Notes:** This project follows database-per-service microservices architecture with Railway deployment best practices.