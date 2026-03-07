# 🛒 eCommerce Backend — Full Build Instructions
> Next.js 14 (App Router) · PostgreSQL · Prisma · Docker · PayPal · NextAuth · Redis · Resend · Cloudinary

---

## 📋 Table of Contents
1. [Tech Stack & Third-Party Services](#tech-stack)
2. [Project Setup](#project-setup)
3. [Docker Setup](#docker-setup)
4. [Environment Variables](#environment-variables)
5. [Database — Prisma Schema](#database--prisma-schema)
6. [Authentication](#authentication)
7. [RBAC — Roles & Permissions](#rbac--roles--permissions)
8. [File Structure Rules](#file-structure-rules)
9. [API Routes](#api-routes)
10. [Controllers](#controllers)
11. [Services](#services)
12. [Models](#models)
13. [Middleware](#middleware)
14. [Validators](#validators)
15. [Payment Layer (Provider-Agnostic)](#payment-layer)
16. [Caching Strategy — Redis](#caching-strategy--redis)
17. [Email — Resend](#email--resend)
18. [Image Storage — Cloudinary](#image-storage--cloudinary)
19. [Reviews System](#reviews-system)
20. [Coupon System](#coupon-system)
21. [Seller Dashboard](#seller-dashboard)
22. [Security Checklist](#security-checklist)
23. [Testing](#testing)

---

## 1. Tech Stack

### Core
| Layer | Technology |
|---|---|
| Framework | Next.js 14 (App Router) |
| Language | TypeScript (strict mode) |
| Database | PostgreSQL 16 |
| ORM | Prisma 5 |
| Cache | Redis 7 (self-hosted via Docker) |
| Auth | NextAuth v5 (email/password + Google OAuth) |
| Containerization | Docker + Docker Compose |

### Third-Party Services
| Purpose | Service | Notes |
|---|---|---|
| Payments | **PayPal** (JS SDK v2) | Abstract behind `IPaymentProvider` interface — swap-ready |
| Email | **Resend** | Transactional emails via React Email templates |
| Image Storage | **Cloudinary** | Product images, review images |
| DB Admin GUI | **pgAdmin 4** | Docker service |
| Validation | **Zod** | All inputs validated at route entry |
| Rate Limiting | **`@upstash/ratelimit` + Redis** | Per-IP and per-user |
| Logging | **Pino** | Structured JSON logs |
| Password Hashing | **bcryptjs** | Never store plain passwords |
| CSRF | **`csrf-csrf`** | CSRF token on all mutations |
| Helmet equiv. | **Next.js headers config** | Security headers in `next.config.ts` |

### Why PayPal is abstracted
> The payment layer uses an `IPaymentProvider` interface. PayPal is the current implementation. To switch to Stripe later, create `lib/payments/stripe.ts` implementing the same interface and change one line in `services/payment.service.ts`. Zero other changes needed.

---

## 2. Project Setup

```bash
# 1. Create Next.js project
npx create-next-app@latest my-ecommerce --typescript --app --no-tailwind --src-dir no

# 2. Install all dependencies
npm install \
  @prisma/client prisma \
  next-auth@beta \
  @auth/prisma-adapter \
  zod \
  bcryptjs \
  jsonwebtoken \
  resend \
  @react-email/components \
  cloudinary \
  @paypal/paypal-js \
  ioredis \
  pino pino-pretty \
  slugify \
  csrf-csrf \
  @upstash/ratelimit \
  uuid

npm install -D \
  @types/bcryptjs \
  @types/jsonwebtoken \
  @types/uuid \
  ts-node \
  jest \
  @types/jest \
  ts-jest \
  supertest \
  @types/supertest

# 3. Init Prisma
npx prisma init
```

---

## 3. Docker Setup

### 3.1 File Structure for Docker
```
my-ecommerce/
├── docker/
│   ├── Dockerfile.dev
│   ├── Dockerfile.prod
│   └── nginx/
│       └── nginx.conf          # prod only
├── docker-compose.yml          # development
├── docker-compose.prod.yml     # production
├── .dockerignore
└── .env.local                  # never committed
```

### 3.2 `.dockerignore`
```dockerignore
node_modules
.next
.env*
!.env.example
npm-debug.log
.git
.gitignore
README.md
coverage
tests
*.test.ts
.DS_Store
```

### 3.3 `Dockerfile.dev`
```dockerfile
FROM node:20-alpine

WORKDIR /app

# Install dependencies first (cache layer)
COPY package*.json ./
RUN npm ci

# Copy source
COPY . .

# Generate Prisma client
RUN npx prisma generate

EXPOSE 3000

CMD ["npm", "run", "dev"]
```

### 3.4 `Dockerfile.prod`
```dockerfile
FROM node:20-alpine AS deps
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production

FROM node:20-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npx prisma generate
RUN npm run build

FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/node_modules/.prisma ./node_modules/.prisma

USER nextjs
EXPOSE 3000
ENV PORT 3000

CMD ["node", "server.js"]
```

### 3.5 `docker-compose.yml` (Development)
```yaml
version: '3.9'

services:
  app:
    build:
      context: .
      dockerfile: docker/Dockerfile.dev
    container_name: ecommerce_app_dev
    ports:
      - "3000:3000"
    volumes:
      - .:/app
      - /app/node_modules        # prevent host node_modules override
      - /app/.next               # prevent host .next override
    environment:
      - DATABASE_URL=postgresql://postgres:postgres@postgres:5432/ecommerce_dev
      - REDIS_URL=redis://redis:6379
    env_file:
      - .env.local
    depends_on:
      postgres:
        condition: service_healthy
      redis:
        condition: service_healthy
    networks:
      - ecommerce_net

  postgres:
    image: postgres:16-alpine
    container_name: ecommerce_postgres_dev
    restart: unless-stopped
    environment:
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: postgres
      POSTGRES_DB: ecommerce_dev
    ports:
      - "5432:5432"
    volumes:
      - postgres_dev_data:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U postgres"]
      interval: 10s
      timeout: 5s
      retries: 5
    networks:
      - ecommerce_net

  redis:
    image: redis:7-alpine
    container_name: ecommerce_redis_dev
    restart: unless-stopped
    ports:
      - "6379:6379"
    volumes:
      - redis_dev_data:/data
    command: redis-server --appendonly yes
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 10s
      timeout: 5s
      retries: 5
    networks:
      - ecommerce_net

  pgadmin:
    image: dpage/pgadmin4:latest
    container_name: ecommerce_pgadmin_dev
    restart: unless-stopped
    environment:
      PGADMIN_DEFAULT_EMAIL: admin@admin.com
      PGADMIN_DEFAULT_PASSWORD: admin
    ports:
      - "5050:80"
    depends_on:
      - postgres
    networks:
      - ecommerce_net

  prisma-studio:
    build:
      context: .
      dockerfile: docker/Dockerfile.dev
    container_name: ecommerce_prisma_studio
    command: npx prisma studio
    ports:
      - "5555:5555"
    env_file:
      - .env.local
    environment:
      - DATABASE_URL=postgresql://postgres:postgres@postgres:5432/ecommerce_dev
    depends_on:
      postgres:
        condition: service_healthy
    networks:
      - ecommerce_net

volumes:
  postgres_dev_data:
  redis_dev_data:

networks:
  ecommerce_net:
    driver: bridge
```

### 3.6 `docker-compose.prod.yml` (Production)
```yaml
version: '3.9'

services:
  app:
    build:
      context: .
      dockerfile: docker/Dockerfile.prod
    container_name: ecommerce_app_prod
    restart: unless-stopped
    expose:
      - "3000"
    env_file:
      - .env.production
    depends_on:
      postgres:
        condition: service_healthy
      redis:
        condition: service_healthy
    networks:
      - ecommerce_net

  nginx:
    image: nginx:alpine
    container_name: ecommerce_nginx
    restart: unless-stopped
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./docker/nginx/nginx.conf:/etc/nginx/nginx.conf:ro
      - ./docker/nginx/certs:/etc/nginx/certs:ro
    depends_on:
      - app
    networks:
      - ecommerce_net

  postgres:
    image: postgres:16-alpine
    container_name: ecommerce_postgres_prod
    restart: unless-stopped
    environment:
      POSTGRES_USER: ${POSTGRES_USER}
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD}
      POSTGRES_DB: ${POSTGRES_DB}
    volumes:
      - postgres_prod_data:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U ${POSTGRES_USER}"]
      interval: 10s
      timeout: 5s
      retries: 5
    networks:
      - ecommerce_net
    # NOTE: No exposed ports in prod — only internal network access

  redis:
    image: redis:7-alpine
    container_name: ecommerce_redis_prod
    restart: unless-stopped
    volumes:
      - redis_prod_data:/data
    command: redis-server --appendonly yes --requirepass ${REDIS_PASSWORD}
    healthcheck:
      test: ["CMD", "redis-cli", "-a", "${REDIS_PASSWORD}", "ping"]
      interval: 10s
      timeout: 5s
      retries: 5
    networks:
      - ecommerce_net

volumes:
  postgres_prod_data:
  redis_prod_data:

networks:
  ecommerce_net:
    driver: bridge
```

### 3.7 Docker Commands Reference
```bash
# ── DEVELOPMENT ──
docker compose up -d                          # Start all services
docker compose down                           # Stop all services
docker compose down -v                        # Stop + delete volumes (fresh DB)
docker compose logs -f app                    # Follow app logs
docker compose exec app npx prisma migrate dev  # Run migrations inside container
docker compose exec app npx prisma db seed     # Run seed inside container

# ── PRODUCTION ──
docker compose -f docker-compose.prod.yml up -d --build
docker compose -f docker-compose.prod.yml down

# ── PRISMA inside Docker ──
docker compose exec app npx prisma migrate deploy   # Apply migrations (prod)
docker compose exec app npx prisma generate         # Regenerate client
docker compose exec app npx prisma studio           # Open Prisma Studio (dev only)
```

---

## 4. Environment Variables

### `.env.example`
```env
# ── App ──
NODE_ENV=development
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=your-super-secret-32-char-min

# ── Database ──
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/ecommerce_dev
POSTGRES_USER=postgres
POSTGRES_PASSWORD=postgres
POSTGRES_DB=ecommerce_dev

# ── Redis ──
REDIS_URL=redis://localhost:6379
REDIS_PASSWORD=                        # leave empty for dev, set for prod

# ── Google OAuth ──
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=

# ── PayPal ──
PAYPAL_CLIENT_ID=
PAYPAL_CLIENT_SECRET=
PAYPAL_MODE=sandbox                    # sandbox | live
PAYPAL_WEBHOOK_ID=

# ── Resend ──
RESEND_API_KEY=re_xxxxxxxxxxxx
RESEND_FROM_EMAIL=noreply@yourdomain.com

# ── Cloudinary ──
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=

# ── Security ──
JWT_SECRET=your-jwt-secret-min-32-chars
CSRF_SECRET=your-csrf-secret-min-32-chars
RATE_LIMIT_MAX=100                     # requests per window
RATE_LIMIT_WINDOW=60                   # seconds

# ── App Config ──
MAX_FILE_SIZE_MB=5
ALLOWED_IMAGE_TYPES=image/jpeg,image/png,image/webp
```

---

## 5. Database — Prisma Schema

### `prisma/schema.prisma`
```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

// ─────────────── ENUMS ───────────────
enum Role {
  ADMIN
  SELLER
  STAFF       // under a Seller
  CUSTOMER
}

enum OrderStatus {
  PENDING
  CONFIRMED
  PROCESSING
  SHIPPED
  DELIVERED
  CANCELLED
  REFUNDED
}

enum PaymentStatus {
  PENDING
  COMPLETED
  FAILED
  REFUNDED
}

enum CouponType {
  PERCENTAGE
  FIXED
}

// ─────────────── USER ───────────────
model User {
  id              String    @id @default(cuid())
  email           String    @unique
  emailVerified   DateTime?
  password        String?   // null for OAuth users
  name            String?
  avatar          String?
  role            Role      @default(CUSTOMER)
  sellerId        String?   // for STAFF: which seller they belong to
  seller          User?     @relation("SellerStaff", fields: [sellerId], references: [id])
  staff           User[]    @relation("SellerStaff")
  isActive        Boolean   @default(true)
  createdAt       DateTime  @default(now())
  updatedAt       DateTime  @updatedAt

  // Relations
  accounts        Account[]
  sessions        Session[]
  addresses       Address[]
  orders          Order[]
  reviews         Review[]
  cart            Cart?
  products        Product[] @relation("SellerProducts")

  @@index([email])
  @@index([role])
}

// NextAuth required models
model Account {
  id                String  @id @default(cuid())
  userId            String
  type              String
  provider          String
  providerAccountId String
  refresh_token     String? @db.Text
  access_token      String? @db.Text
  expires_at        Int?
  token_type        String?
  scope             String?
  id_token          String? @db.Text
  session_state     String?
  user              User    @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@unique([provider, providerAccountId])
}

model Session {
  id           String   @id @default(cuid())
  sessionToken String   @unique
  userId       String
  expires      DateTime
  user         User     @relation(fields: [userId], references: [id], onDelete: Cascade)
}

model VerificationToken {
  identifier String
  token      String   @unique
  expires    DateTime

  @@unique([identifier, token])
}

// ─────────────── ADDRESS ───────────────
model Address {
  id          String   @id @default(cuid())
  userId      String
  user        User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  label       String?  // "Home", "Office", etc.
  fullName    String
  phone       String
  street      String
  city        String
  state       String
  postalCode  String
  country     String
  isDefault   Boolean  @default(false)
  createdAt   DateTime @default(now())

  orders      Order[]  @relation("OrderShippingAddress")

  @@index([userId])
}

// ─────────────── CATEGORY ───────────────
model Category {
  id          String     @id @default(cuid())
  name        String     @unique
  slug        String     @unique
  description String?
  image       String?
  parentId    String?
  parent      Category?  @relation("SubCategories", fields: [parentId], references: [id])
  children    Category[] @relation("SubCategories")
  products    Product[]
  createdAt   DateTime   @default(now())

  @@index([slug])
}

// ─────────────── PRODUCT ───────────────
model Product {
  id          String    @id @default(cuid())
  name        String
  slug        String    @unique
  description String    @db.Text
  price       Decimal   @db.Decimal(10, 2)
  comparePrice Decimal? @db.Decimal(10, 2)  // original price for sale display
  images      String[]  // Cloudinary URLs
  sellerId    String
  seller      User      @relation("SellerProducts", fields: [sellerId], references: [id])
  categoryId  String
  category    Category  @relation(fields: [categoryId], references: [id])
  isActive    Boolean   @default(true)
  isFeatured  Boolean   @default(false)
  createdAt   DateTime  @default(now())
  updatedAt   DateTime  @updatedAt

  inventory   Inventory?
  orderItems  OrderItem[]
  cartItems   CartItem[]
  reviews     Review[]

  @@index([slug])
  @@index([sellerId])
  @@index([categoryId])
}

// ─────────────── INVENTORY ───────────────
model Inventory {
  id        String   @id @default(cuid())
  productId String   @unique
  product   Product  @relation(fields: [productId], references: [id], onDelete: Cascade)
  quantity  Int      @default(0)
  reserved  Int      @default(0)  // in active carts/orders
  sku       String?  @unique
  updatedAt DateTime @updatedAt
}

// ─────────────── CART ───────────────
model Cart {
  id        String     @id @default(cuid())
  userId    String     @unique
  user      User       @relation(fields: [userId], references: [id], onDelete: Cascade)
  items     CartItem[]
  createdAt DateTime   @default(now())
  updatedAt DateTime   @updatedAt
}

model CartItem {
  id        String   @id @default(cuid())
  cartId    String
  cart      Cart     @relation(fields: [cartId], references: [id], onDelete: Cascade)
  productId String
  product   Product  @relation(fields: [productId], references: [id])
  quantity  Int
  createdAt DateTime @default(now())

  @@unique([cartId, productId])
}

// ─────────────── ORDER ───────────────
model Order {
  id              String        @id @default(cuid())
  userId          String
  user            User          @relation(fields: [userId], references: [id])
  addressId       String?
  shippingAddress Address?      @relation("OrderShippingAddress", fields: [addressId], references: [id])
  status          OrderStatus   @default(PENDING)
  subtotal        Decimal       @db.Decimal(10, 2)
  discount        Decimal       @default(0) @db.Decimal(10, 2)
  shippingFee     Decimal       @default(0) @db.Decimal(10, 2)
  total           Decimal       @db.Decimal(10, 2)
  couponId        String?
  coupon          Coupon?       @relation(fields: [couponId], references: [id])
  notes           String?
  createdAt       DateTime      @default(now())
  updatedAt       DateTime      @updatedAt

  items           OrderItem[]
  payment         Payment?

  @@index([userId])
  @@index([status])
}

model OrderItem {
  id        String   @id @default(cuid())
  orderId   String
  order     Order    @relation(fields: [orderId], references: [id], onDelete: Cascade)
  productId String
  product   Product  @relation(fields: [productId], references: [id])
  quantity  Int
  unitPrice Decimal  @db.Decimal(10, 2)  // price snapshot at time of order
  total     Decimal  @db.Decimal(10, 2)
}

// ─────────────── PAYMENT ───────────────
model Payment {
  id              String        @id @default(cuid())
  orderId         String        @unique
  order           Order         @relation(fields: [orderId], references: [id])
  provider        String        // "paypal" | "stripe" — future-proof
  providerOrderId String?       // PayPal order ID
  providerTxId    String?       // PayPal capture/transaction ID
  status          PaymentStatus @default(PENDING)
  amount          Decimal       @db.Decimal(10, 2)
  currency        String        @default("USD")
  metadata        Json?         // raw provider response
  createdAt       DateTime      @default(now())
  updatedAt       DateTime      @updatedAt

  @@index([providerTxId])
}

// ─────────────── COUPON ───────────────
model Coupon {
  id              String     @id @default(cuid())
  code            String     @unique
  type            CouponType
  value           Decimal    @db.Decimal(10, 2)  // % or fixed amount
  minOrderAmount  Decimal?   @db.Decimal(10, 2)
  maxDiscount     Decimal?   @db.Decimal(10, 2)  // cap for percentage coupons
  usageLimit      Int?       // total uses allowed
  usageCount      Int        @default(0)
  perUserLimit    Int        @default(1)
  startsAt        DateTime?
  expiresAt       DateTime?
  isActive        Boolean    @default(true)
  createdAt       DateTime   @default(now())

  orders          Order[]

  @@index([code])
}

// ─────────────── REVIEW ───────────────
model Review {
  id        String   @id @default(cuid())
  productId String
  product   Product  @relation(fields: [productId], references: [id], onDelete: Cascade)
  userId    String
  user      User     @relation(fields: [userId], references: [id])
  rating    Int      // 1–5
  title     String?
  body      String   @db.Text
  images    String[] // Cloudinary URLs
  isVerified Boolean @default(false)  // purchased the product
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  @@unique([productId, userId])  // one review per user per product
  @@index([productId])
}
```

---

## 6. Authentication

### Strategy
- **NextAuth v5** with `@auth/prisma-adapter`
- **Credentials provider** — email + password (bcrypt hashed)
- **Google OAuth** — provider in `authOptions`
- **Email verification** — token stored in `VerificationToken`, sent via Resend
- **JWT strategy** — stateless sessions with short expiry + refresh logic

### `lib/auth/authOptions.ts`
```typescript
// Configure NextAuth with:
// - PrismaAdapter(prisma)
// - GoogleProvider with GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET
// - CredentialsProvider: find user by email, compare bcrypt hash
// - callbacks.jwt: attach role, sellerId, id to token
// - callbacks.session: expose role, sellerId on session.user
// - session strategy: "jwt"
// - pages: { signIn: "/login", error: "/auth/error" }
```

### `lib/auth/jwt.ts`
```typescript
// signToken(payload)  — signs with JWT_SECRET, 15min expiry
// verifyToken(token)  — verifies, throws on expired/invalid
// signRefreshToken()  — 7d expiry, stored in httpOnly cookie
```

### `lib/auth/permissions.ts`
```typescript
// canAccess(userRole: Role, requiredRoles: Role[]): boolean
// Role hierarchy: ADMIN > SELLER > STAFF > CUSTOMER
```

---

## 7. RBAC — Roles & Permissions

### Role Matrix
| Action | ADMIN | SELLER | STAFF | CUSTOMER |
|---|:---:|:---:|:---:|:---:|
| Manage all users | ✅ | ❌ | ❌ | ❌ |
| Manage all products | ✅ | ❌ | ❌ | ❌ |
| Manage own products | ✅ | ✅ | ✅* | ❌ |
| View own orders | ✅ | ✅ | ✅* | ✅ |
| Update order status | ✅ | ✅ | ✅* | ❌ |
| Manage coupons | ✅ | ✅ | ❌ | ❌ |
| View admin dashboard | ✅ | ❌ | ❌ | ❌ |
| View seller dashboard | ✅ | ✅ | ✅* | ❌ |
| Manage categories | ✅ | ❌ | ❌ | ❌ |
| Write reviews | ❌ | ❌ | ❌ | ✅ |

> *STAFF can only act on their parent Seller's resources. Enforced by checking `user.sellerId === resource.sellerId`.

### `middleware/rbac.middleware.ts`
```typescript
// requireRole(...roles: Role[]) middleware factory
// 1. Extract session from request
// 2. Check user.role is in allowed roles
// 3. For STAFF: additionally verify sellerId scope
// 4. Attach user to request context
// 5. Return 401 if unauthenticated, 403 if unauthorized
```

---

## 8. File Structure Rules

> Follow these strictly to keep the codebase maintainable:

- **Route files** (`app/api/**/route.ts`) — **only** import from controllers. No business logic.
- **Controllers** — parse request, call service, return response via `apiResponse`. No DB calls.
- **Services** — all business logic lives here. Calls models. Never touches `req`/`res`.
- **Models** — only Prisma queries. No logic, no HTTP, no auth.
- **Middleware** — runs before controllers. Auth, RBAC, validation, rate limiting.
- **`lib/`** — third-party SDK config only. No business logic.
- **`utils/`** — pure helper functions. No side effects.

---

## 9. API Routes

### Route → Controller Mapping

```
POST   /api/auth/register              → auth.controller.register
POST   /api/auth/verify-email          → auth.controller.verifyEmail
GET    /api/auth/[...nextauth]         → NextAuth handler

GET    /api/products                   → product.controller.getAll
POST   /api/products                   → product.controller.create        [SELLER, ADMIN]
GET    /api/products/[id]              → product.controller.getOne
PUT    /api/products/[id]              → product.controller.update        [SELLER, ADMIN]
DELETE /api/products/[id]              → product.controller.delete        [SELLER, ADMIN]

GET    /api/categories                 → category.controller.getAll
POST   /api/categories                 → category.controller.create       [ADMIN]
PUT    /api/categories/[id]            → category.controller.update       [ADMIN]
DELETE /api/categories/[id]            → category.controller.delete       [ADMIN]

GET    /api/cart                       → cart.controller.get              [AUTH]
POST   /api/cart                       → cart.controller.addItem          [AUTH]
PUT    /api/cart/[itemId]              → cart.controller.updateItem       [AUTH]
DELETE /api/cart/[itemId]              → cart.controller.removeItem       [AUTH]

GET    /api/orders                     → order.controller.getAll          [AUTH]
POST   /api/orders                     → order.controller.create          [CUSTOMER]
GET    /api/orders/[id]                → order.controller.getOne          [AUTH]
PUT    /api/orders/[id]/status         → order.controller.updateStatus    [SELLER, ADMIN]

POST   /api/payments/checkout          → payment.controller.checkout      [AUTH]
POST   /api/payments/webhook           → payment.controller.webhook       [PUBLIC, verified]

GET    /api/users                      → user.controller.getAll           [ADMIN]
GET    /api/users/[id]                 → user.controller.getOne           [ADMIN, SELF]
PUT    /api/users/[id]                 → user.controller.update           [ADMIN, SELF]
DELETE /api/users/[id]                 → user.controller.delete           [ADMIN]

GET    /api/admin/dashboard            → admin.controller.getDashboard    [ADMIN]
GET    /api/admin/reports              → admin.controller.getReports      [ADMIN]

GET    /api/products/[id]/reviews      → review.controller.getAll
POST   /api/products/[id]/reviews      → review.controller.create        [CUSTOMER, verified purchase]
PUT    /api/reviews/[id]               → review.controller.update        [OWNER, ADMIN]
DELETE /api/reviews/[id]               → review.controller.delete        [OWNER, ADMIN]

GET    /api/coupons                    → coupon.controller.getAll         [ADMIN, SELLER]
POST   /api/coupons                    → coupon.controller.create         [ADMIN, SELLER]
POST   /api/coupons/validate           → coupon.controller.validate       [AUTH]
PUT    /api/coupons/[id]               → coupon.controller.update         [ADMIN, SELLER]
DELETE /api/coupons/[id]               → coupon.controller.delete         [ADMIN, SELLER]

GET    /api/seller/dashboard           → seller.controller.getDashboard   [SELLER, STAFF]
GET    /api/seller/orders              → seller.controller.getOrders      [SELLER, STAFF]
GET    /api/seller/products            → seller.controller.getProducts    [SELLER, STAFF]
POST   /api/seller/staff               → seller.controller.addStaff       [SELLER]
DELETE /api/seller/staff/[id]          → seller.controller.removeStaff    [SELLER]

GET    /api/addresses                  → address.controller.getAll        [AUTH]
POST   /api/addresses                  → address.controller.create        [AUTH]
PUT    /api/addresses/[id]             → address.controller.update        [AUTH, OWNER]
DELETE /api/addresses/[id]             → address.controller.delete        [AUTH, OWNER]
PUT    /api/addresses/[id]/default     → address.controller.setDefault    [AUTH, OWNER]
```

---

## 10. Controllers

### Pattern — every controller follows this exact shape:
```typescript
// controllers/product.controller.ts
import { NextRequest } from "next/server";
import { apiResponse } from "@/utils/apiResponse";
import { asyncHandler } from "@/utils/asyncHandler";
import { ProductService } from "@/services/product.service";

const productService = new ProductService();

export const getAll = asyncHandler(async (req: NextRequest) => {
  const { searchParams } = new URL(req.url);
  const page = Number(searchParams.get("page")) || 1;
  const limit = Number(searchParams.get("limit")) || 20;
  const data = await productService.getAll({ page, limit });
  return apiResponse.success(data);
});

export const create = asyncHandler(async (req: NextRequest) => {
  const body = await req.json();
  const user = req.user; // attached by auth middleware
  const product = await productService.create(body, user);
  return apiResponse.created(product);
});
```

### All controllers to implement:
- `auth.controller.ts` — register, verifyEmail
- `product.controller.ts` — getAll, getOne, create, update, delete, uploadImages
- `category.controller.ts` — getAll, getOne, create, update, delete
- `cart.controller.ts` — get, addItem, updateItem, removeItem, clear
- `order.controller.ts` — getAll, getOne, create, updateStatus, cancel
- `payment.controller.ts` — checkout, capturePayment, webhook, refund
- `user.controller.ts` — getAll, getOne, update, delete, updateAvatar
- `inventory.controller.ts` — get, update, bulkUpdate
- `shipping.controller.ts` — calculateFee, getTracking
- `admin.controller.ts` — getDashboard, getReports, manageUsers
- `review.controller.ts` — getAll, getOne, create, update, delete
- `coupon.controller.ts` — getAll, create, validate, update, delete
- `seller.controller.ts` — getDashboard, getOrders, getProducts, manageStaff
- `address.controller.ts` — getAll, create, update, delete, setDefault

---

## 11. Services

### All services to implement:

#### `auth.service.ts`
```
- register(data): hash password, create user, send verification email
- verifyEmail(token): find token, mark emailVerified, delete token
- requestPasswordReset(email): generate token, send email via Resend
- resetPassword(token, newPassword): verify token, hash, update
```

#### `product.service.ts`
```
- getAll(filters, pagination): query with cache (Redis TTL 5min)
- getOne(id | slug): cache per product (TTL 10min), invalidate on update
- create(data, user): validate seller ownership, upload images to Cloudinary, create with inventory
- update(id, data, user): check ownership, invalidate cache
- delete(id, user): soft delete (set isActive=false), invalidate cache
- uploadImages(files): upload to Cloudinary, return URLs
```

#### `cart.service.ts`
```
- get(userId): fetch cart with products
- addItem(userId, productId, qty): check inventory, add or increment
- updateItem(userId, itemId, qty): validate stock
- removeItem(userId, itemId)
- clear(userId)
- reserveStock(cartItems): decrement inventory.reserved
- releaseStock(cartItems): increment back on cart abandon
```

#### `order.service.ts`
```
- create(userId, data): validate cart, apply coupon, calculate totals,
  reserve stock, create order + items, clear cart, send confirmation email
- getAll(userId, filters): paginated, filter by status
- getOne(id, userId): with items and payment
- updateStatus(id, status, actorUser): RBAC check, update, send notification email
- cancel(id, userId): only PENDING orders, release stock, refund if paid
```

#### `payment.service.ts`
```
- checkout(orderId): calls IPaymentProvider.createOrder()
- capture(orderId, providerOrderId): calls IPaymentProvider.captureOrder()
- handleWebhook(payload, headers): verify signature, update payment + order status
- refund(paymentId, amount): calls IPaymentProvider.refund()
```

#### `coupon.service.ts`
```
- validate(code, userId, orderTotal): check active, not expired,
  usage limits, per-user limit, min order amount
- apply(couponId, orderTotal): calculate discount (% with maxDiscount cap, or fixed)
- incrementUsage(couponId)
- create/update/delete: SELLER creates for their store, ADMIN global
```

#### `review.service.ts`
```
- getAll(productId, pagination): with avg rating aggregation
- create(data, userId): verify user purchased product (check OrderItems),
  upload images to Cloudinary, set isVerified flag
- update(id, userId, data): ownership check
- delete(id, userId, userRole): owner or admin
- getProductRating(productId): avg + distribution (cached)
```

#### `cache.service.ts`
```
- get<T>(key): Redis GET with JSON.parse
- set(key, value, ttlSeconds): Redis SET EX
- del(key | pattern): Redis DEL or SCAN+DEL for patterns
- invalidateProduct(id): del product:${id} and products:*
- invalidateCart(userId): del cart:${userId}
```

#### `email.service.ts`
```
- sendOrderConfirmation(order, user)
- sendPasswordReset(user, token)
- sendEmailVerification(user, token)
- sendShippingUpdate(order, trackingInfo)
- sendSellerNewOrder(seller, order)
// All use Resend + React Email templates in lib/email/templates/
```

#### `notification.service.ts`
```
- notifyOrderStatusChange(order): email to customer
- notifyNewOrder(order): email to seller
- notifyLowStock(product, qty): email to seller/admin
```

---

## 12. Models

### Pattern — thin Prisma wrappers only:
```typescript
// models/product.model.ts
import { prisma } from "@/lib/db/prisma";
import type { Prisma } from "@prisma/client";

export class ProductModel {
  findAll(args: Prisma.ProductFindManyArgs) {
    return prisma.product.findMany(args);
  }
  findById(id: string) {
    return prisma.product.findUnique({ where: { id } });
  }
  create(data: Prisma.ProductCreateInput) {
    return prisma.product.create({ data });
  }
  update(id: string, data: Prisma.ProductUpdateInput) {
    return prisma.product.update({ where: { id }, data });
  }
  delete(id: string) {
    return prisma.product.update({ where: { id }, data: { isActive: false } });
  }
  count(where: Prisma.ProductWhereInput) {
    return prisma.product.count({ where });
  }
}
```

> Implement the same pattern for: User, Category, Cart, Order, OrderItem, Payment, Inventory, Coupon, Review, Address

---

## 13. Middleware

### `middleware/auth.middleware.ts`
```typescript
// 1. Extract Bearer token from Authorization header OR session cookie
// 2. Verify JWT via lib/auth/jwt.ts
// 3. Fetch user from DB (or Redis cache)
// 4. Attach to req.user
// 5. Throw 401 if missing/invalid
```

### `middleware/rbac.middleware.ts`
```typescript
// requireRole(...roles: Role[])
// Factory that returns a middleware checking req.user.role
// STAFF scope check: if role === STAFF, verify sellerId matches resource
```

### `middleware/validate.middleware.ts`
```typescript
// validate(schema: ZodSchema)
// Parses req.json() through Zod schema
// Returns 422 with field errors on failure
// Attaches parsed data to req.validatedBody
```

### `middleware/rateLimit.middleware.ts`
```typescript
// Uses ioredis + sliding window algorithm
// Per-IP: 100 req/min general
// Auth endpoints: 10 req/min (stricter)
// Returns 429 with Retry-After header
```

### `middleware/errorHandler.middleware.ts`
```typescript
// Catches all thrown errors
// Maps to HTTP status codes:
//   ZodError → 422
//   AuthError → 401
//   ForbiddenError → 403
//   NotFoundError → 404
//   ConflictError → 409
//   PaymentError → 402
//   Default → 500
// Never leaks stack traces in production
```

### `middleware/logging.middleware.ts`
```typescript
// Pino logger
// Logs: method, url, status, duration, userId (if authed)
// Dev: pretty print
// Prod: JSON structured
```

### `middleware.ts` (Next.js root)
```typescript
// Runs on every request before routes
// 1. Security headers (CSP, HSTS, X-Frame-Options, etc.)
// 2. CSRF token validation on mutations (POST, PUT, DELETE, PATCH)
// 3. Route-based auth check (protect /api/* except public routes)
```

---

## 14. Validators

### All Zod schemas — example pattern:
```typescript
// validators/product.validator.ts
import { z } from "zod";

export const createProductSchema = z.object({
  name: z.string().min(3).max(200),
  description: z.string().min(10),
  price: z.number().positive(),
  comparePrice: z.number().positive().optional(),
  categoryId: z.string().cuid(),
  inventory: z.object({
    quantity: z.number().int().min(0),
    sku: z.string().optional(),
  }),
});

export const updateProductSchema = createProductSchema.partial();
export const productQuerySchema = z.object({
  page: z.coerce.number().default(1),
  limit: z.coerce.number().max(100).default(20),
  category: z.string().optional(),
  minPrice: z.coerce.number().optional(),
  maxPrice: z.coerce.number().optional(),
  sort: z.enum(["price_asc", "price_desc", "newest", "rating"]).optional(),
  search: z.string().optional(),
});
```

> Implement validators for: auth, product, category, cart, order, payment, review, coupon, address

---

## 15. Payment Layer

### `IPaymentProvider` Interface — `lib/payments/types.ts`
```typescript
export interface IPaymentProvider {
  createOrder(params: CreateOrderParams): Promise<ProviderOrder>;
  captureOrder(providerOrderId: string): Promise<CaptureResult>;
  refund(transactionId: string, amount: number): Promise<RefundResult>;
  verifyWebhook(payload: string, headers: Record<string, string>): boolean;
}
```

### `lib/payments/paypal.ts`
```typescript
// Implements IPaymentProvider using PayPal REST SDK
// Uses PAYPAL_CLIENT_ID, PAYPAL_CLIENT_SECRET, PAYPAL_MODE
// createOrder → POST /v2/checkout/orders
// captureOrder → POST /v2/checkout/orders/:id/capture
// refund → POST /v2/payments/captures/:id/refund
// verifyWebhook → verify PayPal-Transmission-Sig header against PAYPAL_WEBHOOK_ID

// To switch to Stripe later:
// 1. Create lib/payments/stripe.ts implementing IPaymentProvider
// 2. Change one import in services/payment.service.ts
// Done ✅
```

### Webhook Security
```
- Verify PayPal-Transmission-Sig against webhook payload
- Use raw body (not parsed JSON) for signature verification
- Idempotency: check if payment event already processed before acting
- Return 200 immediately, process async to avoid timeout
```

---

## 16. Caching Strategy — Redis

### Cache Keys Convention
```
products:all:{page}:{filters_hash}     TTL: 5min
products:single:{id}                   TTL: 10min
categories:all                         TTL: 30min
cart:{userId}                          TTL: 24hr
order:{id}                             TTL: 5min
review:rating:{productId}              TTL: 10min
user:session:{userId}                  TTL: 15min
rate_limit:{ip}:{endpoint}             TTL: 60s
```

### Invalidation Rules
```
- Product updated/deleted → del products:single:{id} + products:all:*
- Cart modified → del cart:{userId}
- Order status changed → del order:{id}
- New review → del review:rating:{productId}
```

### `lib/db/redis.ts`
```typescript
import Redis from "ioredis";

const redis = new Redis(process.env.REDIS_URL!, {
  password: process.env.REDIS_PASSWORD || undefined,
  maxRetriesPerRequest: 3,
  enableOfflineQueue: false,
});

redis.on("error", (err) => logger.error("Redis error", err));

export { redis };
```

---

## 17. Email — Resend

### `lib/email/mailer.ts`
```typescript
import { Resend } from "resend";
export const resend = new Resend(process.env.RESEND_API_KEY);
```

### Templates (React Email) in `lib/email/templates/`
```
orderConfirmation.tsx    — order summary, items, total, tracking link
passwordReset.tsx        — reset link with 1hr expiry
emailVerification.tsx    — verify link with 24hr expiry
shippingUpdate.tsx       — carrier, tracking number, estimated delivery
sellerNewOrder.tsx       — notify seller of new order
```

### Usage in `email.service.ts`
```typescript
await resend.emails.send({
  from: process.env.RESEND_FROM_EMAIL!,
  to: user.email,
  subject: "Order Confirmed 🎉",
  react: OrderConfirmationEmail({ order, user }),
});
```

---

## 18. Image Storage — Cloudinary

### `lib/storage/cloudinary.ts`
```typescript
import { v2 as cloudinary } from "cloudinary";

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

export async function uploadImage(file: Buffer, folder: string): Promise<string> {
  // Upload to Cloudinary, return secure_url
  // folder: "products" | "reviews" | "avatars"
  // Apply transformations: quality auto, format auto, max 1200px width
}

export async function deleteImage(publicId: string): Promise<void> {
  // cloudinary.uploader.destroy(publicId)
}
```

### In product.service.ts
```
- Accept multipart form data in route
- Validate: max 5MB, types: jpeg/png/webp (from env)
- Upload each image via uploadImage()
- Store returned URLs in Product.images[]
- On product delete: delete all images from Cloudinary
```

---

## 19. Reviews System

### Rules
- Customer must have a **completed order** containing the product to leave a review
- One review per user per product (`@@unique([productId, userId])` in schema)
- Images uploaded to Cloudinary (`reviews/` folder), max 3 images per review
- `isVerified: true` when purchase is confirmed
- Rating 1–5 integer, validated by Zod

### `review.service.ts` key logic
```typescript
// Before creating review:
const hasPurchased = await orderItemModel.exists({
  where: {
    productId,
    order: { userId, status: "DELIVERED" }
  }
});
if (!hasPurchased) throw new ForbiddenError("Must purchase to review");
```

---

## 20. Coupon System

### Coupon Types
| Type | Behavior |
|---|---|
| `PERCENTAGE` | `discount = min(orderTotal * value/100, maxDiscount)` |
| `FIXED` | `discount = min(value, orderTotal)` |

### Validation Chain in `coupon.service.ts`
```
1. Find coupon by code (case-insensitive)
2. isActive === true
3. startsAt <= now <= expiresAt (if set)
4. usageCount < usageLimit (if set)
5. Count user's prior uses < perUserLimit
6. orderTotal >= minOrderAmount (if set)
→ Return calculated discount amount
```

### Apply at checkout
```typescript
// In order.service.ts create():
if (couponCode) {
  const discount = await couponService.validate(couponCode, userId, subtotal);
  await couponService.incrementUsage(couponId);
  order.discount = discount;
}
order.total = subtotal - discount + shippingFee;
```

---

## 21. Seller Dashboard

### What sellers can do
- View their own products (paginated, filterable)
- Create/edit/delete their own products + manage inventory
- View orders containing their products
- Update order status (CONFIRMED → PROCESSING → SHIPPED)
- Manage staff: add/remove STAFF users linked to their `sellerId`
- Create/manage their own coupons
- View sales reports (revenue, top products, order counts)

### Staff scope enforcement
```typescript
// In every seller route:
if (user.role === Role.STAFF) {
  // Replace user context with parent seller context
  const seller = await userModel.findById(user.sellerId);
  // Check resource.sellerId === seller.id
}
```

### `GET /api/seller/dashboard` response shape
```json
{
  "totalRevenue": 0.00,
  "totalOrders": 0,
  "pendingOrders": 0,
  "totalProducts": 0,
  "lowStockProducts": [],
  "recentOrders": [],
  "topProducts": []
}
```

---

## 22. Security Checklist

### Authentication & Session
- [ ] Passwords hashed with bcrypt (rounds: 12)
- [ ] JWT signed with strong secret (min 32 chars)
- [ ] Refresh tokens in httpOnly, Secure, SameSite=Strict cookies
- [ ] Email verification before first login
- [ ] Account lockout after 5 failed login attempts (Redis counter)

### API Security
- [ ] All mutations protected by CSRF token
- [ ] Rate limiting on all endpoints (stricter on auth)
- [ ] Input validation with Zod on every route
- [ ] SQL injection impossible (Prisma parameterized queries)
- [ ] No stack traces in production error responses
- [ ] Webhook signature verification (PayPal)

### HTTP Headers (next.config.ts)
```typescript
headers: [
  { key: "X-DNS-Prefetch-Control", value: "on" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  // Content-Security-Policy — configure per your frontend needs
]
```

### Data
- [ ] Sensitive env vars never in client-side code
- [ ] PII fields not logged
- [ ] Cloudinary images served over HTTPS only
- [ ] Redis auth enabled in production (`requirepass`)
- [ ] PostgreSQL not exposed externally in production (internal Docker network only)

### RBAC
- [ ] Every protected route checks role
- [ ] STAFF scope checked against `sellerId`
- [ ] Admin routes never accessible by Seller/Staff/Customer
- [ ] Users can only access their own data (orders, cart, addresses)

---

## 23. Testing

### Structure
```
tests/
├── unit/
│   ├── coupon.service.test.ts     # validate(), apply() logic
│   ├── product.service.test.ts    # CRUD, cache invalidation
│   ├── order.service.test.ts      # create(), status transitions
│   └── review.service.test.ts     # verified purchase check
├── integration/
│   ├── auth.api.test.ts           # register, login, verify
│   ├── product.api.test.ts        # full CRUD via HTTP
│   ├── order.api.test.ts          # order lifecycle
│   └── payment.api.test.ts        # checkout + webhook
└── e2e/
    └── checkout.e2e.test.ts       # cart → checkout → payment → order
```

### Test Setup
```typescript
// jest.config.ts
// Use ts-jest
// Separate configs: unit (mock Prisma), integration (test DB in Docker)
// Global setup: spin up test DB, run migrations, seed test data
// Global teardown: truncate tables
```

### Mocking Strategy
```
- Unit tests: mock PrismaClient, mock Redis, mock Resend, mock Cloudinary
- Integration tests: real test PostgreSQL container, mock external APIs only
- Payment tests: use PayPal sandbox credentials
```

---

## 📦 Package Summary

```bash
# Core
next prisma @prisma/client typescript

# Auth
next-auth @auth/prisma-adapter bcryptjs jsonwebtoken

# Validation & Security
zod csrf-csrf

# Cache & Rate Limit
ioredis

# Payments
@paypal/paypal-js

# Email
resend @react-email/components

# Storage
cloudinary

# Logging
pino pino-pretty

# Utils
slugify uuid

# Testing
jest ts-jest supertest @types/jest @types/supertest
```

---

## 🚀 Getting Started (after cloning)

```bash
# 1. Copy env
cp .env.example .env.local

# 2. Fill in all env vars

# 3. Start Docker services
docker compose up -d

# 4. Run migrations
docker compose exec app npx prisma migrate dev --name init

# 5. Seed database
docker compose exec app npx prisma db seed

# 6. Open tools
# App:           http://localhost:3000
# pgAdmin:       http://localhost:5050
# Prisma Studio: http://localhost:5555
```

---

*Generated for: Next.js 14 · PostgreSQL + Prisma + Docker · PayPal · NextAuth + Google OAuth · Redis · Resend · Cloudinary · RBAC: Admin / Seller / Staff / Customer*
