# Baby Amalia Authentication Setup Guide

## Quick Start

This guide will help you set up the complete JWT authentication system for Baby Amalia using Cloudflare Workers and D1.

## Prerequisites

- Node.js 18+ installed
- Cloudflare account (free tier works)
- Wrangler CLI installed: `npm install -g wrangler`
- Logged into Cloudflare: `wrangler login`

## Step-by-Step Setup

### 1. Database Setup

Create the D1 database:

```bash
# Navigate to workers directory
cd workers

# Create D1 database
wrangler d1 create baby-amalia-db

# Copy the database_id from output and update wrangler.toml
# Replace the empty database_id value with your actual ID
```

Run the database migrations:

```bash
# Create users table and indexes
wrangler d1 execute baby-amalia-db --file=schema.sql

# Verify tables were created
wrangler d1 execute baby-amalia-db --command="SELECT name FROM sqlite_master WHERE type='table'"
```

### 2. KV Namespace Setup (Optional but Recommended)

Create KV namespace for rate limiting:

```bash
# Create rate limiting KV namespace
wrangler kv:namespace create "RATE_LIMIT_KV"

# For development preview
wrangler kv:namespace create "RATE_LIMIT_KV" --preview

# Update wrangler.toml with the namespace IDs
```

### 3. Set JWT Secret

Generate a strong secret and set it:

```bash
# Generate a random secret (use your preferred method)
# Example using Node.js:
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"

# Set the secret (DO NOT commit this to git)
wrangler secret put JWT_SECRET
# Paste your generated secret when prompted
```

### 4. Environment Variables

Update `wrangler.toml` with your configuration:

```toml
# Update these values:
[[d1_databases]]
binding = "DB"
database_name = "baby-amalia-db"
database_id = "your-actual-database-id-here"

[[kv_namespaces]]
binding = "RATE_LIMIT_KV"
id = "your-kv-namespace-id"
preview_id = "your-preview-kv-namespace-id"
```

### 5. Deploy Workers

```bash
# Install dependencies
npm install

# Test locally
npm run dev

# Deploy to Cloudflare
wrangler deploy

# Or deploy with environment
wrangler deploy --env production
```

### 6. Configure Next.js Frontend

Add environment variables to `.env.local`:

```bash
# Cloudflare Worker URL (get from wrangler deploy output)
CLOUDFLARE_WORKER_URL=https://baby-amalia-api.your-subdomain.workers.dev

# Or for custom domain
CLOUDFLARE_WORKER_URL=https://api.baby-amalia.com

# JWT Secret (same as Workers)
JWT_SECRET=your-same-jwt-secret-here

# App URL for CORS
NEXT_PUBLIC_APP_URL=https://baby-amalia.com
```

### 7. Test Authentication

Test the authentication endpoints:

```bash
# Register new user
curl -X POST https://your-worker.workers.dev/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "Test123!@#",
    "name": "Test User",
    "role": "Caregiver"
  }'

# Login
curl -X POST https://your-worker.workers.dev/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "Test123!@#"
  }'

# Get current user (use token from login response)
curl -X GET https://your-worker.workers.dev/api/auth/me \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"

# Refresh token
curl -X POST https://your-worker.workers.dev/api/auth/refresh \
  -H "Content-Type: application/json" \
  -d '{
    "refreshToken": "YOUR_REFRESH_TOKEN"
  }'
```

## File Structure

```
baby-amalia/
├── lib/auth/                      # Authentication library
│   ├── types.ts                   # TypeScript types
│   ├── jwt.ts                     # JWT token management
│   ├── password.ts                # Password hashing (PBKDF2)
│   ├── middleware.ts              # Auth middleware
│   ├── hooks.ts                   # React hooks
│   ├── rate-limiter.ts            # Rate limiting
│   ├── csrf.ts                    # CSRF protection
│   └── index.ts                   # Main exports
│
├── workers/                       # Cloudflare Workers
│   ├── api/
│   │   └── auth.ts                # Auth API endpoints
│   ├── schema.sql                 # Database schema
│   └── wrangler.toml              # Worker configuration
│
├── app/api/auth/                  # Next.js API routes
│   └── [...route]/
│       └── route.ts               # Proxy to Workers
│
└── docs/                          # Documentation
    ├── auth-flow-diagram.md       # Flow diagrams
    └── auth-setup-guide.md        # This file
```

## Security Checklist

- [x] Strong JWT secret (64+ random bytes)
- [x] PBKDF2 password hashing (100k iterations)
- [x] Rate limiting on login/register
- [x] CORS configuration
- [x] Input validation
- [x] SQL injection prevention
- [x] Token expiration (15min access, 7day refresh)
- [x] Role-based access control
- [ ] HTTPS only in production
- [ ] Security headers
- [ ] Monitoring and alerting

## Usage in React Components

### Login Form

```tsx
'use client';

import { useState } from 'react';
import { useAuth } from '@/lib/auth';

export default function LoginPage() {
  const { login, isLoading } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    try {
      await login({ email, password });
      window.location.href = '/dashboard';
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <input
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="Email"
        required
      />
      <input
        type="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        placeholder="Password"
        required
      />
      {error && <div className="error">{error}</div>}
      <button type="submit" disabled={isLoading}>
        {isLoading ? 'Logging in...' : 'Login'}
      </button>
    </form>
  );
}
```

