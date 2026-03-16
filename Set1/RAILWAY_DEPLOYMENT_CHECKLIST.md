# Railway Deployment Checklist

Use this checklist to ensure your project is ready for Railway deployment.

## Pre-Deployment (Local Verification)

- [ ] All services start with `docker-compose up --build`
- [ ] Health check endpoints respond:
  - [ ] `curl http://localhost/api/auth/health` → 200 OK
  - [ ] `curl http://localhost/api/tasks/health` → 200 OK
  - [ ] `curl http://localhost/api/users/health` → 200 OK
  - [ ] `curl http://localhost/api/logs/health` → 200 OK
- [ ] API endpoints work through nginx:
  - [ ] `POST /api/auth/login` → responds
  - [ ] `GET /api/tasks` → requires auth
  - [ ] `GET /api/users/me` → requires auth
  - [ ] `GET /api/logs` → requires auth
- [ ] Frontend loads at `http://localhost`
- [ ] No errors in Docker logs
- [ ] Database connections established
- [ ] .env file is in .gitignore (not committed)

## Repository Preparation

- [ ] All code pushed to GitHub
- [ ] Connected GitHub account to Railway
- [ ] No secrets in git history
- [ ] Latest commit has all fixes
- [ ] .gitignore excludes `.env` and `node_modules/`
- [ ] Reviewed all Dockerfile paths are correct

## Railway Setup

- [ ] Railway account created and configured
- [ ] Connected to GitHub repository
- [ ] Created 4 PostgreSQL database projects:
  - [ ] auth-db
  - [ ] task-db
  - [ ] user-db
  - [ ] log-db
- [ ] Ran init.sql for each database:
  - [ ] auth-service/init.sql → auth-db
  - [ ] task-service/init.sql → task-db
  - [ ] user-service/init.sql → user-db
  - [ ] log-service/init.sql → log-db

## Service Deployment

For each service, verify:

### Auth-Service
- [ ] Created project "auth-service"
- [ ] Set Repository: Your GitHub repo
- [ ] Set Root Directory: `Set1/auth-service`
- [ ] Dockerfile path: `Dockerfile` (auto-detected)
- [ ] Environment Variables Set:
  - [ ] `PORT=3001`
  - [ ] `NODE_ENV=production`
  - [ ] `DB_HOST=` (from auth-db)
  - [ ] `DB_PORT=5432`
  - [ ] `DB_NAME=` (from init.sql)
  - [ ] `DB_USER=` (from auth-db)
  - [ ] `DB_PASSWORD=` (from auth-db)
  - [ ] `JWT_SECRET=` (64+ chars, same for all services)
  - [ ] `JWT_EXPIRES=24h`
- [ ] Health Check Configured:
  - [ ] Path: `/api/auth/health`
  - [ ] Port: `3001`
- [ ] Deployment Success:
  - [ ] Build completed without errors
  - [ ] Service shows "Running" status
  - [ ] Logs show: `✅ Connected to database` and `🚀 Running on 0.0.0.0:3001`

### Task-Service
- [ ] Created project "task-service"
- [ ] Repository & Root Directory properly set
- [ ] Environment Variables Set (same as auth-service except):
  - [ ] `PORT=3002`
  - [ ] `DB_*` from task-db
  - [ ] `JWT_SECRET=` (SAME AS AUTH-SERVICE)
- [ ] Health Check: `/api/tasks/health` on port 3002
- [ ] Service Running with correct logs

### User-Service
- [ ] Created project "user-service"
- [ ] Environment Variables Set:
  - [ ] `PORT=3003`
  - [ ] `DB_*` from user-db
  - [ ] `JWT_SECRET=` (SAME AS OTHER SERVICES)
- [ ] Health Check: `/api/users/health` on port 3003
- [ ] Service Running

### Log-Service
- [ ] Created project "log-service"
- [ ] Environment Variables Set:
  - [ ] `PORT=3004` (verification: should be 3004, not 3003)
  - [ ] `DB_*` from log-db
  - [ ] `JWT_SECRET=` (SAME AS OTHER SERVICES)
- [ ] Health Check: `/api/logs/health` on port 3004
- [ ] Service Running

### Nginx Gateway
- [ ] Created project "nginx-gateway"
- [ ] Set Root Directory: `Set1/nginx`
- [ ] Set Dockerfile: `Dockerfile`
- [ ] No environment variables needed
- [ ] Build completed successfully
- [ ] Service Running
- [ ] Note the public Railway domain URL

