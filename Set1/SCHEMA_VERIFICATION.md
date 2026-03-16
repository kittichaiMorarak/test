# Database Schema Verification

## Project Architecture: Database-per-Service Pattern

This document verifies that the database schemas are implemented according to the requirements for Set 2.

---

## Database Configuration

### Environment Variables (.env)
```
POSTGRES_DB=appdb
POSTGRES_USER=postgres
POSTGRES_PASSWORD=postgres123
JWT_SECRET=mysecretkey
JWT_EXPIRES=1h
```

Each service uses the same `POSTGRES_DB` (appdb) to keep database names consistent across all services.

---

## Schema Implementation

### 1. Auth-DB (auth-service/init.sql)

**Tables:**
- `users` - Authentication and user credentials
- `logs` - Service logs

**Schema:**
```sql
-- USERS TABLE
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  username VARCHAR(50) UNIQUE NOT NULL,
  email VARCHAR(100) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(20) DEFAULT 'member',
  created_at TIMESTAMP DEFAULT NOW(),
  last_login TIMESTAMP
);

-- LOGS TABLE
CREATE TABLE logs (
  id SERIAL PRIMARY KEY,
  level VARCHAR(10) NOT NULL,
  event VARCHAR(100) NOT NULL,
  user_id INTEGER,
  message TEXT,
  meta JSONB,
  created_at TIMESTAMP DEFAULT NOW()
);
```

**Seed Data:**
- alice@lab.local / alice123 (member)
- bob@lab.local / bob456 (member)
- admin@lab.local / adminpass (admin)

**Purpose:** Stores user authentication credentials and auth-service logs

---

### 2. Task-DB (task-service/init.sql)

**Tables:**
- `tasks` - User tasks only (no cross-database foreign keys)
- `logs` - Service logs

**Schema:**
```sql
-- TASKS TABLE
CREATE TABLE tasks (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL,
  title VARCHAR(200) NOT NULL,
  description TEXT,
  status VARCHAR(20) DEFAULT 'TODO',
  priority VARCHAR(10) DEFAULT 'medium',
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- LOGS TABLE
CREATE TABLE logs (
  id SERIAL PRIMARY KEY,
  level VARCHAR(10) NOT NULL,
  event VARCHAR(100) NOT NULL,
  user_id INTEGER,
  message TEXT,
  meta JSONB,
  created_at TIMESTAMP DEFAULT NOW()
);
```

**Key Features:**
- `user_id` is INTEGER (references auth-service users.id, no direct foreign key)
- No cross-database constraints
- Self-contained logging

**Purpose:** Stores task data and task-service logs

---

### 3. User-DB (user-service/init.sql)

**Tables:**
- `user_profiles` - User profile information
- `logs` - Service logs

**Schema:**
```sql
-- USER PROFILES TABLE
CREATE TABLE user_profiles (
  id SERIAL PRIMARY KEY,
  user_id INTEGER UNIQUE NOT NULL,
  username VARCHAR(50),
  email VARCHAR(100),
  role VARCHAR(20) DEFAULT 'member',
  display_name VARCHAR(100),
  bio TEXT,
  avatar_url VARCHAR(255),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- LOGS TABLE
CREATE TABLE logs (
  id SERIAL PRIMARY KEY,
  level VARCHAR(10) NOT NULL,
  event VARCHAR(100) NOT NULL,
  user_id INTEGER,
  message TEXT,
  meta JSONB,
  created_at TIMESTAMP DEFAULT NOW()
);
```

**Key Features:**
- `user_id` is INTEGER (references auth-service users.id, no direct foreign key)
- No created_at timestamp (only updated_at)
- Profiles synced from auth-service on user creation

**Purpose:** Stores user profiles and user-service logs

---

### 4. Log-DB (log-service/init.sql)

**Tables:**
- `logs` - Aggregated logs from all services

**Schema:**
```sql
-- LOGS TABLE
CREATE TABLE logs (
  id SERIAL PRIMARY KEY,
  level VARCHAR(10) NOT NULL,
  event VARCHAR(100) NOT NULL,
  user_id INTEGER,
  message TEXT,
  meta JSONB,
  created_at TIMESTAMP DEFAULT NOW()
);
```

**Purpose:** Central logging aggregation for all services

---

## Key Requirements Verification

✅ **Requirement 1: Database-per-Service Pattern**
- ✓ auth-db: users + logs tables
- ✓ task-db: tasks + logs tables
- ✓ user-db: user_profiles + logs tables
- ✓ log-db: logs table

✅ **Requirement 2: No Cross-Database Foreign Keys**
- ✓ user_id remains INTEGER (no FK constraints across databases)
- ✓ Each service maintains logical references only
- ✓ Database isolation enforced

✅ **Requirement 3: Environment Variables**
- ✓ POSTGRES_DB=appdb
- ✓ POSTGRES_USER=postgres
- ✓ POSTGRES_PASSWORD=postgres123
- ✓ JWT_SECRET=mysecretkey
- ✓ JWT_EXPIRES=1h

✅ **Requirement 4: Test Data**
- ✓ Three test users in auth-db
- ✓ Users have valid bcrypt password hashes
- ✓ Role-based access (member vs admin)

---

## Docker Compose Configuration

### Services

| Service | Database | Port | Init Script |
|---------|----------|------|------------|
| auth-db | PostgreSQL 15 | 5432 | auth-service/init.sql |
| user-db | PostgreSQL 15 | 5432 | user-service/init.sql |
| task-db | PostgreSQL 15 | 5432 | task-service/init.sql |
| log-db | PostgreSQL 15 | 5432 | log-service/init.sql |
| auth-service | Node.js | 3001 | - |
| user-service | Node.js | 3003 | - |
| task-service | Node.js | 3002 | - |
| log-service | Node.js | 3004 | - |
| frontend | Static | - | - |
| nginx | API Gateway | 80/443 | - |

### Environment Variable Propagation

All services receive environment variables from `.env`:
- Database credentials: `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`
- JWT configuration: `JWT_SECRET`, `JWT_EXPIRES`
- Service ports: `PORT`

---

## Running the Project

```bash
# 1. Update .env if needed
cat .env

# 2. Build and start all services
docker compose up --build

# 3. Verify databases are initialized
docker exec set1-auth-db-1 psql -U postgres -d appdb -c "\dt"

# 4. Test authentication
curl -X POST http://localhost:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"alice@lab.local","password":"alice123"}'

# 5. Verify JWT token works
# Take the token from response and use in Authorization header
curl -H "Authorization: Bearer <token>" http://localhost/api/users/me
```

---

## File Locations

- `.env` - Environment variables
- `auth-service/init.sql` - Auth database schema
- `user-service/init.sql` - User database schema
- `task-service/init.sql` - Task database schema
- `log-service/init.sql` - Log database schema
- `db/init.sql` - **DEPRECATED** (old unified schema, no longer used)

---

## Migration Notes

**Previous State (Incorrect):**
- Single unified database with all tables
- Mixed responsibilities in one database
- Inconsistent environment variable usage

**Current State (Corrected):**
- ✓ Database-per-service pattern
- ✓ Clear separation of concerns
- ✓ Environment variables for all databases
- ✓ No cross-database foreign keys
- ✓ Consistent schema structure

---

## Verification Checklist

- [ ] `.env` file configured correctly
- [ ] `docker compose up --build` succeeds
- [ ] All services are healthy
- [ ] Auth service can register/login users
- [ ] Task service creates tasks correctly
- [ ] User service syncs profiles
- [ ] Log service records all events
- [ ] Nginx gateway routes traffic correctly
- [ ] Frontend loads successfully
