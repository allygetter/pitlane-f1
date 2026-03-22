# PitLane — Setup & Deployment Guide

## Prerequisites

- Node.js 20+
- PostgreSQL 15+
- npm or pnpm
- (Optional) Redis for caching at scale

---

## 1. Clone & Install

```bash
git clone <your-repo>
cd pitlane

# Install backend deps
cd backend && npm install

# Install frontend deps
cd ../frontend && npm install
```

---

## 2. Environment Variables

### Backend — `backend/.env`

```env
# ── Database ─────────────────────────────────────────────
DATABASE_URL="postgresql://user:password@localhost:5432/pitlane"

# ── JWT (generate with: openssl rand -base64 64) ─────────
JWT_SECRET="your-super-secret-jwt-key-min-32-chars"
JWT_REFRESH_SECRET="your-refresh-secret-different-from-above"
JWT_EXPIRES_IN="15m"
JWT_REFRESH_EXPIRES_IN="7d"

# ── Server ────────────────────────────────────────────────
PORT=4000
NODE_ENV=development
FRONTEND_URL="http://localhost:3000"

# ── File Storage (AWS S3 or compatible) ──────────────────
S3_BUCKET="pitlane-uploads"
S3_REGION="us-east-1"
S3_ACCESS_KEY="your-aws-access-key"
S3_SECRET_KEY="your-aws-secret-key"

# ── Cache (Optional Redis for 1M+ users) ─────────────────
REDIS_URL="redis://localhost:6379"

# ── Ergast API ────────────────────────────────────────────
ERGAST_BASE_URL="https://ergast.com/api/f1"
```

### Frontend — `frontend/.env.local`

```env
NEXT_PUBLIC_API_URL="http://localhost:4000"
```

---

## 3. Database Setup

```bash
cd backend

# Run migrations
npx prisma migrate dev --name init

# Generate Prisma client
npx prisma generate

# Optional: seed initial data
npm run db:seed

# Open Prisma Studio (visual DB browser)
npm run db:studio
```

---

## 4. Run Development Servers

```bash
# Terminal 1 — Backend
cd backend
npm run dev
# API running at http://localhost:4000

# Terminal 2 — Frontend
cd frontend
npm run dev
# App running at http://localhost:3000
```

---

## 5. Ergast F1 Data Sync

The first time you visit any season page, PitLane automatically
fetches and caches data from the Ergast API. You can also run
a manual sync:

```bash
# In backend directory
npx tsx src/utils/seed.ts
```

The seed script will:
- Sync all seasons (1950–2024)
- Sync the current season's races
- Sync recent race results

---

## 6. Production Deployment

### Option A: Docker Compose

```bash
# Build and start all services
docker-compose up -d

# Run migrations
docker-compose exec api npx prisma migrate deploy
```

### Option B: Manual (VPS / EC2)

**Backend:**
```bash
cd backend
npm run build
npm start
```

**Frontend:**
```bash
cd frontend
npm run build
npm start
```

**Reverse Proxy (nginx):**
```nginx
server {
    server_name pitlane.io;

    location / {
        proxy_pass http://localhost:3000;
        proxy_set_header X-Real-IP $remote_addr;
    }

    location /api/ {
        proxy_pass http://localhost:4000;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

### Option C: Railway / Render / Fly.io

Both services auto-detect Next.js and Node.js apps.

1. Push code to GitHub
2. Connect repo in Railway/Render
3. Add all environment variables via dashboard
4. Set build command: `npm run build`
5. Set start command: `npm start`

---

## 7. Scaling to 1M+ Users

### Database
```sql
-- Additional indexes for high traffic
CREATE INDEX CONCURRENTLY idx_race_logs_race_id ON "RaceLog"("raceId");
CREATE INDEX CONCURRENTLY idx_activities_created ON "Activity"("createdAt" DESC);
CREATE INDEX CONCURRENTLY idx_reviews_race_likes ON "Review"("raceId", "likeCount" DESC);

-- Partition activities table by month at scale
-- Consider read replicas for user feed queries
```

### Caching Strategy
```
L1: In-memory (node-cache)   — 60s TTL for trending/top-rated
L2: Redis                    — 5min TTL for race details, profiles
L3: CDN (Cloudflare)         — Static assets, API responses with cache headers
```

### Horizontal Scaling
```
Load Balancer (Nginx / ALB)
     ├── API Server 1 (Node.js)
     ├── API Server 2 (Node.js)
     └── API Server N (Node.js)
           │
     PostgreSQL Primary ──► Read Replica(s)
           │
         Redis Cluster (shared state)
```

---

## 8. Security Checklist

- [x] bcrypt password hashing (12 rounds)
- [x] JWT in HTTP-only, Secure, SameSite cookies
- [x] Separate access (15m) + refresh (7d) tokens
- [x] Helmet.js security headers
- [x] CORS configured for specific origin
- [x] Rate limiting on auth routes (20/15min)
- [x] Global rate limit (500/15min)
- [x] Input validation with express-validator
- [x] SQL injection protection via Prisma ORM
- [x] Environment variable validation at startup
- [ ] Add CSRF token for state-changing requests
- [ ] Enable 2FA via TOTP
- [ ] Audit logging for admin actions
- [ ] Content Security Policy headers

---

## 9. TypeScript Config

### `backend/tsconfig.json`
```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "CommonJS",
    "lib": ["ES2022"],
    "outDir": "./dist",
    "rootDir": "./src",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "resolveJsonModule": true
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist"]
}
```

### `frontend/tsconfig.json`
```json
{
  "compilerOptions": {
    "target": "ES2017",
    "lib": ["dom", "dom.iterable", "esnext"],
    "allowJs": true,
    "skipLibCheck": true,
    "strict": true,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "preserve",
    "incremental": true,
    "plugins": [{ "name": "next" }],
    "paths": {
      "@/*": ["./src/*"]
    }
  },
  "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx"],
  "exclude": ["node_modules"]
}
```
