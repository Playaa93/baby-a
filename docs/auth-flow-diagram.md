# Baby Amalia Authentication Flow

## System Architecture

```
┌─────────────┐         ┌──────────────┐         ┌─────────────────┐
│             │         │              │         │                 │
│  Next.js    │────────▶│  Cloudflare  │────────▶│  Cloudflare D1  │
│  Frontend   │◀────────│   Workers    │◀────────│    Database     │
│             │         │              │         │                 │
└─────────────┘         └──────────────┘         └─────────────────┘
      │                        │                         │
      │                        │                         │
      ▼                        ▼                         ▼
┌─────────────┐         ┌──────────────┐         ┌─────────────────┐
│   React     │         │     JWT      │         │   Users Table   │
│   Hooks     │         │   Tokens     │         │  Sessions Table │
│  useAuth()  │         │   (HS256)    │         │  Baby Access    │
└─────────────┘         └──────────────┘         └─────────────────┘
```

## Authentication Flow Diagrams

### 1. Registration Flow

```
┌─────────┐                 ┌─────────┐                 ┌──────────┐
│ Client  │                 │ Next.js │                 │  Worker  │
│ (React) │                 │   API   │                 │ (D1 DB)  │
└────┬────┘                 └────┬────┘                 └────┬─────┘
     │                           │                           │
     │ POST /api/auth/register   │                           │
     ├──────────────────────────▶│                           │
     │                           │                           │
     │                           │ Forward request           │
     │                           ├──────────────────────────▶│
     │                           │                           │
     │                           │                           │ Validate
     │                           │                           │ input
     │                           │                           │
     │                           │                           │ Check if
     │                           │                           │ user exists
     │                           │                           │
     │                           │                           │ Hash password
     │                           │                           │ (PBKDF2)
     │                           │                           │
     │                           │                           │ Insert user
     │                           │                           │ to DB
     │                           │                           │
     │                           │                           │ Generate JWT
     │                           │                           │ tokens
     │                           │◀──────────────────────────┤
     │                           │                           │
     │◀──────────────────────────┤                           │
     │ { user, tokens }          │                           │
     │                           │                           │
     │ Store tokens in           │                           │
     │ localStorage              │                           │
     │                           │                           │
```

### 2. Login Flow

```
┌─────────┐                 ┌─────────┐                 ┌──────────┐
│ Client  │                 │ Next.js │                 │  Worker  │
│ (React) │                 │   API   │                 │ (D1 DB)  │
└────┬────┘                 └────┬────┘                 └────┬─────┘
     │                           │                           │
     │ POST /api/auth/login      │                           │
     ├──────────────────────────▶│                           │
     │                           │                           │
     │                           │ Forward request           │
     │                           ├──────────────────────────▶│
     │                           │                           │
     │                           │                           │ Rate limit
     │                           │                           │ check (KV)
     │                           │                           │
     │                           │                           │ Fetch user
     │                           │                           │ from DB
     │                           │                           │
     │                           │                           │ Verify password
     │                           │                           │ (PBKDF2)
     │                           │                           │
     │                           │                           │ Generate JWT
     │                           │                           │ tokens
     │                           │◀──────────────────────────┤
     │                           │                           │
     │◀──────────────────────────┤                           │
     │ { user, tokens }          │                           │
     │                           │                           │
     │ Store tokens in           │                           │
     │ localStorage              │                           │
     │                           │                           │
```

### 3. Token Refresh Flow

```
┌─────────┐                 ┌─────────┐                 ┌──────────┐
│ Client  │                 │ Next.js │                 │  Worker  │
│ (React) │                 │   API   │                 │ (D1 DB)  │
└────┬────┘                 └────┬────┘                 └────┬─────┘
     │                           │                           │
     │ Access token expired      │                           │
     │                           │                           │
     │ POST /api/auth/refresh    │                           │
     ├──────────────────────────▶│                           │
     │ { refreshToken }          │                           │
     │                           │ Forward request           │
     │                           ├──────────────────────────▶│
     │                           │                           │
     │                           │                           │ Verify refresh
     │                           │                           │ token (JWT)
     │                           │                           │
     │                           │                           │ Generate new
     │                           │                           │ token pair
     │                           │◀──────────────────────────┤
     │                           │                           │
     │◀──────────────────────────┤                           │
     │ { tokens }                │                           │
     │                           │                           │
     │ Update tokens in          │                           │
     │ localStorage              │                           │
     │                           │                           │
```

### 4. Protected API Request Flow

```
┌─────────┐                 ┌─────────┐                 ┌──────────┐
│ Client  │                 │ Next.js │                 │  Worker  │
│ (React) │                 │   API   │                 │ (D1 DB)  │
└────┬────┘                 └────┬────┘                 └────┬─────┘
     │                           │                           │
     │ GET /api/baby/data        │                           │
     │ Authorization: Bearer JWT │                           │
     ├──────────────────────────▶│                           │
     │                           │                           │
     │                           │ Forward with token        │
     │                           ├──────────────────────────▶│
     │                           │                           │
     │                           │                           │ Extract token
     │                           │                           │ from header
     │                           │                           │
     │                           │                           │ Verify JWT
     │                           │                           │ signature
     │                           │                           │
     │                           │                           │ Check expiry
     │                           │                           │
     │                           │                           │ Extract user
     │                           │                           │ from payload
     │                           │                           │
     │                           │                           │ Check role
     │                           │                           │ permissions
     │                           │                           │
     │                           │                           │ Fetch data
     │                           │◀──────────────────────────┤
     │                           │                           │
     │◀──────────────────────────┤                           │
     │ { data }                  │                           │
     │                           │                           │
```

