# User Service - Implementation Guide

## 📋 Overview

The User Service manages user profile data in isolation, following the **Database-per-Service pattern**.

**Key Characteristics**:
- Dedicated PostgreSQL database (user-db)
- Manages user_profiles table
- Auto-creates profiles on first login
- Requires mutual JWT authentication

---

## 🏗️ Architecture

```
Client → Nginx (API Gateway) → User Service
                                     ↓
                                  user-db
                                     ↓
                             user_profiles table
```

### Service Characteristics

| Property | Value |
|----------|-------|
| **Port** | 3003 |
| **Database** | user-db |
| **Auth** | JWT (shared JWT_SECRET) |
| **Pattern** | Database-per-Service |

---

## 🗄️ Database Schema

```sql
CREATE TABLE user_profiles (
  id            SERIAL PRIMARY KEY,
  user_id       INTEGER UNIQUE NOT NULL,
  username      VARCHAR(50),
  email         VARCHAR(100),
  role          VARCHAR(20) DEFAULT 'member',
  display_name  VARCHAR(100),
  bio           TEXT,
  avatar_url    VARCHAR(255),
  created_at    TIMESTAMP DEFAULT NOW(),
  updated_at    TIMESTAMP DEFAULT NOW()
);
```

**Key Relationships**:
- `user_id` → `users.id` in auth-service (via JWT payload `sub`)
- One profile per user (UNIQUE constraint)

---

## 📚 Required Files

```
user-service/
├── Dockerfile              ✅ Created
├── package.json           ✅ Created
├── init.sql               ✅ Created
└── src/
    ├── index.js           ✅ Created
    ├── db/
    │   └── db.js          ✅ Created
    ├── middleware/
    │   ├── authMiddleware.js ✅ Created
    │   └── jwtUtils.js    ✅ Created
    └── routes/
        └── users.js       ✅ Created
```

---

## 🔌 API Endpoints

### 1. Health Check (No Auth)
```http
GET /api/users/health
```

**Response**:
```json
{
  "status": "ok",
  "service": "user-service",
  "timestamp": "2026-03-16T12:00:00.000Z"
}
```

---

### 2. Get My Profile (Requires JWT)
```http
GET /api/users/me
Authorization: Bearer <JWT_TOKEN>
```

**Auto-Create Behavior**:
- If profile doesn't exist, create one with JWT data
- `sub` → `user_id`
- `username` → `username`
- `email` → `email`
- `role` → `role`

**Response**:
```json
{
  "id": 1,
  "user_id": 1,
  "username": "alice",
  "email": "alice@lab.local",
  "role": "member",
  "display_name": "alice",
  "bio": null,
  "avatar_url": null,
  "created_at": "2026-03-16T12:00:00.000Z",
  "updated_at": "2026-03-16T12:00:00.000Z"
}
```

---

### 3. Update My Profile (Requires JWT)
```http
PUT /api/users/me
Authorization: Bearer <JWT_TOKEN>
Content-Type: application/json

{
  "display_name": "Alice Smith",
  "bio": "Software Engineer",
  "avatar_url": "https://example.com/avatar.jpg"
}
```

**Updatable Fields**:
- `display_name` - Display name (optional)
- `bio` - User biography (optional)
- `avatar_url` - Avatar URL (optional)

**Response**:
```json
{
  "message": "Profile updated successfully",
  "profile": {
    "id": 1,
    "user_id": 1,
    "username": "alice",
    "email": "alice@lab.local",
    "role": "member",
    "display_name": "Alice Smith",
    "bio": "Software Engineer",
    "avatar_url": "https://example.com/avatar.jpg",
    "created_at": "2026-03-16T12:00:00.000Z",
    "updated_at": "2026-03-16T12:01:00.000Z"
  }
}
```

---

### 4. Get All Users (Requires JWT + Admin)
```http
GET /api/users?limit=50&offset=0
Authorization: Bearer <ADMIN_JWT_TOKEN>
```

**Query Parameters**:
- `limit` - Max results (default: 100, max: 1000)
- `offset` - Pagination offset (default: 0)

**Response**:
```json
{
  "profiles": [
    {
      "id": 1,
      "user_id": 1,
      "username": "alice",
      "email": "alice@lab.local",
      "role": "member",
      "display_name": "alice",
      "bio": null,
      "avatar_url": null,
      "created_at": "2026-03-16T12:00:00.000Z",
      "updated_at": "2026-03-16T12:00:00.000Z"
    }
  ],
  "total": 3,
  "limit": 50,
  "offset": 0,
  "count": 1
}
```

---

### 5. Get User Profile by ID (Requires JWT)
```http
GET /api/users/:userId
Authorization: Bearer <JWT_TOKEN>
```

**Authorization**:
- Admin can view all profiles
- Regular users can only view their own profile

**Response**: Same as GET /api/users/me

---

## 🚀 Quick Start

### 1. Build the Service
```bash
cd /Users/k/engs207-final-lab2-67543210012-0-67543210007-0-/Set1
docker compose build user-service
```

### 2. Start the Service
```bash
docker compose up -d user-service
```

### 3. Verify Health
```bash
curl -X GET http://localhost:3003/api/users/health
```

**Expected Output**:
```json
{
  "status": "ok",
  "service": "user-service",
  "timestamp": "2026-03-16T12:00:00.000Z"
}
```

### 4. Check Logs
```bash
docker compose logs -f user-service
```

---

## 🔐 JWT Authentication

### Token Structure
```javascript
{
  "sub": 1,           // user.id from auth-service
  "email": "alice@lab.local",
  "username": "alice",
  "role": "member",
  "iat": 1234567890,
  "exp": 1234571490
}
```