### Protected Page

```tsx
'use client';

import { useRequireAuth, useUser } from '@/lib/auth';

export default function DashboardPage() {
  const { isAuthenticated, isLoading } = useRequireAuth('/login');
  const user = useUser();

  if (isLoading) {
    return <div>Loading...</div>;
  }

  return (
    <div>
      <h1>Welcome, {user?.name}</h1>
      <p>Role: {user?.role}</p>
      {/* Your dashboard content */}
    </div>
  );
}
```

### Role-Based Component

```tsx
'use client';

import { useHasRole } from '@/lib/auth';

export default function AdminPanel() {
  const isAdmin = useHasRole('Admin');

  if (!isAdmin) {
    return <div>Access denied. Admin only.</div>;
  }

  return (
    <div>
      {/* Admin controls */}
    </div>
  );
}
```

## Troubleshooting

### Issue: "Invalid token signature"

**Solution**: Ensure the same JWT_SECRET is used in both Workers and Next.js

```bash
# Check Workers secret
wrangler secret list

# Verify .env.local has the same secret
cat .env.local | grep JWT_SECRET
```

### Issue: "CORS error"

**Solution**: Update CORS origins in wrangler.toml

```toml
[vars]
CORS_ORIGINS = "http://localhost:3000,https://baby-amalia.com"
```

### Issue: "Database not found"

**Solution**: Verify database_id in wrangler.toml matches your D1 database

```bash
# List your D1 databases
wrangler d1 list

# Update wrangler.toml with correct database_id
```

### Issue: "Rate limit not working"

**Solution**: Ensure KV namespace is created and bound

```bash
# Create KV namespace if missing
wrangler kv:namespace create "RATE_LIMIT_KV"

# Update wrangler.toml with the namespace ID
```

### Issue: "Token refresh fails"

**Solution**: Check refresh token hasn't expired (7 days default)

```typescript
// Client-side: Handle expired refresh token
try {
  await refresh();
} catch (error) {
  // Redirect to login
  window.location.href = '/login';
}
```

## Database Management

### View Users

```bash
# List all users
wrangler d1 execute baby-amalia-db --command="SELECT id, email, name, role FROM users"
```

### Delete User

```bash
# Delete specific user
wrangler d1 execute baby-amalia-db --command="DELETE FROM users WHERE email='test@example.com'"
```

### Update User Role

```bash
# Change user role
wrangler d1 execute baby-amalia-db --command="UPDATE users SET role='Admin' WHERE email='user@example.com'"
```

### View Login Attempts

```bash
# Recent login attempts
wrangler d1 execute baby-amalia-db --command="SELECT * FROM login_attempts ORDER BY attempted_at DESC LIMIT 10"
```

## Monitoring

### Check Worker Logs

```bash
# Tail worker logs
wrangler tail

# Tail with filters
wrangler tail --format=pretty --status=error
```

### Monitor Rate Limits

```bash
# View rate limit KV entries
wrangler kv:key list --binding=RATE_LIMIT_KV
```

### Check Database Size

```bash
# Get database info
wrangler d1 info baby-amalia-db
```

## Production Deployment

### Pre-deployment Checklist

1. **Security**
   - [ ] Strong JWT_SECRET set via `wrangler secret put`
   - [ ] CORS origins restricted to your domain
   - [ ] Rate limiting enabled
   - [ ] HTTPS enforced

2. **Database**
   - [ ] D1 database created
   - [ ] Schema applied
   - [ ] Backups configured

3. **Configuration**
   - [ ] wrangler.toml updated with production values
   - [ ] Environment variables set
   - [ ] Custom domain configured (optional)

4. **Testing**
   - [ ] All auth flows tested
   - [ ] Rate limiting verified
   - [ ] Token refresh working
   - [ ] Role permissions enforced

### Deploy Command

```bash
# Deploy to production
wrangler deploy --env production

# Verify deployment
curl https://api.baby-amalia.com/api/auth/me

# Monitor for errors
wrangler tail --env production
```

## Cost Estimation (Cloudflare Free Tier)

- **D1 Database**:
  - 5GB storage (free)
  - 5M rows read/day (free)
  - 100k rows written/day (free)

- **Workers**:
  - 100k requests/day (free)
  - 10ms CPU time per request

- **KV Storage**:
  - 1GB storage (free)
  - 100k reads/day (free)
  - 1k writes/day (free)

**Estimated capacity**:
- ~100k authentications per day
- ~10k new registrations per day
- ~1M database operations per day

All well within free tier limits!

## Next Steps

1. Integrate authentication with your app
2. Create user management UI
3. Add password reset flow
4. Implement email verification
5. Add OAuth providers (optional)
6. Set up session management
7. Configure logging and monitoring

## Support

For issues or questions:
- Check the authentication flow diagram: `docs/auth-flow-diagram.md`
- Review error codes in `lib/auth/types.ts`
- Test endpoints with the provided curl commands
- Check Cloudflare Dashboard for worker logs

## License

MIT License - See LICENSE file for details