### Frontend
- [ ] Verify frontend HTML files exist:
  - [ ] `frontend/index.html`
  - [ ] `frontend/logs.html`
  - [ ] `frontend/Dockerfile`
- [ ] Build and run successfully with nginx

## Post-Deployment Testing

Once all services are running on Railway:

- [ ] Test health endpoints (replace with your Railway domain):
  ```bash
  curl https://<your-railway-domain>/api/auth/health
  curl https://<your-railway-domain>/api/tasks/health
  curl https://<your-railway-domain>/api/users/health
  curl https://<your-railway-domain>/api/logs/health
  ```

- [ ] Test authentication flow:
  ```bash
  # Login (use default credentials from init.sql)
  curl -X POST https://<your-railway-domain>/api/auth/login \
    -H "Content-Type: application/json" \
    -d '{"email":"alice@lab.local","password":"alice123"}'

  # This should return a JWT token
  ```

- [ ] Test with JWT:
  ```bash
  # Use token from login response
  curl -H "Authorization: Bearer <token>" \
    https://<your-railway-domain>/api/tasks
  ```

- [ ] Check all API routes:
  - [ ] Frontend loads: `https://<your-railway-domain>/`
  - [ ] Auth endpoints: `/api/auth/login`, `/api/auth/verify`
  - [ ] Task endpoints: `/api/tasks`, `/api/tasks/:id`
  - [ ] User endpoints: `/api/users/me`, `/api/users`
  - [ ] Log endpoints: `/api/logs` (admin only)

## Monitoring & Maintenance

- [ ] Set up log retention policy
  - [ ] Keep logs for at least 7 days
  - [ ] Configure log rotation

- [ ] Monitor resource usage:
  - [ ] Check Railway dashboard daily
  - [ ] Monitor database connections
  - [ ] Monitor disk space usage

- [ ] Set up alerts (if available):
  - [ ] Service health check failures
  - [ ] Database connection errors
  - [ ] High CPU/memory usage

- [ ] Regular backups:
  - [ ] Enable automated backups for all databases
  - [ ] Test restore procedure monthly

## Security Verification

- [ ] JWT_SECRET is strong (64+ random characters)
- [ ] All database passwords are strong
- [ ] No credentials in git history
- [ ] .gitignore properly excludes:
  - [ ] `.env` (local)
  - [ ] `node_modules/`
  - [ ] `nginx/certs/` (cert files)
  - [ ] `*.log`
- [ ] CORS is properly configured
- [ ] Rate limiting is active on auth endpoints
- [ ] HTTPS is enforced (Railway automatic)

## Troubleshooting Checklist

If services won't start:

- [ ] Check Railway logs for each service
- [ ] Verify database connections are successful
- [ ] Confirm JWT_SECRET is the same across all services
- [ ] Verify environment variables are correctly set
- [ ] Check if databases are initialized with init.sql
- [ ] Restart services from Railway dashboard
- [ ] Check DB_HOST value (should end with `.railway.internal` or `.railway.app`)

If API calls fail:

- [ ] Verify JWT token is valid
- [ ] Check Authorization header format: `Bearer <token>`
- [ ] Confirm CORS is enabled on target service
- [ ] Check service health checks are passing
- [ ] Review service logs for errors

If database queries fail:

- [ ] Verify DB_* environment variables
- [ ] Check database is running and healthy
- [ ] Confirm tables are created (check init.sql was run)
- [ ] Verify user has proper permissions on database

## Post-Launch Tasks

- [ ] Contact frontend team to update API domain
- [ ] Update documentation with Railway domain
- [ ] Set up monitoring/alerting
- [ ] Configure custom domain (if applicable)
- [ ] Enable backup rotation
- [ ] Create team access permissions
- [ ] Document deployment procedure for team

## Success Criteria

Your deployment is successful when:

✅ All 4 services show "Running" status on Railway
✅ All health check endpoints return 200 OK
✅ Login returns valid JWT token
✅ Protected endpoints work with valid token
✅ Protected endpoints return 401 with invalid token
✅ Database queries complete without errors
✅ Frontend loads and can communicate with API
✅ Logs are being recorded to cloud database
✅ No errors in service logs
✅ System handles basic load without issues

---

**Last Updated:** March 2026
**System:** ENGSE207 Final Lab - Set 2
**Category:** Deployment Verification