## Security Features

### 1. Password Security
- **PBKDF2** with 100,000 iterations
- **SHA-256** hashing algorithm
- **128-bit** random salt per password
- **256-bit** hash output
- Timing-safe comparison

### 2. JWT Security
- **HS256** algorithm (HMAC-SHA256)
- **15-minute** access token expiry
- **7-day** refresh token expiry
- Secure signature verification
- No sensitive data in payload

### 3. Rate Limiting
- **5 attempts** per 5 minutes for login
- **3 attempts** per hour for registration
- **10 attempts** per minute for refresh
- IP-based and email-based tracking
- Cloudflare KV storage

### 4. CORS Protection
- Whitelisted origins only
- Credentials allowed for auth
- Preflight request handling
- Secure headers

### 5. Additional Security
- CSRF token validation
- httpOnly cookies (optional)
- Secure cookie flag (production)
- SameSite=Strict cookies
- Input validation
- SQL injection prevention

## Token Structure

### Access Token (JWT)
```json
{
  "header": {
    "alg": "HS256",
    "typ": "JWT"
  },
  "payload": {
    "userId": "uuid-v4",
    "email": "user@example.com",
    "role": "Caregiver",
    "iat": 1234567890,
    "exp": 1234568790
  },
  "signature": "..."
}
```

### Storage
- **Access Token**: localStorage (`baby_amalia_auth_token`)
- **Refresh Token**: localStorage (`baby_amalia_refresh_token`)
- **User Data**: localStorage (`baby_amalia_user`)

## Role-Based Access Control

### Role Hierarchy
1. **Admin** (Level 3)
   - Full system access
   - User management
   - All baby data access
   - Configuration changes

2. **Caregiver** (Level 2)
   - Read/write baby data
   - View shared babies
   - Add activities, feeding, sleep

3. **Viewer** (Level 1)
   - Read-only access
   - View baby data
   - View reports

### Permission Checks
```typescript
// Check if user has permission
hasPermission(userRole, requiredRole)

// Require specific role(s)
requireRole(request, ['Admin', 'Caregiver'])

// Example usage
if (hasPermission('Caregiver', 'Viewer')) {
  // Caregiver has Viewer permissions and more
}
```

## Error Handling

### Error Codes
- `INVALID_CREDENTIALS` (401): Wrong email/password
- `TOKEN_EXPIRED` (401): JWT expired
- `INVALID_TOKEN` (401): Malformed token
- `UNAUTHORIZED` (401): No authentication
- `FORBIDDEN` (403): Insufficient permissions
- `USER_EXISTS` (409): Email already registered
- `RATE_LIMITED` (429): Too many attempts

### Error Response Format
```json
{
  "error": {
    "code": "INVALID_CREDENTIALS",
    "message": "Invalid email or password"
  }
}
```

## Environment Variables

### Required
- `JWT_SECRET`: Secret key for JWT signing
- `DATABASE_ID`: Cloudflare D1 database ID
- `CLOUDFLARE_WORKER_URL`: Worker endpoint URL

### Optional
- `RATE_LIMIT_KV_ID`: KV namespace for rate limiting
- `NEXT_PUBLIC_APP_URL`: Frontend app URL for CORS

## Deployment Checklist

- [ ] Set strong `JWT_SECRET` via `wrangler secret put JWT_SECRET`
- [ ] Create D1 database: `wrangler d1 create baby_amalia_db`
- [ ] Run database migrations: `wrangler d1 execute baby_amalia_db --file=schema.sql`
- [ ] Create KV namespace: `wrangler kv:namespace create RATE_LIMIT_KV`
- [ ] Update `wrangler.toml` with database ID and KV ID
- [ ] Configure CORS allowed origins
- [ ] Enable HTTPS in production
- [ ] Set up monitoring and logging
- [ ] Test all authentication flows
- [ ] Review security settings

## API Endpoints

| Endpoint | Method | Description | Auth Required |
|----------|--------|-------------|---------------|
| `/api/auth/register` | POST | Create new account | No |
| `/api/auth/login` | POST | Login with credentials | No |
| `/api/auth/refresh` | POST | Refresh access token | No |
| `/api/auth/me` | GET | Get current user | Yes |

## Usage Examples

### React Component
```typescript
import { useAuth } from '@/lib/auth';

function LoginForm() {
  const { login, isLoading } = useAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await login({ email, password });
      // Redirect to dashboard
    } catch (error) {
      // Show error message
    }
  };

  return <form onSubmit={handleSubmit}>...</form>;
}
```

### Protected Route
```typescript
import { useRequireAuth } from '@/lib/auth';

function DashboardPage() {
  const { isAuthenticated, isLoading } = useRequireAuth();

  if (isLoading) return <Loading />;

  return <Dashboard />;
}
```

### API Route with Auth
```typescript
import { withAuth } from '@/lib/auth/middleware';

export const GET = withAuth(
  async (request, payload) => {
    // payload contains { userId, email, role }
    const data = await fetchUserData(payload.userId);
    return Response.json({ data });
  },
  { requiredRoles: ['Admin', 'Caregiver'] }
);
```
