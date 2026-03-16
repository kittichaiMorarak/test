# Environment Variables Reference

## Current .env File Contents

This document explains each environment variable and how it's used.

### Database Configuration

```env
POSTGRES_DB=taskdb
```
- **Used By**: PostgreSQL, auth-service, task-service, log-service
- **Purpose**: Name of the PostgreSQL database to create and use
- **Value**: `taskdb`
- **Type**: String (alphanumeric)

```env
POSTGRES_USER=postgres
```
- **Used By**: PostgreSQL, auth-service, task-service, log-service
- **Purpose**: PostgreSQL user for database access
- **Value**: `postgres`
- **Type**: String
- **Note**: This is the default postgres superuser

```env
POSTGRES_PASSWORD=postgres123
```
- **Used By**: PostgreSQL, auth-service, task-service, log-service
- **Purpose**: Password for POSTGRES_USER
- **Value**: `postgres123`
- **Type**: String (min 8 chars recommended for production)
- **⚠️ Security**: Change before deploying to production!

### JWT Configuration

```env
JWT_SECRET=mysecretkey
```
- **Used By**: auth-service (sign tokens), task-service (verify tokens), log-service (verify admin tokens)
- **Purpose**: Secret key for JWT signing and verification
- **Value**: `mysecretkey`
- **Requirements**:
  - Must be same across ALL services
  - Min 32 characters recommended for production
  - Should be cryptographically random
  - Keep secret - never commit actual value to public repos
- **⚠️ Security**:
  - MUST be changed before production
  - Example strong secret: `openssl rand -base64 32`

```env
JWT_EXPIRES=1h
```
- **Used By**: auth-service (when generating tokens)
- **Purpose**: How long JWT tokens remain valid
- **Value**: `1h` (1 hour)
- **Accepted Formats**:
  - Minutes: `30m`
  - Hours: `2h`
  - Days: `7d`
  - Seconds: `3600s`
- **Default**: 1 hour is reasonable for user sessions

---

## Database Connection String

All services connect using these environment variables:

```
postgres://{POSTGRES_USER}:{POSTGRES_PASSWORD}@postgres:5432/{POSTGRES_DB}
```

**Example with current values**:
```
postgres://postgres:postgres123@postgres:5432/taskdb
```

---

## Usage in Each Service

### Auth Service (auth-service/src/db/db.js)
```javascript
const pool = new Pool({
  host: process.env.DB_HOST || 'postgres',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'taskdb',        // Uses POSTGRES_DB
  user: process.env.DB_USER || 'admin',              // Uses POSTGRES_USER
  password: process.env.DB_PASSWORD || 'secret123',  // Uses POSTGRES_PASSWORD
});
```

### JWT Token Generation (auth-service/src/middleware/jwtUtils.js)
```javascript
const secret = process.env.JWT_SECRET || 'default-secret';
const expires = process.env.JWT_EXPIRES || '1h';

const token = jwt.sign(
  { id: user.id, username: user.username, role: user.role },
  secret,
  { expiresIn: expires }
);
```

### Token Verification (task-service/log-service)
```javascript
jwt.verify(token, process.env.JWT_SECRET)
```

---

## Docker Compose Integration

Variables are passed to services via environment section:

```yaml
auth-service:
  environment:
    DB_HOST: postgres
    DB_PORT: 5432
    DB_NAME: ${POSTGRES_DB}        # taskdb
    DB_USER: ${POSTGRES_USER}      # postgres
    DB_PASSWORD: ${POSTGRES_PASSWORD}  # postgres123
    JWT_SECRET: ${JWT_SECRET}      # mysecretkey
    JWT_EXPIRES: ${JWT_EXPIRES}    # 1h
    PORT: 3001
```

---

## Production Recommendations

Before deploying to production, update these values:

### 1. Database Credentials
```env
# Generate strong password (min 16 chars)
POSTGRES_PASSWORD=GenerateRandomString123!@#
POSTGRES_USER=appuser  # Don't use 'postgres' in production
POSTGRES_DB=taskdb_prod
```

### 2. JWT Secret
```env
# Generate with: openssl rand -base64 32
JWT_SECRET=eW91cl9zdHJvbmdfcmFuZG9tX3NlY3JldF9oZXJlX21pbjMy
```

### 3. Token Expiration
```env
# Consider shorter for web, longer for mobile apps
JWT_EXPIRES=24h  # For production (less frequent re-login)
```

### 4. Store in Secrets Manager
For production:
- Use environment secrets management (AWS Secrets Manager, Azure Key Vault, etc.)
- Never commit .env.production to git
- Use .env.example as template with dummy values

---

## Troubleshooting

### "Database connection refused"
Check:
```bash
# Verify .env file exists
ls -la .env

# Verify values
grep POSTGRES .env

# Ensure postgres service is healthy
docker compose ps postgres
```

### "JWT signature invalid"
Check:
- All services have same JWT_SECRET value
- JWT_SECRET in .env matches docker-compose.yml
- Token hasn't expired (JWT_EXPIRES)

```bash
# Check secret consistency
grep JWT_SECRET .env
grep -r "JWT_SECRET" auth-service/src/
```

### Token expires too quickly
Change JWT_EXPIRES:
```env
JWT_EXPIRES=24h  # Longer for better UX
```

---

## Environment Variable Validation

All variables should be validated when services start:

```bash
# Check current values
docker compose exec auth-service env | grep -E "JWT|DB|PORT"

# Check database connection
docker compose exec postgres psql -U postgres -d taskdb -c "SELECT 1"
```

---

## Example Secure .env for Production

```env
# Database Configuration
POSTGRES_DB=taskdb_production
POSTGRES_USER=taskdb_appuser
POSTGRES_PASSWORD=K@mpl3xP@ssw0rd!2024Secure

# JWT Configuration
JWT_SECRET=1kGz9mP4qL7vN2bX8wE5hJ3yU6fR0sT4cV9aW7dQ2eL
JWT_EXPIRES=24h
```

---

## Security Checklist

- [ ] JWT_SECRET is at least 32 random characters
- [ ] POSTGRES_PASSWORD is at least 16 characters with mixed case/numbers/special chars
- [ ] .env file is in .gitignore (never commit real values)
- [ ] .env.example file exists with placeholder values
- [ ] All services receive same JWT_SECRET
- [ ] .env file has restrictive permissions (chmod 600)
- [ ] Regularly rotate JWT_SECRET (requires re-login for all users)
- [ ] Database credentials not logged or exposed
- [ ] HTTPS/TLS enabled in production
- [ ] Rate limiting configured in nginx

---

**Last Updated**: 2026-03-16
**Project**: ENGSE207 Final Lab Set 2