### Shared JWT_SECRET
- All services use the same `JWT_SECRET`
- Configured in `.env` file
- Current value: `mysecretkey` (development only)

### How to Get JWT Token
```bash
curl -X POST https://localhost/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"alice@lab.local","password":"alice123"}' \
  -k
```

**Response**:
```json
{
  "message": "Login สำเร็จ",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": { ... }
}
```

---

## 🧪 Testing Examples

### Test 1: Create Profile (Auto-create via GET)
```bash
TOKEN="<your_jwt_token>"

curl -X GET https://localhost/api/users/me \
  -H "Authorization: Bearer $TOKEN" \
  -k
```

### Test 2: Update Profile
```bash
curl -X PUT https://localhost/api/users/me \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "display_name": "Alice Smith",
    "bio": "Backend Engineer"
  }' \
  -k
```

### Test 3: View All Users (Admin)
```bash
ADMIN_TOKEN="<admin_jwt_token>"

curl -X GET "https://localhost/api/users?limit=10" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -k
```

### Test 4: View Specific User
```bash
curl -X GET https://localhost/api/users/1 \
  -H "Authorization: Bearer $TOKEN" \
  -k
```

---

## 🐛 Troubleshooting

### Issue: "Connection refused"
```bash
# Check if service is running
docker compose ps user-service

# View logs
docker compose logs user-service

# Check if user-db is running
docker compose ps user-db
```

### Issue: "JWT invalid"
```bash
# Verify JWT_SECRET matches auth-service
grep JWT_SECRET .env

# Check token expiration
# Tokens expire after 1 hour (JWT_EXPIRES=1h)
# Log in again to get a new token
```

### Issue: "Profile not found"
```bash
# Ensure you called GET /api/users/me first
# This auto-creates the profile

curl -X GET https://localhost/api/users/me \
  -H "Authorization: Bearer $TOKEN" \
  -k
```

### Issue: "Cannot connect to user-db"
```bash
# Check database is running
docker compose ps user-db

# Check database health
docker compose logs user-db

# Verify environment variables
docker compose exec user-service env | grep DB_
```

---

## 📊 Docker Compose Configuration

```yaml
user-service:
  build: ./user-service
  environment:
    DB_HOST:      user-db
    DB_PORT:      5432
    DB_NAME:      userdb
    DB_USER:      admin
    DB_PASSWORD:  secret
    JWT_SECRET:   ${JWT_SECRET}
    PORT:         3003
  depends_on:
    user-db: { condition: service_healthy }
  networks: [taskboard-net]
  restart: unless-stopped

user-db:
  image: postgres:15-alpine
  environment:
    POSTGRES_DB:       userdb
    POSTGRES_USER:     admin
    POSTGRES_PASSWORD: secret
  volumes:
    - user_db_data:/var/lib/postgresql/data
    - ./user-service/init.sql:/docker-entrypoint-initdb.d/init.sql
  healthcheck:
    test: ["CMD-SHELL", "pg_isready -U admin -d userdb"]
    interval: 10s
    timeout:  5s
    retries:  5
  networks: [taskboard-net]
```

---

## 🔗 Integration with Other Services

### Auth Service → User Service
1. User logs in via auth-service
2. JWT token generated with `sub = user.id`
3. User calls GET /api/users/me via user-service
4. Profile auto-created if doesn't exist

### Nginx → User Service
```nginx
location /api/users {
  proxy_pass http://user-service:3003;
  proxy_set_header Authorization $http_authorization;
  proxy_set_header X-Real-IP $remote_addr;
  proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
}
```

---

## ⚠️ Key Implementation Notes

1. **Auto-Create Profile**: Profile is created automatically on first GET /api/users/me
2. **user_id is INTEGER**: From JWT's `sub` field (not string)
3. **Shared JWT_SECRET**: All services must use same secret
4. **Database Per Service**: Each service has its own PostgreSQL instance
5. **No Foreign Keys**: user_id references are semantic, not enforced (due to separate databases)

---

## 📈 Performance Considerations

### Indexes Created
- `idx_user_profiles_user_id` - Fast lookup by user_id
- `idx_user_profiles_username` - Fast lookup by username

### Query Optimization
- Limit pagination to max 1000 results
- Use parameterized queries to prevent SQL injection
- Connection pooling with sensible defaults

---

## 🔒 Security Measures

- ✅ JWT-based authentication
- ✅ Role-based access control (admin only for GET /users)
- ✅ Parameterized SQL queries
- ✅ Proper HTTP status codes
- ✅ Error messages don't leak sensitive info

---

## 📝 Environment Variables

| Variable | Value | Purpose |
|----------|-------|---------|
| DB_HOST | user-db | Database hostname |
| DB_PORT | 5432 | Database port |
| DB_NAME | userdb | Database name |
| DB_USER | admin | Database user |
| DB_PASSWORD | secret | Database password |
| JWT_SECRET | mysecretkey | JWT signing secret (shared) |
| PORT | 3003 | Service port |

---

## 📞 Common Tasks

### Restart Service
```bash
docker compose restart user-service
```

### View Service Logs
```bash
docker compose logs -f user-service
```

### Connect to Database
```bash
docker compose exec user-db psql -U admin -d userdb
```

### Query Profiles
```bash
docker compose exec user-db psql -U admin -d userdb -c \
  "SELECT * FROM user_profiles;"
```

---

**Status**: ✅ Implementation Complete
**Date**: 2026-03-16
**Follow**: Database-per-Service Pattern (ENGSE207 Final Lab Set 2)
