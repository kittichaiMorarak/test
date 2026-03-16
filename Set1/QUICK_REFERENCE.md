# 🚀 QUICK REFERENCE CARD

## One-Page Summary

═════════════════════════════════════════════════════════════════

### ⚡ START HERE
```bash
cd /Users/k/engs207-final-lab2-67543210012-0-67543210007-0-/Set1
docker compose up --build
```
→ Then visit: **https://localhost**

### 👤 Login Credentials
- Email: `alice@lab.local`
- Password: `alice123`

### 📚 Documentation Files
1. **DOCUMENTATION_INDEX.md** ← Start here for navigation
2. **DEPLOYMENT_SUMMARY.md** ← 5-minute overview
3. **SETUP.md** ← Complete guide
4. **ENV_REFERENCE.md** ← Configuration help
5. **CONFIG_VERIFICATION.md** ← Technical details

═════════════════════════════════════════════════════════════════

### 🔧 Common Commands

| Task | Command |
|------|---------|
| Start | `docker compose up --build` |
| Start (background) | `docker compose up -d --build` |
| View logs | `docker compose logs -f` |
| Stop | `docker compose down` |
| Clean all | `docker compose down -v` |
| Rebuild service | `docker compose build auth-service` |
| View service logs | `docker compose logs -f task-service` |

═════════════════════════════════════════════════════════════════

### 🔌 Service Ports

| Service | Port | URL |
|---------|------|-----|
| nginx (HTTPS) | 443 | https://localhost |
| nginx (HTTP) | 80 | http://localhost → redirects to 443 |
| auth-service | 3001 | http://auth-service:3001 |
| task-service | 3002 | http://task-service:3002 |
| log-service | 3003 | http://log-service:3003 |
| PostgreSQL | 5432 | postgres:5432 |

═════════════════════════════════════════════════════════════════

### 📋 API Quick Test

```bash
# 1. Login
curl -X POST https://localhost/api/auth/login -k \
  -H "Content-Type: application/json" \
  -d '{"email":"alice@lab.local","password":"alice123"}'

# Response: {"token":"eyJ...","user":{...}}

# 2. Use token in subsequent requests
TOKEN="eyJ..."
curl -X GET https://localhost/api/tasks -k \
  -H "Authorization: Bearer $TOKEN"

# 3. Create task
curl -X POST https://localhost/api/tasks -k \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"title":"New Task","priority":"high"}'
```

═════════════════════════════════════════════════════════════════

### 🔐 Configuration (.env)

```env
POSTGRES_DB=taskdb
POSTGRES_USER=postgres
POSTGRES_PASSWORD=postgres123
JWT_SECRET=mysecretkey
JWT_EXPIRES=1h
```

✅ All services use same `JWT_SECRET`
✅ All environment variables are verified

═════════════════════════════════════════════════════════════════

### ✅ Services Status

| Service | Status | Role |
|---------|--------|------|
| postgres | ✅ Ready | Database |
| auth-service | ✅ Ready | Authentication |
| task-service | ✅ Ready | Task Management |
| log-service | ✅ Ready | Logging |
| frontend | ✅ Ready | UI |
| nginx | ✅ Ready | API Gateway |

═════════════════════════════════════════════════════════════════

### 🐛 Troubleshooting

| Issue | Solution |
|-------|----------|
| Services won't start | `docker compose logs -f` to see errors |
| Port already in use | Change ports in docker-compose.yml |
| JWT invalid | Verify JWT_SECRET in .env matches all services |
| Database connection failed | Check POSTGRES_* env variables |
| Https cert warning | Normal for self-signed. Use `-k` with curl |
| Can't access frontend | Check nginx is running: `docker compose ps nginx` |

═════════════════════════════════════════════════════════════════

### 📊 Test Accounts

| Email | Password | Role | Access |
|-------|----------|------|--------|
| alice@lab.local | alice123 | member | Tasks |
| bob@lab.local | bob456 | member | Tasks |
| admin@lab.local | adminpass | admin | Tasks + Logs |

═════════════════════════════════════════════════════════════════

### 🔗 API Endpoints Summary

```
Auth Service:
  POST   /api/auth/login              Login
  POST   /api/auth/register           Register
  GET    /api/auth/verify             Verify token

Task Service (requires JWT):
  GET    /api/tasks                   List all
  POST   /api/tasks                   Create
  GET    /api/tasks/:id               Get one
  PUT    /api/tasks/:id               Update
  DELETE /api/tasks/:id               Delete

Log Service (admin only, requires JWT):
  GET    /api/logs                    Get logs
  GET    /api/logs/stats              Statistics
  GET    /api/logs/health             Health check
```

═════════════════════════════════════════════════════════════════

### 🍕 Smart Setups

```bash
# Development (foreground, see all logs)
docker compose up --build

# Production (background)
docker compose up -d --build

# Monitor specific service
docker compose logs -f --tail=50 task-service

# Full system health check
docker compose ps
docker compose logs --grep "error"

# Database query
docker compose exec postgres psql -U postgres -d taskdb -c \
  "SELECT * FROM users LIMIT 5;"

# Restart single service
docker compose restart auth-service

# Pull fresh images
docker compose pull
docker compose up --build
```

═════════════════════════════════════════════════════════════════

### ⚠️ Before Production

1. Change `JWT_SECRET` to random 32+ chars
   ```bash
   openssl rand -base64 32
   ```

2. Change `POSTGRES_PASSWORD` to complex password

3. Replace self-signed certificates
   - Update `/nginx/certs/cert.pem`
   - Update `/nginx/certs/key.pem`

4. Update `POSTGRES_USER` to non-default user

5. Enable logging and monitoring

6. Configure database backups

═════════════════════════════════════════════════════════════════

### 📞 Help Resources

1. **Check logs**: `docker compose logs -f`
2. **Read docs**: SETUP.md has detailed info
3. **Config help**: ENV_REFERENCE.md for variables
4. **Tech details**: CONFIG_VERIFICATION.md

═════════════════════════════════════════════════════════════════

**Status**: ✅ READY FOR DEPLOYMENT
**Reference**: https://github.com/se-rmutl/engse207/tree/main/final/set2
**Generated**: 2026-03-16

═════════════════════════════════════════════════════════════════
