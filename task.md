E-Commerce Platform
Backend Task Board  —  PostgreSQL + Prisma + Docker + DBeaver

Generated: March 9, 2026  |  Phase 0–14  |  43 Cards
All steps, file names, and code calls are written for PostgreSQL with Prisma ORM. Docker Compose manages the database and Redis containers. DBeaver connects to the Dockerized PostgreSQL to inspect tables after each migration.

Tech Stack Reference
Layer	Technology
Database	PostgreSQL 16 (via Docker)
ORM	Prisma 5 (schema.prisma → migrations → generated client)
Container	Docker Compose — ecommerce_db (Postgres) + ecommerce_redis (Redis)
DB GUI	DBeaver — connects to localhost:5432 after each migrate dev
Schema Source	prisma/schema.prisma — single file for ALL models, committed to git
Migrations	prisma/migrations/ — auto-generated SQL, committed to git
API Layer	Express + TypeScript, Zod validation, JWT auth
Cache	Redis 7 via ioredis — product listing cache, TTL-based

Key Prisma/PostgreSQL differences from MongoDB throughout this document:
1.  All models are defined in ONE file: prisma/schema.prisma — not individual model files. Every time a new model is added, run npx prisma migrate dev --name [description] to apply it to Postgres.
2.  Use prisma.$transaction([...]) for sequential atomic operations (like setDefault). Use prisma.$transaction(async (tx) => { ... }) for interactive transactions (like createFromCart) where each step depends on the previous.
3.  Password hashing is done manually in the service before prisma.user.create() — Prisma has no pre-save hooks.
4.  Slug uniqueness checks are manual — call prisma.model.findUnique({where:{slug}}) in the service before creating.
5.  Full-text search: use prisma.$queryRaw with PostgreSQL to_tsvector / plainto_tsquery for search endpoints.
6.  Tags / arrays stored as String[] in Prisma — maps to PostgreSQL TEXT[] column type.
7.  Decimal fields use @db.Decimal(10,2) — important for price accuracy; never use Float for money.

Branch Reference Index
Branch Name	Phase	Card
setup/docker-postgres	Phase 0	Docker & PostgreSQL Setup
setup/project-init	Phase 0	Node.js + TypeScript + Express Project Init
setup/prisma-init	Phase 0	Prisma Init & Prisma Client Singleton
setup/utils	Phase 0	Utility Files — AppError, asyncHandler, Response Formatter
feature/auth-user-schema	Phase 1	User Model in Prisma Schema + First Migration
feature/auth-validators	Phase 1	Auth Validators
feature/auth-middleware	Phase 1	Auth Middleware — JWT Verify + Role Guards
feature/auth-service	Phase 1	Auth Service — Register, Login, Token Logic
feature/auth-routes	Phase 1	Auth Controller & Routes
feature/user-profile	Phase 2	User Service, Controller & Routes
feature/category-schema	Phase 3	Category Prisma Schema + Migration
feature/category-crud	Phase 3	Category Validator, Service, Controller & Routes
feature/product-schema	Phase 4	Product & Inventory Prisma Schema + Migration
feature/cache-service	Phase 4	Cache Service — Redis Wrapper
feature/product-validator	Phase 4	Product Validator
feature/product-service	Phase 4	Product Service
feature/product-routes	Phase 4	Product Controller & Routes
feature/cart-schema	Phase 5	Cart & CartItem Prisma Schema + Migration
feature/cart-crud	Phase 5	Cart Validator, Service, Controller & Routes
feature/address-schema	Phase 6	Address Schema + Migration
feature/address-crud	Phase 6	Address Validator, Service, Controller & Routes
feature/order-schema	Phase 7	Order Prisma Schema + Migration
feature/order-validator	Phase 7	Order Validator
feature/order-service	Phase 7	Order Service — Transactional Order Creation
feature/order-routes	Phase 7	Order Controller & Routes
feature/payment-schema	Phase 8	Payment Prisma Schema + Migration
feature/payment-provider	Phase 8	PayPal Provider + Payment Types
feature/payment-routes	Phase 8	Payment Validator, Service, Controller & Routes
feature/review-schema	Phase 9	Review Prisma Schema + Migration
feature/review-crud	Phase 9	Review Validator, Service, Controller & Routes
feature/coupon-schema	Phase 10	Coupon Prisma Schema + Migration
feature/coupon-crud	Phase 10	Coupon Validator, Service, Controller & Routes + Order Integration
feature/inventory-service	Phase 11	Inventory Service & Routes
feature/seller-dashboard	Phase 11	Seller Dashboard Service & Routes
feature/admin-dashboard	Phase 11	Admin Dashboard Service & Routes
feature/auth-email-verify	Phase 1	Email Verification Flow
feature/auth-password-reset	Phase 1	Password Reset Flow
feature/staff-role	Phase 2	STAFF Role — Seller-Staff Management
feature/file-upload	Phase 12	File Upload — Cloudinary Integration
docs/api-documentation	Phase 13	API Documentation — Swagger / OpenAPI
setup/ci-cd	Phase 14	CI/CD Pipeline — GitHub Actions


	Phase 0  Project Setup — Docker, PostgreSQL & Prisma
Objective: Bootstrap the entire backend infrastructure before writing any feature code. Docker Compose spins up PostgreSQL so every developer uses an identical database. Prisma is initialized with the connection string and the first migration creates the database structure visible in DBeaver.

Docker & PostgreSQL Setup   [Tech Lead / DevOps]
Branch: setup/docker-postgres
Create the Docker Compose file that runs PostgreSQL locally. Every developer on the team runs this — no local PostgreSQL installation required. DBeaver connects using the credentials defined here.
Step-by-Step Tasks
#	Task
1.Create docker-compose.yml at project root with a postgres service: image postgres:16-alpine, container_name ecommerce_db, environment POSTGRES_USER=ecomuser POSTGRES_PASSWORD=ecompass POSTGRES_DB=ecommerce_db, ports 5432:5432, volumes postgres_data:/var/lib/postgresql/data for persistence
2.Add a volumes section at the bottom: postgres_data: (named volume so data survives container restarts)
3.Create .env file at project root: DATABASE_URL=postgresql://ecomuser:ecompass@localhost:5432/ecommerce_db?schema=public
4.Add .env to .gitignore — create .env.example with DATABASE_URL=postgresql://USER:PASS@localhost:5432/ecommerce_db?schema=public as safe template for the team
5.Create .dockerignore: node_modules, dist, .env
6.Run docker compose up -d to start the container in background
7	Verify container is running: docker ps — should show ecommerce_db on port 5432
8	Connect DBeaver: New Connection → PostgreSQL → host localhost, port 5432, database ecommerce_db, user ecomuser, password ecompass → Test Connection → should show green
Files Modified / Created
FILE	docker-compose.yml  ← CREATE
	  .env  ← CREATE (gitignored)
	  .env.example  ← CREATE
	.dockerignore  ← CREATE
Connected Files (Read Only — Do Not Modify)
READ	(none — this is the infrastructure base)

Node.js + TypeScript + Express Project Init   [Tech Lead]
Branch: setup/project-init
Initialize the Node project, install all core dependencies, and configure TypeScript. This sets up the folder structure that every subsequent branch will add files into.
Step-by-Step Tasks
#	Task
1.Run npm init -y to create package.json
2	Install production dependencies: npm install express @prisma/client bcryptjs jsonwebtoken cookie-parser cors helmet express-rate-limit zod dotenv
3	Install dev dependencies: npm install -D typescript ts-node nodemon @types/express @types/node @types/bcryptjs @types/jsonwebtoken @types/cookie-parser @types/cors prisma
4	Run npx tsc --init to create tsconfig.json — set: target ES2020, module commonjs, outDir ./dist, rootDir ./src, strict true, esModuleInterop true, skipLibCheck true
5	Create src/ folder structure: src/controllers/ src/services/ src/routes/ src/validators/ src/middleware/ src/utils/ src/config/ src/types/
6	Create src/server.ts as the Express app entry point with basic app setup and app.listen()
7	Add scripts to package.json: dev: nodemon src/server.ts, build: tsc, start: node dist/server.js
8	Create nodemon.json: { ext: 'ts', exec: 'ts-node src/server.ts' }
Files Modified / Created
FILE	package.json  ← CREATE
	tsconfig.json  ← CREATE
	nodemon.json  ← CREATE
	src/server.ts  ← CREATE
	src/controllers/.gitkeep  ← CREATE
	src/services/.gitkeep  ← CREATE
	src/routes/.gitkeep  ← CREATE
	src/validators/.gitkeep  ← CREATE
	src/middleware/.gitkeep  ← CREATE
	src/utils/.gitkeep  ← CREATE
	src/config/.gitkeep  ← CREATE
	src/types/.gitkeep  ← CREATE
Connected Files (Read Only — Do Not Modify)
READ	docker-compose.yml  ← Postgres must be running before Prisma connects

Prisma Init & Prisma Client Singleton   [Backend Developer (Senior)]
Branch: setup/prisma-init
Initialize Prisma, wire it to the PostgreSQL Docker container, and create the shared Prisma Client singleton. All services import this singleton — never instantiate PrismaClient directly in a service file.
Step-by-Step Tasks
#	Task
1.Run npx prisma init — this creates prisma/schema.prisma and updates .env with DATABASE_URL placeholder
2.Update prisma/schema.prisma datasource block: provider = 'postgresql', url = env('DATABASE_URL')
3.Set generator block: provider = 'prisma-client-js'
4.Create src/config/prisma.ts — instantiate PrismaClient once: const prisma = new PrismaClient({ log: ['query','error','warn'] }); export default prisma
5.Add disconnect handler in src/server.ts: process.on('beforeExit', async () => { await prisma.$disconnect() })
6. Verify connection: add a test query prisma.$queryRaw`SELECT 1` in server startup and log 'Database connected' on success
7.Run npx prisma db pull if you need to check existing DB — otherwise skip for fresh setup
8.Add prisma/migrations/ and prisma/schema.prisma to git (these MUST be committed — they are the source of truth for DBeaver)
Files Modified / Created
FILE	prisma/schema.prisma  ← CREATE (datasource + generator only so far)
	src/config/prisma.ts  ← CREATE
	src/server.ts  ← MODIFY (add disconnect handler + connection test)
Connected Files (Read Only — Do Not Modify)
READ	.env  ← DATABASE_URL read by Prisma
	docker-compose.yml  ← Postgres container must be up

Utility Files — AppError, asyncHandler, Response Formatter   [Backend Developer]
Branch: setup/utils
Shared utilities used by every controller and service across all phases. Create these once here so later branches can simply import them.
Step-by-Step Tasks
#	Task
1.Create src/utils/AppError.ts: export class AppError extends Error { statusCode: number; isOperational: boolean; constructor(message: string, statusCode: number) { super(message); this.statusCode = statusCode; this.isOperational = true; Object.setPrototypeOf(this, AppError.prototype); } }
2.Create src/utils/asyncHandler.ts: export const asyncHandler = (fn: Function) => (req: Request, res: Response, next: NextFunction) => Promise.resolve(fn(req, res, next)).catch(next)
3.Create src/utils/responseFormatter.ts: export const sendSuccess = (res, data, message='Success', statusCode=200) => res.status(statusCode).json({ success: true, data, message }); export const sendPaginated = (res, data, pagination) => res.status(200).json({ success: true, data, pagination })
4.Create src/types/express.d.ts: declare global namespace Express interface Request { user?: { id: number; email: string; role: string } } — extends Express Request type to include authenticated user
5.Add global error handling middleware to src/server.ts: app.use((err, req, res, next) => { const status = err.statusCode || 500; res.status(status).json({ success: false, message: err.message || 'Internal Server Error' }) })
6.Add helmet(), cors(), express.json(), express.urlencoded(), cookieParser() middleware to src/server.ts
Files Modified / Created
FILE	src/utils/AppError.ts  ← CREATE
	src/utils/asyncHandler.ts  ← CREATE
	src/utils/responseFormatter.ts  ← CREATE
	src/types/express.d.ts  ← CREATE
	src/server.ts  ← MODIFY (add global middleware + error handler)
Connected Files (Read Only — Do Not Modify)
READ	(used by all future phases — no dependencies yet)


	Phase 1  Authentication — Register, Login & JWT
Objective: Build the full auth system starting from the Prisma User model. In Prisma, all models live in schema.prisma — this phase adds the User model block and runs the first real migration which creates the users table visible in DBeaver.

User Model in Prisma Schema + First Migration   [Backend Developer]
Branch: feature/auth-user-schema
Add the User model to prisma/schema.prisma. Running the migration creates the actual PostgreSQL table. DBeaver will show the users table immediately after migration.
Step-by-Step Tasks
#	Task
1	Open prisma/schema.prisma — add the User model block below the generator block
2	User model fields: id Int @id @default(autoincrement()), email String @unique, password String, name String, phone String?, avatarUrl String?, role Role @default(CUSTOMER), isActive Boolean @default(true), isEmailVerified Boolean @default(false), refreshToken String?, deletedAt DateTime?, createdAt DateTime @default(now()), updatedAt DateTime @updatedAt
3	Add the Role enum above the User model: enum Role { CUSTOMER SELLER STAFF ADMIN } — STAFF accounts are sub-users created by a SELLER to manage that seller's store. They cannot act outside their employer's seller scope.
4	Add @@map('users') at the bottom of the User model to set the PostgreSQL table name
5.Run the first migration: npx prisma migrate dev --name init_user_table — this creates prisma/migrations/[timestamp]_init_user_table/ folder with migration.sql
6	Open DBeaver → right-click your connection → Refresh — expand Tables → you should now see the users table with all columns
7.Run npx prisma generate to regenerate the Prisma Client with the new User type
8	Verify in DBeaver: click users table → Properties — confirm all columns match the schema
Files Modified / Created
FILE	prisma/schema.prisma  ← MODIFY (add User model + Role enum)
	prisma/migrations/[timestamp]_init_user_table/migration.sql  ← AUTO-GENERATED
Connected Files (Read Only — Do Not Modify)
READ	src/config/prisma.ts  ← Prisma Client regenerated after migration
	docker-compose.yml  ← Postgres must be running for migrate to work

Auth Validators   [Backend Developer]
Branch: feature/auth-validators
Zod schemas for all auth input. These run before any database query, rejecting malformed requests at the HTTP boundary.
Step-by-Step Tasks
#	Task
1.Create src/validators/auth.validator.ts
2.Define registerSchema: name z.string().min(2).max(80).trim(), email z.string().email().toLowerCase(), password z.string().min(8).regex(/(?=.*[A-Z])(?=.*[0-9])/, 'Must contain uppercase and number'), confirmPassword z.string()
3.Add .refine() to registerSchema: data => data.password === data.confirmPassword with message 'Passwords do not match' on path ['confirmPassword']
4.Define loginSchema: email z.string().email(), password z.string().min(1,'Password required')
5.Define refreshTokenSchema: refreshToken z.string().min(1)
6.Define updateProfileSchema: name optional, email optional email, phone optional string matching /^\+[1-9]\d{7,14}$/, avatarUrl optional URL, password optional with same rules, confirmPassword optional — add refine for password match
7.Export TypeScript types: RegisterDTO = z.infer<typeof registerSchema>, LoginDTO = z.infer<typeof loginSchema>, UpdateProfileDTO = z.infer<typeof updateProfileSchema>
Files Modified / Created
FILE	src/validators/auth.validator.ts  ← CREATE
Connected Files (Read Only — Do Not Modify)
READ	src/middleware/validate.ts  ← will consume these schemas (created in next card)

Auth Middleware — JWT Verify + Role Guards   [Backend Developer]
Branch: feature/auth-middleware
The validate middleware wraps Zod schemas into Express middleware. isAuthenticated verifies JWTs and attaches the decoded user to req.user. Role guards protect phase-specific routes.
Step-by-Step Tasks
#	Task
1.Create src/middleware/validate.ts: generic middleware that calls schema.safeParse(req.body) — on failure return res.status(400).json({ success:false, errors: result.error.flatten() }); on success set req.body = result.data and call next()
2.Create src/middleware/auth.ts
3.isAuthenticated: extract Authorization header, split 'Bearer {token}', call jwt.verify(token, process.env.JWT_SECRET) — catch and throw 401 AppError on invalid/expired; query prisma.user.findUnique({ where:{id:decoded.id}, select:{id,email,role,isActive} }) — throw 401 if not found or isActive===false; set req.user = {id,email,role}; call next()
4.isAdmin: middleware that checks req.user.role === 'ADMIN' — throw AppError('Forbidden',403) if not
5.isSeller: checks req.user.role === 'SELLER' || 'ADMIN'
6.isSellerOrStaff: checks req.user.role === 'SELLER' || req.user.role === 'STAFF' — used for routes where staff can act on behalf of their seller
7.requireSameSeller: middleware factory — fetches the target resource's sellerId and compares to req.user.sellerId (for STAFF) or req.user.id (for SELLER); throw 403 if mismatch; ADMIN bypasses this check
8.Export all middleware functions
9.Create src/config/env.ts: export constants JWT_SECRET = process.env.JWT_SECRET!, JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET! — add these to .env and .env.example
Files Modified / Created
FILE	src/middleware/validate.ts  ← CREATE
	src/middleware/auth.ts  ← CREATE
	src/config/env.ts  ← CREATE
	.env  ← MODIFY (add JWT_SECRET, JWT_REFRESH_SECRET)
Connected Files (Read Only — Do Not Modify)
READ	src/config/prisma.ts  ← used inside isAuthenticated to fetch user
	src/utils/AppError.ts  ← thrown on auth failure
	src/types/express.d.ts  ← req.user type defined here

Auth Service — Register, Login, Token Logic   [Senior Backend Developer]
Branch: feature/auth-service
Core auth business logic using Prisma Client. Password hashing happens in the service (not a pre-save hook — Prisma has no hooks). JWT generation and refresh token rotation follow security best practices.
Step-by-Step Tasks
#	Task
1.Create src/services/auth.service.ts
2.register(dto: RegisterDTO): check prisma.user.findUnique({where:{email:dto.email}}) — throw AppError('Email already in use',409) if found; hash password with await bcrypt.hash(dto.password,12); create user with prisma.user.create({data:{name,email,password:hashedPassword,role:'CUSTOMER'}}); generate tokens; update user.refreshToken with hashed refresh token; return {user:omitPassword(user), accessToken, refreshToken}
3.login(dto: LoginDTO): findUnique by email, throw 401 if not found; await bcrypt.compare(dto.password, user.password) — throw 401 if mismatch; check user.isActive — throw 403 if false; generate token pair; store hashed refreshToken; return tokens + user
4.refreshTokens(token: string): jwt.verify with JWT_REFRESH_SECRET — throw 401 if invalid; findUnique user by decoded.id; compare bcrypt hash of stored refreshToken — throw 401 if mismatch (detects reuse); generate new pair; update stored hash; return new tokens
5.logout(userId: number): prisma.user.update({where:{id:userId}, data:{refreshToken:null}})
6.Private generateTokens(userId, role): sign accessToken expiry 15m using JWT_SECRET; sign refreshToken expiry 7d using JWT_REFRESH_SECRET; return both
7.Private omitPassword<T>(user: T): Omit<T,'password'|'refreshToken'> — utility to strip sensitive fields before returning user objects
Files Modified / Created
FILE	src/services/auth.service.ts  ← CREATE
Connected Files (Read Only — Do Not Modify)
READ	src/config/prisma.ts  ← all DB queries
	src/config/env.ts  ← JWT secrets
	src/utils/AppError.ts  ← error throwing
	src/validators/auth.validator.ts  ← DTO types

Auth Controller & Routes   [Backend Developer]
Branch: feature/auth-routes
HTTP handlers and route wiring for all auth endpoints. RefreshToken is read from httpOnly cookie (more secure than body). Mount in server.ts.
Step-by-Step Tasks
#	Task
1.Create src/controllers/auth.controller.ts with handlers wrapped in asyncHandler()
2.register: call authService.register(req.body); set refreshToken as httpOnly cookie (res.cookie('refreshToken', token, {httpOnly:true,secure:true,sameSite:'strict',maxAge:7*24*60*60*1000})); return sendSuccess(res, {user,accessToken}, 'Registered successfully', 201)
3.login: call authService.login(req.body); set cookie same as register; return sendSuccess with tokens + user
4.refresh: read token from req.cookies.refreshToken OR req.body.refreshToken; call authService.refreshTokens(token); set new cookie; return new accessToken
5.logout: call authService.logout(req.user.id); clear cookie (res.clearCookie('refreshToken')); return 200
6.getMe: return sendSuccess(res, req.user) — req.user already populated by isAuthenticated middleware
7.Create src/routes/auth.routes.ts: Router(); POST /register → validate(registerSchema) → register; POST /login → validate(loginSchema) → login; POST /refresh → refresh; POST /logout → isAuthenticated → logout; GET /me → isAuthenticated → getMe
8.Mount in src/server.ts: app.use('/api/auth', authRoutes)
Files Modified / Created
FILE	src/controllers/auth.controller.ts  ← CREATE
	src/routes/auth.routes.ts  ← CREATE
	src/server.ts  ← MODIFY (mount auth routes)
Connected Files (Read Only — Do Not Modify)
READ	src/services/auth.service.ts  ← called by handlers
	src/validators/auth.validator.ts  ← schemas used
	src/middleware/auth.ts  ← isAuthenticated applied
	src/middleware/validate.ts  ← validate() applied
	src/utils/asyncHandler.ts  ← wraps handlers
	src/utils/responseFormatter.ts  ← sendSuccess used


	Phase 2  User Profile Management
Objective: Extend the authenticated user with profile CRUD. No new Prisma models — only new service, controller, and route files that operate on the existing users table. Admin gets paginated user listing with search.

User Service, Controller & Routes   [Backend Developer]
Branch: feature/user-profile
All user management in one branch since no schema changes are needed. Prisma queries replace Mongoose methods — findUnique instead of findById, update instead of findByIdAndUpdate.
Step-by-Step Tasks
#	Task
1.Create src/services/user.service.ts
2.getAll(page, limit, search): prisma.user.findMany({ where:{ isActive:true, OR:[{name:{contains:search,mode:'insensitive'}},{email:{contains:search,mode:'insensitive'}}] }, select:{id,name,email,phone,avatarUrl,role,isActive,createdAt}, skip:(page-1)*limit, take:limit, orderBy:{createdAt:'desc'} }); also call prisma.user.count({where}) for pagination total
3.getOne(id): prisma.user.findUnique({where:{id}, select:{id,name,email,phone,avatarUrl,role,isActive,createdAt}}) — throw AppError('User not found',404) if null
4.update(id, dto: UpdateProfileDTO): if dto.email exists, check prisma.user.findFirst({where:{email:dto.email, NOT:{id}}}) — throw 409 if another user has that email; if dto.password exists, hash it with bcrypt.hash(dto.password,12); call prisma.user.update({where:{id}, data:{...dto, password:hashedPw}}) — use spread carefully to only include defined fields; return updated user without password
5.softDelete(id): prisma.user.update({where:{id}, data:{isActive:false, deletedAt:new Date()}}) — never use prisma.user.delete()
6.Create src/controllers/user.controller.ts: getAllUsers (isAdmin only, paginated), getMe (own profile), updateMe (own profile), getUserById (admin), updateUser (admin), deleteUser (admin → softDelete)
7.Create src/routes/user.routes.ts: GET / → isAdmin → getAllUsers; GET /me → isAuthenticated → getMe; PATCH /me → isAuthenticated → validate(updateProfileSchema) → updateMe; GET /:id → isAdmin → getUserById; PATCH /:id → isAdmin → updateUser; DELETE /:id → isAdmin → deleteUser
8.Mount in src/server.ts: app.use('/api/users', userRoutes)
Files Modified / Created
FILE	src/services/user.service.ts  ← CREATE
	src/controllers/user.controller.ts  ← CREATE
	src/routes/user.routes.ts  ← CREATE
	src/server.ts  ← MODIFY
Connected Files (Read Only — Do Not Modify)
READ	src/config/prisma.ts  ← all queries use this
	src/validators/auth.validator.ts  ← updateProfileSchema imported
	src/middleware/auth.ts  ← isAuthenticated, isAdmin
	src/middleware/validate.ts  ← validate()
	src/utils/AppError.ts  ← errors
	src/utils/asyncHandler.ts  ← wrapper
	src/utils/responseFormatter.ts  ← sendSuccess


	Phase 3  Category Management
Objective: Add the Category model to schema.prisma and run a migration. Categories support parent-child nesting via a self-relation. DBeaver will show the categories table with a parentId foreign key pointing back to the same table after migration.

Category Prisma Schema + Migration   [Backend Developer]
Branch: feature/category-schema
Add the Category model to prisma/schema.prisma with a self-referential relation for parent-child nesting. One migration creates the categories table with the parentId foreign key.
Step-by-Step Tasks
#	Task
1.	Open prisma/schema.prisma — add the Category model block
2.	Category fields: id Int @id @default(autoincrement()), name String, slug String @unique, description String?, parentId Int? @map('parent_id'), imageUrl String? @map('image_url'), isActive Boolean @default(true) @map('is_active'), sortOrder Int @default(0) @map('sort_order'), createdAt DateTime @default(now()) @map('created_at'), updatedAt DateTime @updatedAt @map('updated_at')
3.	Add self-relation fields: parent Category? @relation('CategoryChildren', fields:[parentId], references:[id]); children Category[] @relation('CategoryChildren')
4.	Add @@map('categories') and @@index([parentId]) at the bottom of the model
5.Run: npx prisma migrate dev --name add_category_table
6.Run: npx prisma generate to update Prisma Client types
7.	Verify in DBeaver: Refresh → Tables → categories — should see columns and a foreign key constraint on parent_id referencing categories.id (self-join)
Files Modified / Created
FILE	prisma/schema.prisma  ← MODIFY (add Category model)
	prisma/migrations/[timestamp]_add_category_table/migration.sql  ← AUTO-GENERATED
Connected Files (Read Only — Do Not Modify)
READ	src/config/prisma.ts  ← Client regenerated
	docker-compose.yml  ← Postgres must be running

Category Validator, Service, Controller & Routes   [Backend Developer]
Branch: feature/category-crud
Full category CRUD using Prisma. The tree-building logic groups flat Prisma results into a nested parent-children structure in memory. Slug generation is a utility function since Prisma has no pre-save hooks.
Step-by-Step Tasks
#	Task
1.Create src/validators/category.validator.ts: createCategorySchema (name string 2-100, description optional max 500, parentId optional positive int, imageUrl optional URL, sortOrder optional int); updateCategorySchema = createCategorySchema.partial(); export DTO types
2.Create src/utils/slugify.ts: export function slugify(text:string): string { return text.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'') } — used for slug generation in service
3.Create src/services/category.service.ts
4.getAll(flat=false): prisma.category.findMany({where:{isActive:true}, include:{children:{where:{isActive:true}}}, orderBy:{sortOrder:'asc'}}) — if flat=false, filter to only top-level (parentId===null) since children are already included nested
5.getOne(idOrSlug): check if param is numeric → findUnique({where:{id:Number(param)}}) else findUnique({where:{slug:param}}) — throw 404 if null
6.create(dto): generate base slug with slugify(dto.name); check prisma.category.findUnique({where:{slug}}) — if exists append '-2','-3' until unique; call prisma.category.create({data:{...dto, slug}}); return created category
7.update(id, dto): if dto.name and name changed, regenerate slug with same uniqueness check; prisma.category.update({where:{id}, data}); return updated
8.delete(id): check prisma.category.count({where:{parentId:id}}) > 0 — throw 400 'Remove subcategories first'; check prisma.product.count({where:{categoryId:id}}) > 0 — throw 400 'Category has products'; prisma.category.delete({where:{id}})
9.Create src/controllers/category.controller.ts and src/routes/category.routes.ts — GET routes public, POST/PATCH/DELETE require isAdmin; mount as app.use('/api/categories', categoryRoutes) in server.ts
Files Modified / Created
FILE	src/validators/category.validator.ts  ← CREATE
	src/utils/slugify.ts  ← CREATE
	src/services/category.service.ts  ← CREATE
	src/controllers/category.controller.ts  ← CREATE
	src/routes/category.routes.ts  ← CREATE
	src/server.ts  ← MODIFY
Connected Files (Read Only — Do Not Modify)
READ	src/config/prisma.ts  ← queries
	prisma/schema.prisma  ← Category model
	src/middleware/auth.ts  ← isAdmin
	src/middleware/validate.ts  ← validate()
	src/utils/AppError.ts  ← errors
	src/utils/asyncHandler.ts  ← wrapper


	Phase 4  Products & Inventory
Objective: Add Product and Inventory models to schema.prisma in a single migration. Products reference Category and User (seller). An Inventory row is created for every product inside a Prisma transaction ($transaction). Add a Redis cache service for product listing performance.

Product & Inventory Prisma Schema + Migration   [Senior Backend Developer]
Branch: feature/product-schema
Add both models to schema.prisma and run one migration. DBeaver will show products and inventory tables with proper foreign keys. Product.tags is stored as a PostgreSQL TEXT[] array.
Step-by-Step Tasks
#	Task
1.	Open prisma/schema.prisma — add Product model
2.	Product fields: id Int @id @default(autoincrement()), name String, slug String @unique, description String, shortDescription String? @map('short_description'), price Decimal @db.Decimal(10,2), comparePrice Decimal? @db.Decimal(10,2) @map('compare_price'), sku String? @unique, status ProductStatus @default(DRAFT), tags String[], averageRating Decimal @default(0) @db.Decimal(3,2) @map('average_rating'), reviewCount Int @default(0) @map('review_count'), soldCount Int @default(0) @map('sold_count'), isFeatured Boolean @default(false) @map('is_featured'), categoryId Int @map('category_id'), sellerId Int @map('seller_id'), createdAt DateTime @default(now()) @map('created_at'), updatedAt DateTime @updatedAt @map('updated_at')
3.	Add Product relations: category Category @relation(fields:[categoryId],references:[id]); seller User @relation('SellerProducts',fields:[sellerId],references:[id]); inventory Inventory?; images ProductImage[]; reviews Review[]
4.	Add ProductStatus enum: enum ProductStatus { DRAFT PUBLISHED ARCHIVED }
5.	Add @@map('products') and @@index([categoryId]), @@index([sellerId]), @@index([status]), @@index([isFeatured,status])
6.	Add Inventory model: id Int @id @default(autoincrement()), productId Int @unique @map('product_id'), quantity Int @default(0), reserved Int @default(0), lowStockThreshold Int @default(10) @map('low_stock_threshold'), warehouseLocation String? @map('warehouse_location'), trackInventory Boolean @default(true) @map('track_inventory'), allowBackorder Boolean @default(false) @map('allow_backorder'), updatedAt DateTime @updatedAt @map('updated_at'); relation: product Product @relation(fields:[productId],references:[id],onDelete:Cascade); @@map('inventory')
7.	Add ProductImage model: id Int @id @default(autoincrement()), productId Int @map('product_id'), url String, alt String?, isPrimary Boolean @default(false) @map('is_primary'); relation product Product; @@map('product_images')
8.	Add reverse relations to User model: sellerProducts Product[] @relation('SellerProducts')
9.	Add reverse relation to Category model: products Product[]
10.Run: npx prisma migrate dev --name add_product_inventory_tables && npx prisma generate
11.Verify in DBeaver: products, inventory, product_images tables visible; check foreign keys in product to categories and users; check inventory has unique FK to products
Files Modified / Created
FILE	prisma/schema.prisma  ← MODIFY (add Product, Inventory, ProductImage, ProductStatus enum + reverse relations)
	prisma/migrations/[timestamp]_add_product_inventory_tables/migration.sql  ← AUTO-GENERATED
Connected Files (Read Only — Do Not Modify)
READ	src/config/prisma.ts  ← Client regenerated
	docker-compose.yml  ← Postgres must be running

Cache Service — Redis Wrapper   [Senior Backend Developer]
Branch: feature/cache-service
Add Redis to Docker Compose and create the cache service. Redis is used for product listing and single-product caching to reduce database load. Falls back gracefully if Redis is unavailable.
Step-by-Step Tasks
#	Task
1.Add redis service to docker-compose.yml: image redis:7-alpine, container_name ecommerce_redis, ports 6379:6379, command redis-server --appendonly yes, volumes redis_data:/data — also add redis_data to the volumes section
2.Run docker compose up -d redis to start Redis container
3.Add to .env: REDIS_URL=redis://localhost:6379
4.Install ioredis: npm install ioredis && npm install -D @types/ioredis (or just ioredis which includes types)
5.Create src/config/redis.ts: import Redis from 'ioredis'; const redis = new Redis(process.env.REDIS_URL!); redis.on('error', err => console.warn('Redis error:', err.message)); export default redis
6.Create src/services/cache.service.ts with class CacheService
7.get<T>(key): try redis.get(key) → JSON.parse → return T | null; catch → return null (graceful fail)
8.set(key, value, ttlSeconds): redis.set(key, JSON.stringify(value), 'EX', ttlSeconds)
9.del(key): redis.del(key)
10.delByPattern(pattern): const keys = await redis.keys(pattern); if keys.length > 0 await redis.del(...keys)
11.getOrSet<T>(key, fetchFn, ttl): const cached = await this.get<T>(key); if(cached) return cached; const fresh = await fetchFn(); await this.set(key,fresh,ttl); return fresh
12.Export singleton: export const cache = new CacheService()
Files Modified / Created
FILE	docker-compose.yml  ← MODIFY (add redis service + volume)
	src/config/redis.ts  ← CREATE
	src/services/cache.service.ts  ← CREATE
	.env  ← MODIFY (add REDIS_URL)
Connected Files (Read Only — Do Not Modify)
READ	package.json  ← ioredis must be installed

Product Validator   [Backend Developer]
Branch: feature/product-validator
Zod schemas for product create, update, and filtering. The filter schema uses z.coerce for query-string type conversion since Express delivers all query params as strings.
Step-by-Step Tasks
#	Task
1.Create src/validators/product.validator.ts
2.createProductSchema: name required 3-200, description required min 20, shortDescription optional max 160, price z.number().positive(), comparePrice optional positive, categoryId z.number().int().positive(), images z.array(z.object({url:z.string().url(), alt:z.string().optional(), isPrimary:z.boolean().optional()})).min(1), tags optional z.array(z.string()).max(10), sku optional string, status optional z.enum(['DRAFT','PUBLISHED','ARCHIVED'])
3.updateProductSchema: createProductSchema.partial() — all fields optional
4.productFilterSchema — all optional, use z.coerce for query params: search (string), categoryId (z.coerce.number().int().positive()), minPrice/maxPrice (z.coerce.number().positive()), status (z.enum), sellerId (z.coerce.number()), isFeatured (z.coerce.boolean()), page (z.coerce.number().int().min(1).default(1)), limit (z.coerce.number().int().min(1).max(100).default(20)), sortBy (z.enum(['price','rating','newest','popular']).default('newest')), sortOrder (z.enum(['asc','desc']).default('desc'))
5.Export types: CreateProductDTO, UpdateProductDTO, ProductFilterDTO
Files Modified / Created
FILE	src/validators/product.validator.ts  ← CREATE
Connected Files (Read Only — Do Not Modify)
READ	src/middleware/validate.ts  ← schema consumption

Product Service   [Senior Backend Developer]
Branch: feature/product-service
Core product business logic using Prisma transactions and cache. The create method uses prisma.$transaction() to create both Product and Inventory atomically. Prisma does not have text search — use PostgreSQL full-text search via prisma.$queryRaw for the search method.
Step-by-Step Tasks
#	Task
1.Create src/services/product.service.ts
2.getAll(filters: ProductFilterDTO): build Prisma where clause dynamically (AND array); use cache.getOrSet() with hash of filters as key; prisma.product.findMany({where, include:{category:{select:{id,name}},seller:{select:{id,name}},inventory:{select:{quantity,reserved}},images:{where:{isPrimary:true},take:1}}, skip, take, orderBy}); return with paginated total
3.getOne(idOrSlug): numeric check → findUnique by id, else by slug; cache 600s; include category, seller, inventory, images
4.create(sellerId, dto: CreateProductDTO): generate unique slug using slugify; use prisma.$transaction(async (tx) => { const product = await tx.product.create({data:{...dto,slug,sellerId,images:{create:dto.images}}}); await tx.inventory.create({data:{productId:product.id,quantity:0}}); return product }); invalidate cache.delByPattern('products:*')
5.update(id, requesterId, requesterRole, dto): if role=SELLER fetch product and verify product.sellerId===requesterId (throw 403); if dto.name regenerate slug; prisma.product.update with nested images handling (deleteMany then createMany if images provided); invalidate cache
6.delete(id, requesterId, requesterRole): ownership check; prisma.product.update({where:{id},data:{status:'ARCHIVED'}}); invalidate cache
7.search(query, filters): use prisma.$queryRaw to run PostgreSQL full-text: SELECT * FROM products WHERE to_tsvector('english', name || ' ' || description) @@ plainto_tsquery('english', ${query}) AND status='PUBLISHED' — add other filters, paginate
8.getFeatured(limit): prisma.product.findMany({where:{isFeatured:true,status:'PUBLISHED'},take:limit,include:{...}}); cache 5min
9.updateRatingAggregate(productId): prisma.review.aggregate({where:{productId,status:'APPROVED'},_avg:{rating:true},_count:true}) then prisma.product.update({data:{averageRating,reviewCount}})
Files Modified / Created
FILE	src/services/product.service.ts  ← CREATE
Connected Files (Read Only — Do Not Modify)
READ	src/config/prisma.ts  ← all queries + $transaction
	src/services/cache.service.ts  ← caching
	src/validators/product.validator.ts  ← DTO types
	src/utils/AppError.ts  ← errors
	src/utils/slugify.ts  ← slug generation

Product Controller & Routes   [Backend Developer]
Branch: feature/product-routes
HTTP layer for products. Public GET endpoints set Cache-Control headers. Route order matters — /featured and /search must be registered before /:idOrSlug.
Step-by-Step Tasks
#	Task
1.Create src/controllers/product.controller.ts with handlers: getAll, getOne, search, getFeatured, create, update, delete
2.getAll: validate req.query with productFilterSchema (use safeParse since it's query params not body); call productService.getAll; set res.setHeader('Cache-Control','public, max-age=60')
3.getOne: extract req.params.idOrSlug; call productService.getOne; return product enriched with availableQty (inventory.quantity - inventory.reserved)
4.search: require ?q param min 2 chars; call productService.search
5.getFeatured: call productService.getFeatured(10)
6.create: req.user.id as sellerId; call productService.create; return 201
7.update: req.params.id + req.user; call productService.update
8.delete: req.params.id + req.user; call productService.delete; return 204
9.Create src/routes/product.routes.ts — route order: GET /featured → public first; GET /search → public; GET / → public + queryValidation; GET /:idOrSlug → public; POST / → isSeller; PATCH /:id → isSeller; DELETE /:id → isSeller
10.Mount in server.ts: app.use('/api/products', productRoutes)
Files Modified / Created
FILE	src/controllers/product.controller.ts  ← CREATE
	src/routes/product.routes.ts  ← CREATE
	src/server.ts  ← MODIFY
Connected Files (Read Only — Do Not Modify)
READ	src/services/product.service.ts  ← called
	src/validators/product.validator.ts  ← filter schema
	src/middleware/auth.ts  ← middleware
	src/utils/asyncHandler.ts  ← wrapper


	Phase 5  Shopping Cart
Objective: Add the Cart and CartItem models to schema.prisma. Cart is separate from CartItem to normalize the data — one Cart per user, many CartItems. DBeaver will show carts and cart_items tables with FK from cart_items to carts and products.

Cart & CartItem Prisma Schema + Migration   [Backend Developer]
Branch: feature/cart-schema
Two related models: Cart (one per user) and CartItem (one per product per cart). Price snapshot stored on CartItem prevents stale pricing.
Step-by-Step Tasks
#	Task
1.	Open prisma/schema.prisma — add Cart model: id Int @id @default(autoincrement()), userId Int @unique @map('user_id'), couponCode String? @map('coupon_code'), createdAt DateTime @default(now()), updatedAt DateTime @updatedAt; relations: user User @relation; items CartItem[]; @@map('carts')
2.	Add CartItem model: id Int @id @default(autoincrement()), cartId Int @map('cart_id'), productId Int @map('product_id'), quantity Int, priceSnapshot Decimal @db.Decimal(10,2) @map('price_snapshot'), productName String @map('product_name'), productImage String? @map('product_image'), addedAt DateTime @default(now()) @map('added_at'); relations: cart Cart @relation; product Product @relation; @@unique([cartId,productId]); @@map('cart_items')
3.	Add reverse relations to User model: cart Cart?
4.	Add reverse relation to Product model: cartItems CartItem[]
5.Run: npx prisma migrate dev --name add_cart_tables && npx prisma generate
6.	Verify in DBeaver: carts table with unique userId FK; cart_items with composite unique on (cart_id, product_id)
Files Modified / Created
FILE	prisma/schema.prisma  ← MODIFY (add Cart, CartItem + reverse relations)
	prisma/migrations/[timestamp]_add_cart_tables/migration.sql  ← AUTO-GENERATED
Connected Files (Read Only — Do Not Modify)
READ	src/config/prisma.ts  ← Client regenerated

Cart Validator, Service, Controller & Routes   [Backend Developer]
Branch: feature/cart-crud
Complete cart CRUD. In Prisma, upsert() handles both create-if-not-exists and update in one call, which is perfect for the addItem logic.
Step-by-Step Tasks
#	Task
1.Create src/validators/cart.validator.ts: addToCartSchema (productId int positive, quantity int min 1 max 99); updateCartItemSchema (quantity int min 0 max 99 — 0 means remove); export DTO types
2.Create src/services/cart.service.ts
3.getCart(userId): prisma.cart.findUnique({where:{userId}, include:{items:{include:{product:{select:{id,name,status,price,images:{where:{isPrimary:true},take:1}}}}}}}); if no cart return empty structure; compute subtotal and itemCount in service
4.addItem(userId, productId, qty): fetch product (must be PUBLISHED, throw 404); fetch inventory, check (quantity-reserved) >= qty (throw 400 'Insufficient stock'); use prisma.$transaction: upsert Cart (create if not exists); check if CartItem exists for this cartId+productId — if yes increment quantity, if no create with price/name/image snapshot
5.updateItem(userId, productId, qty): if qty===0 call removeItem(); else find cart, verify stock >= qty, prisma.cartItem.update({where:{cartId_productId:{cartId,productId}}, data:{quantity:qty}})
6.removeItem(userId, productId): find cart; prisma.cartItem.delete({where:{cartId_productId:{cartId,productId}}})
7.clearCart(userId): find cart; prisma.cartItem.deleteMany({where:{cartId:cart.id}}); prisma.cart.update({where:{id:cart.id},data:{couponCode:null}})
8.validateCartStock(userId): get cart with items; for each item fetch inventory; return {valid:boolean, issues:[{productId,name,requested,available}]}
9.Create src/controllers/cart.controller.ts and src/routes/cart.routes.ts — all behind isAuthenticated; mount app.use('/api/cart', cartRoutes)
Files Modified / Created
FILE	src/validators/cart.validator.ts  ← CREATE
	src/services/cart.service.ts  ← CREATE
	src/controllers/cart.controller.ts  ← CREATE
	src/routes/cart.routes.ts  ← CREATE
	src/server.ts  ← MODIFY
Connected Files (Read Only — Do Not Modify)
READ	src/config/prisma.ts  ← queries + $transaction
	prisma/schema.prisma  ← Cart, CartItem
	src/middleware/auth.ts  ← isAuthenticated
	src/utils/AppError.ts  ← errors


	Phase 6  Address Book
Objective: Add the Address model to schema.prisma. One user has many addresses; at most one is the default. The setDefault operation uses a Prisma $transaction to atomically clear all defaults and set the new one — critical for data consistency.

Address Schema + Migration   [Backend Developer]
Branch: feature/address-schema
Address table with FK to users. The isDefault boolean is managed carefully through service logic with transactions.
Step-by-Step Tasks
#	Task
1.	Open prisma/schema.prisma — add Address model
2.	Address fields: id Int @id @default(autoincrement()), userId Int @map('user_id'), label AddressLabel @default(HOME), recipientName String @map('recipient_name'), phone String, addressLine1 String @map('address_line1'), addressLine2 String? @map('address_line2'), city String, state String, postalCode String @map('postal_code'), country String, isDefault Boolean @default(false) @map('is_default'), latitude Decimal? @db.Decimal(10,8), longitude Decimal? @db.Decimal(11,8), createdAt DateTime @default(now()), updatedAt DateTime @updatedAt
3.	Add enum: enum AddressLabel { HOME WORK OTHER }
4.	Add relations: user User @relation(fields:[userId],references:[id],onDelete:Cascade); @@map('addresses'); @@index([userId,isDefault])
5.	Add reverse relation to User model: addresses Address[]
6.Run: npx prisma migrate dev --name add_address_table && npx prisma generate
7.	Verify in DBeaver: addresses table with FK to users, index on (user_id, is_default)
Files Modified / Created
FILE	prisma/schema.prisma  ← MODIFY (add Address + AddressLabel enum + reverse relation on User)
	prisma/migrations/[timestamp]_add_address_table/migration.sql  ← AUTO-GENERATED
Connected Files (Read Only — Do Not Modify)
READ	src/config/prisma.ts  ← Client regenerated

Address Validator, Service, Controller & Routes   [Backend Developer]
Branch: feature/address-crud
Complete address management. The setDefault method uses prisma.$transaction to atomically update all addresses in one DB call — avoids the race condition of two separate updates.
Step-by-Step Tasks
#	Task
1.Create src/validators/address.validator.ts: addressBaseSchema (recipientName 2-80, phone regex, addressLine1, addressLine2 optional, city/state/postalCode/country required, label optional AddressLabel enum, latitude/longitude optional number); createAddressSchema extends base; updateAddressSchema = base.partial()
2.Create src/services/address.service.ts
3.getAll(userId): prisma.address.findMany({where:{userId}, orderBy:[{isDefault:'desc'},{createdAt:'desc'}]})
4.getOne(id, userId): prisma.address.findFirst({where:{id,userId}}) — throw 404 if null; this scopes access to owner only
5.create(userId, dto): count existing — if 0 force isDefault=true; prisma.address.create({data:{...dto,userId,isDefault}})
6.update(id, userId, dto): call getOne for ownership; if dto.isDefault===true call setDefault then return; prisma.address.update({where:{id},data:dto})
7.delete(id, userId): call getOne for ownership check; const wasDefault = address.isDefault; prisma.address.delete({where:{id}}); if wasDefault: set most recently created remaining address as default using prisma.address.findFirst + update
8.setDefaut(id, userId): prisma.$transaction([prisma.address.updateMany({where:{userId},data:{isDefault:false}}), prisma.address.update({where:{id},data:{isDefault:true}})]) — atomic: both ops in one transaction
9.Create src/controllers/address.controller.ts and src/routes/address.routes.ts — all behind isAuthenticated; add PATCH /:id/default route; mount app.use('/api/addresses', addressRoutes)
Files Modified / Created
FILE	src/validators/address.validator.ts  ← CREATE
	src/services/address.service.ts  ← CREATE
	src/controllers/address.controller.ts  ← CREATE
	src/routes/address.routes.ts  ← CREATE
	src/server.ts  ← MODIFY
Connected Files (Read Only — Do Not Modify)
READ	src/config/prisma.ts  ← queries + $transaction
	prisma/schema.prisma  ← Address model
	src/middleware/auth.ts  ← isAuthenticated
	src/utils/AppError.ts  ← errors


	Phase 7  Order Management
Objective: Add Order, OrderItem, and OrderTimeline models to schema.prisma. The createFromCart service method uses prisma.$transaction to atomically validate stock, snapshot prices, reserve inventory, create the order, and clear the cart. Assign a senior developer — this is the most critical phase.

Order Prisma Schema + Migration   [Senior Backend Developer]
Branch: feature/order-schema
Three new tables: orders, order_items (embedded price/product snapshots), and order_timeline (audit log). DBeaver will show all three with their FKs after migration.
Step-by-Step Tasks
#	Task
1.	Open prisma/schema.prisma — add Order model
2.	Order fields: id Int @id @default(autoincrement()), orderNumber String @unique @map('order_number'), userId Int @map('user_id'), sellerId Int @map('seller_id'), status OrderStatus @default(PENDING), paymentMethod PaymentMethod, subtotal Decimal @db.Decimal(10,2), discount Decimal @default(0) @db.Decimal(10,2), tax Decimal @default(0) @db.Decimal(10,2), shippingFee Decimal @default(0) @db.Decimal(10,2), total Decimal @db.Decimal(10,2), couponId Int? @map('coupon_id'), paymentId Int? @unique @map('payment_id'), cancelReason String? @map('cancel_reason'), shippingRecipientName String @map('shipping_recipient_name'), shippingPhone String @map('shipping_phone'), shippingAddressLine1 String @map('shipping_address_line1'), shippingAddressLine2 String? @map('shipping_address_line2'), shippingCity String @map('shipping_city'), shippingState String @map('shipping_state'), shippingPostalCode String @map('shipping_postal_code'), shippingCountry String @map('shipping_country'), createdAt DateTime @default(now()), updatedAt DateTime @updatedAt
3.	Add enums: enum OrderStatus { PENDING CONFIRMED PROCESSING SHIPPED DELIVERED CANCELLED REFUNDED }; enum PaymentMethod { PAYPAL STRIPE COD }
4.	Add Order relations: user User; seller User @relation('SellerOrders'); items OrderItem[]; timeline OrderTimeline[]; @@map('orders'); @@index([userId,status]); @@index([sellerId,status]); @@index([createdAt])
5.	Add OrderItem model: id Int @id @default(autoincrement()), orderId Int @map('order_id'), productId Int @map('product_id'), sku String?, name String, image String?, price Decimal @db.Decimal(10,2), quantity Int, subtotal Decimal @db.Decimal(10,2); relations: order Order; product Product @relation; @@map('order_items')
6.	Add OrderTimeline model: id Int @id @default(autoincrement()), orderId Int @map('order_id'), status OrderStatus, note String?, updatedById Int? @map('updated_by_id'), createdAt DateTime @default(now()); relations: order Order; updatedBy User?; @@map('order_timeline')
7.	Add reverse relations: User model gets orders Order[], sellerOrders Order[] @relation('SellerOrders'); Product model gets orderItems OrderItem[]
8.Run: npx prisma migrate dev --name add_order_tables && npx prisma generate
9.	Verify in DBeaver: orders, order_items, order_timeline tables with all FKs visible
Files Modified / Created
FILE	prisma/schema.prisma  ← MODIFY (add Order, OrderItem, OrderTimeline, enums + reverse relations)
	prisma/migrations/[timestamp]_add_order_tables/migration.sql  ← AUTO-GENERATED
Connected Files (Read Only — Do Not Modify)
READ	src/config/prisma.ts  ← Client regenerated

Order Validator   [Backend Developer]
Branch: feature/order-validator
Zod schemas plus the state-machine constants for valid order transitions per status and per role.
Step-by-Step Tasks
#	Task
1.Create src/validators/order.validator.ts
2.createOrderSchema: addressId z.number().int().positive() required, paymentMethod z.enum(['PAYPAL','STRIPE','COD']) required, couponCode optional string
3.updateOrderStatusSchema: status z.enum([all OrderStatus values]) required, note optional string max 300
4.cancelOrderSchema: reason z.string().min(10).max(500) required
5.Export const VALID_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = { PENDING:['CONFIRMED','CANCELLED'], CONFIRMED:['PROCESSING','CANCELLED'], PROCESSING:['SHIPPED'], SHIPPED:['DELIVERED'], DELIVERED:['REFUNDED'], CANCELLED:[], REFUNDED:[] }
6.Export const ROLE_ALLOWED_TRANSITIONS: Record<string, OrderStatus[]> = { SELLER:['SHIPPED'], ADMIN:['CONFIRMED','PROCESSING','SHIPPED','DELIVERED','CANCELLED','REFUNDED'], CUSTOMER:['CANCELLED'] }
7.Export all DTO types
Files Modified / Created
FILE	src/validators/order.validator.ts  ← CREATE
Connected Files (Read Only — Do Not Modify)
READ	prisma/schema.prisma  ← OrderStatus enum reference

Order Service — Transactional Order Creation   [Senior Backend Developer]
Branch: feature/order-service
The createFromCart method is the most critical function in the backend. Uses prisma.$transaction() with an interactive transaction (callback form) to ensure all 6 steps are atomic. If anything fails, Prisma rolls back the entire transaction automatically.
Step-by-Step Tasks
#	Task
1.Create src/services/order.service.ts — import prisma, AppError, cartService, addressService, inventoryService
2.createFromCart(userId, dto): wrap everything in prisma.$transaction(async (tx) => { ... })
3.	Step 1 inside transaction: fetch cart with items; throw 400 'Cart is empty' if no items
4.	Step 2: call cartService.validateCartStock(userId); throw 400 with issues if not valid
5.	Step 3: call addressService.getOne(dto.addressId, userId); create shippingAddress snapshot object from address fields
6.	Step 4: snapshot all prices from cart.items (use item.priceSnapshot not current product price)
7.	Step 5: if dto.couponCode provided, call couponService.validate() — throw 400 if invalid; calculate discount
8.	Step 6: calculate totals {subtotal, discount, tax:subtotal*0.1, shippingFee:0, total}
9.	Step 7: generate unique orderNumber — 'ORD-'+YYYYMMDD+'-'+nanoid(5); check tx.order.findUnique({where:{orderNumber}}) — retry with longer if collision
10.	Step 8: for each cart item call tx.inventory.update({where:{productId:item.productId}, data:{reserved:{increment:item.quantity}}}) — reserve stock within transaction
11.	Step 9: tx.order.create({data:{orderNumber, userId, sellerId (from first product), status:'PENDING', paymentMethod:dto.paymentMethod, ...pricingFields, ...shippingFields, items:{create: snapshotItems}, timeline:{create:{status:'PENDING',note:'Order created',updatedById:userId}}}})
12.	Step 10: tx.cartItem.deleteMany({where:{cartId:cart.id}}) — clear cart within same transaction
13.	After transaction: if dto.couponCode call couponService.apply() outside transaction (log usage)
14.getAll/getOne/updateStatus/cancelOrder: implement using Prisma queries with VALID_TRANSITIONS and ROLE_ALLOWED_TRANSITIONS checks; push to timeline using prisma.orderTimeline.create on every status change
Files Modified / Created
FILE	src/services/order.service.ts  ← CREATE
Connected Files (Read Only — Do Not Modify)
READ	src/config/prisma.ts  ← $transaction + queries
	prisma/schema.prisma  ← Order models
	src/services/cart.service.ts  ← validateCartStock
	src/services/address.service.ts  ← getOne for snapshot
	src/validators/order.validator.ts  ← transition maps
	src/utils/AppError.ts  ← errors

Order Controller & Routes   [Backend Developer]
Branch: feature/order-routes
HTTP layer for orders. All routes are authenticated. Seller and admin routes check role via middleware.
Step-by-Step Tasks
#	Task
1.Create src/controllers/order.controller.ts: createOrder, getMyOrders, getOrderById, updateOrderStatus, cancelOrder, getAllOrders (admin)
2.createOrder: req.body + req.user.id → orderService.createFromCart → return 201
3.getMyOrders: req.user.id + req.user.role + req.query filters → orderService.getAll → paginated
4.getOrderById: req.params.id + req.user → orderService.getOne with access check
5.updateOrderStatus: req.params.id + req.body + req.user.role → orderService.updateStatus
6.cancelOrder: req.params.id + req.body.reason + req.user.id → orderService.cancelOrder
7.getAllOrders: admin only, full filter support
8.Create src/routes/order.routes.ts: POST / → isAuthenticated → validate(createOrderSchema); GET / → isAuthenticated; GET /admin/all → isAdmin; GET /:id → isAuthenticated; PATCH /:id/status → isSellerOrAdmin; POST /:id/cancel → isAuthenticated
9.Mount: app.use('/api/orders', orderRoutes)
Files Modified / Created
FILE	src/controllers/order.controller.ts  ← CREATE
	src/routes/order.routes.ts  ← CREATE
	src/server.ts  ← MODIFY
Connected Files (Read Only — Do Not Modify)
READ	src/services/order.service.ts  ← called
	src/validators/order.validator.ts  ← schemas
	src/middleware/auth.ts  ← all guards
	src/utils/asyncHandler.ts  ← wrapper


	Phase 8  Payment Integration — PayPal
Objective: Add the Payment model to schema.prisma. Build the PayPal provider abstraction and payment service. CRITICAL: The /webhook route must use express.raw() body parser for PayPal signature verification — register it before the global express.json() middleware in server.ts.

Payment Prisma Schema + Migration   [Backend Developer]
Branch: feature/payment-schema
Payment table linked to orders. The Refund table is separate (one Payment has many Refunds) for clean normalization — visible in DBeaver as a payments → refunds relationship.
Step-by-Step Tasks
#	Task
1.	Open prisma/schema.prisma — add Payment model
2.	Payment fields: id Int @id @default(autoincrement()), orderId Int @unique @map('order_id'), userId Int @map('user_id'), provider PaymentProvider, providerOrderId String? @map('provider_order_id'), captureId String? @map('capture_id'), amount Decimal @db.Decimal(10,2), currency String @default('USD'), status PaymentStatus @default(PENDING), metadata Json?, createdAt DateTime @default(now()), updatedAt DateTime @updatedAt
3.	Add enums: enum PaymentProvider { PAYPAL STRIPE COD }; enum PaymentStatus { PENDING COMPLETED FAILED REFUNDED PARTIALLY_REFUNDED }
4.	Add Refund model: id Int @id @default(autoincrement()), paymentId Int @map('payment_id'), refundId String @map('refund_id'), amount Decimal @db.Decimal(10,2), reason String, processedAt DateTime @default(now()); relation: payment Payment @relation; @@map('refunds')
5.	Add Payment relations: order Order @relation; user User @relation; refunds Refund[]; @@map('payments'); @@index([userId,createdAt]); @@index([status])
6.	Add reverse relations: Order model gets payment Payment?; User model gets payments Payment[]
7.Run: npx prisma migrate dev --name add_payment_refund_tables && npx prisma generate
8.	Verify in DBeaver: payments with unique FK to orders; refunds with FK to payments
Files Modified / Created
FILE	prisma/schema.prisma  ← MODIFY (add Payment, Refund, enums + reverse relations)
	prisma/migrations/[timestamp]_add_payment_refund_tables/migration.sql  ← AUTO-GENERATED
Connected Files (Read Only — Do Not Modify)
READ	src/config/prisma.ts  ← Client regenerated

PayPal Provider + Payment Types   [Senior Backend Developer]
Branch: feature/payment-provider
Provider-agnostic TypeScript interfaces first, then the PayPal implementation. Adding Stripe later only requires a new class implementing the same interface.
Step-by-Step Tasks
#	Task
1.Create src/lib/payments/types.ts: interface PaymentProvider with methods createOrder, captureOrder, refund, verifyWebhook; define types ProviderOrder, CaptureResult, RefundResult, WebhookEvent
2.Install PayPal SDK: npm install @paypal/checkout-server-sdk
3.Create src/lib/payments/paypal.ts: class PayPalProvider implements PaymentProvider
4.	Constructor: read PAYPAL_CLIENT_ID, PAYPAL_CLIENT_SECRET, PAYPAL_MODE, PAYPAL_WEBHOOK_ID from process.env; initialize PayPal HttpClient with SandboxEnvironment or LiveEnvironment based on PAYPAL_MODE
5.createOrder(amount, currency, metadata): OrdersCreateRequest with CAPTURE intent and purchase_unit; custom_id=metadata.orderId for tracking; return {providerOrderId, approvalUrl, status}
6.captureOrder(providerOrderId): OrdersCaptureRequest; map response to CaptureResult
7.refund(captureId, amount, reason): use Payments API CapturesRefundRequest
8.verifyWebhook(headers, rawBody): NotificationsVerifySignatureRequest with PAYPAL_WEBHOOK_ID; return parsed WebhookEvent on success; throw AppError('Invalid webhook',400) on failure
9.Add to .env: PAYPAL_CLIENT_ID=, PAYPAL_CLIENT_SECRET=, PAYPAL_WEBHOOK_ID=, PAYPAL_MODE=sandbox
10.Export: export const paypalProvider = new PayPalProvider()
Files Modified / Created
FILE	src/lib/payments/types.ts  ← CREATE
	src/lib/payments/paypal.ts  ← CREATE
	.env  ← MODIFY (add PayPal vars)
Connected Files (Read Only — Do Not Modify)
READ	package.json  ← @paypal/checkout-server-sdk installed
	src/utils/AppError.ts  ← errors

Payment Validator, Service, Controller & Routes   [Senior Backend Developer]
Branch: feature/payment-routes
Payment service orchestrates the flow using Prisma. The webhook route MUST use express.raw() — register this before app.use(express.json()) in server.ts or the signature verification will always fail.
Step-by-Step Tasks
#	Task
1.Create src/validators/payment.validator.ts: initiatePaymentSchema (orderId int positive, provider enum PAYPAL|COD); capturePaymentSchema (providerOrderId string required); refundSchema (paymentId int positive, amount optional positive, reason min 10 chars)
2.Create src/services/payment.service.ts
3.initiate(userId, orderId, provider): fetch order (verify userId + PENDING status); if provider=COD skip provider call and create Payment with status COMPLETED, update order to CONFIRMED; else call paypalProvider.createOrder(); create Payment record status=PENDING; return {paymentId, approvalUrl}
4.capture(userId, providerOrderId): findFirst Payment by providerOrderId; if status=COMPLETED return existing (idempotency); call paypalProvider.captureOrder(); prisma.$transaction: update Payment {status:COMPLETED,captureId,metadata}; for each order item: prisma.inventory.update({data:{quantity:{decrement:qty},reserved:{decrement:qty}}}); prisma.order.update({data:{status:'CONFIRMED'}}); prisma.orderTimeline.create; return payment
5.handleWebhook(provider, headers, rawBody): verify signature; check event type; if PAYMENT.CAPTURE.COMPLETED and not already completed call capture flow; always return 200
6.refund(paymentId, dto): fetch payment (COMPLETED); call provider.refund(); prisma.$transaction: prisma.refund.create; prisma.payment.update status; prisma.order.update status REFUNDED
7.Create src/controllers/payment.controller.ts and src/routes/payment.routes.ts
8.CRITICAL in src/server.ts: add express.raw({type:'application/json'}) BEFORE app.use(express.json()) specifically for the webhook path: app.use('/api/payments/webhook', express.raw({type:'*/*'})); then app.use('/api/payments', paymentRoutes)
9.Webhook route in routes file: POST /webhook/:provider — NO isAuthenticated middleware; handler reads req.body as Buffer
Files Modified / Created
FILE	src/validators/payment.validator.ts  ← CREATE
	src/services/payment.service.ts  ← CREATE
	src/controllers/payment.controller.ts  ← CREATE
	src/routes/payment.routes.ts  ← CREATE
	src/server.ts  ← MODIFY (raw body for webhook — ordering critical)
Connected Files (Read Only — Do Not Modify)
READ	src/config/prisma.ts  ← $transaction + queries
	src/lib/payments/paypal.ts  ← provider
	src/lib/payments/types.ts  ← interfaces
	src/services/order.service.ts  ← updateStatus called
	prisma/schema.prisma  ← Payment, Refund models
	src/middleware/auth.ts  ← isAuthenticated on non-webhook routes


	Phase 9  Product Reviews & Ratings
Objective: Add Review model to schema.prisma with a unique constraint on (productId, userId) to prevent duplicate reviews at the database level. The updateRatingAggregate method uses Prisma's aggregate() to recalculate product ratings after every review change.

Review Prisma Schema + Migration   [Backend Developer]
Branch: feature/review-schema
Review table with composite unique constraint and relation to Order for verified-purchase enforcement. DBeaver will show the reviews table with FKs to users, products, and orders.
Step-by-Step Tasks
#	Task
1.	Open prisma/schema.prisma — add Review model
2.	Review fields: id Int @id @default(autoincrement()), productId Int @map('product_id'), userId Int @map('user_id'), orderId Int @map('order_id'), rating Int, title String, body String, images String[], isVerifiedPurchase Boolean @default(false) @map('is_verified_purchase'), helpfulVotes Int @default(0) @map('helpful_votes'), status ReviewStatus @default(APPROVED), createdAt DateTime @default(now()), updatedAt DateTime @updatedAt
3.	Add ReviewStatus enum: enum ReviewStatus { PENDING APPROVED REJECTED }
4.	Add ReviewHelpfulVote model to track who voted: id Int @id @default(autoincrement()), reviewId Int @map('review_id'), userId Int @map('user_id'); @@unique([reviewId,userId]); @@map('review_helpful_votes')
5.	Add Review relations: product Product; user User @relation; order Order @relation; helpfulVoteRecords ReviewHelpfulVote[]; @@unique([productId,userId]); @@map('reviews'); @@index([productId,status,rating]); @@index([userId])
6.	Add reverse relations: Product gets reviews Review[]; User gets reviews Review[]; Order gets reviews Review[]
7.Run: npx prisma migrate dev --name add_review_tables && npx prisma generate
8.	Verify DBeaver: reviews with composite unique on (product_id, user_id); review_helpful_votes with unique on (review_id, user_id)
Files Modified / Created
FILE	prisma/schema.prisma  ← MODIFY (add Review, ReviewHelpfulVote, ReviewStatus + reverse relations)
	prisma/migrations/[timestamp]_add_review_tables/migration.sql  ← AUTO-GENERATED
Connected Files (Read Only — Do Not Modify)
READ	src/config/prisma.ts  ← Client regenerated

Review Validator, Service, Controller & Routes   [Backend Developer]
Branch: feature/review-crud
Verified-purchase enforcement and rating aggregation. Prisma's aggregate() replaces MongoDB's aggregation pipeline. The voteHelpful method uses a transaction to prevent double-voting.
Step-by-Step Tasks
#	Task
1.Create src/validators/review.validator.ts: createReviewSchema (productId int, orderId int, rating int min 1 max 5, title 5-100, body 20-2000, images optional URL array max 5); updateReviewSchema = pick(['rating','title','body','images']).partial(); filterSchema for listing
2.Create src/services/review.service.ts
3.create(userId, dto): (1) verify order exists: prisma.order.findFirst({where:{id:dto.orderId, userId, status:'DELIVERED', items:{some:{productId:dto.productId}}}}) — throw 403 if null; (2) check prisma.review.findUnique({where:{productId_userId:{productId,userId}}}) — throw 409 'Already reviewed'; (3) prisma.review.create({data:{...dto,userId,isVerifiedPurchase:true}}); (4) call updateRatingAggregate(productId)
4.getByProduct(productId, filters): prisma.review.findMany({where:{productId,status:'APPROVED',...ratingFilter}, include:{user:{select:{id,name,avatarUrl}}}, orderBy, skip, take})
5.update(id, userId, dto): findFirst({where:{id,userId}}) for ownership; prisma.review.update; call updateRatingAggregate
6.delete(id, userId, isAdmin): ownership or admin check; prisma.review.delete; call updateRatingAggregate
7.voteHelpful(reviewId, voterId): prisma.$transaction([prisma.reviewHelpfulVote.create({data:{reviewId,userId:voterId}}), prisma.review.update({where:{id:reviewId},data:{helpfulVotes:{increment:1}}})]) — if vote create fails with unique constraint error, throw 409 'Already voted'
8.updateRatingAggregate(productId): const result = await prisma.review.aggregate({where:{productId,status:'APPROVED'},_avg:{rating:true},_count:true}); prisma.product.update({where:{id:productId},data:{averageRating:result._avg.rating??0, reviewCount:result._count}})
9.Create controllers and routes — mount two route groups: app.use('/api/products/:productId/reviews', reviewPublicRoutes) and app.use('/api/reviews', reviewCRUDRoutes)
Files Modified / Created
FILE	src/validators/review.validator.ts  ← CREATE
	src/services/review.service.ts  ← CREATE
	src/controllers/review.controller.ts  ← CREATE
	src/routes/review.routes.ts  ← CREATE
	src/server.ts  ← MODIFY (mount 2 route groups)
Connected Files (Read Only — Do Not Modify)
READ	src/config/prisma.ts  ← queries + $transaction
	prisma/schema.prisma  ← Review, ReviewHelpfulVote
	src/middleware/auth.ts  ← isAuthenticated
	src/utils/AppError.ts  ← errors


	Phase 10  Coupons & Discounts
Objective: Add Coupon and CouponUsage models to schema.prisma. The CouponUsage table replaces MongoDB's embedded usageLog array — each use is its own row, making per-user limit checks a simple prisma.couponUsage.count() query. Integration into order.service.ts adds ~15 lines.

Coupon Prisma Schema + Migration   [Backend Developer]
Branch: feature/coupon-schema
Two tables: coupons (the coupon definition) and coupon_usages (one row per use). DBeaver will show the FK from coupon_usages to coupons, orders, and users.
Step-by-Step Tasks
#	Task
1.	Open prisma/schema.prisma — add Coupon model
2.	Coupon fields: id Int @id @default(autoincrement()), code String @unique, type CouponType, value Decimal @db.Decimal(10,2), minOrderAmount Decimal @default(0) @db.Decimal(10,2) @map('min_order_amount'), maxDiscount Decimal? @db.Decimal(10,2) @map('max_discount'), usageLimit Int? @map('usage_limit'), usedCount Int @default(0) @map('used_count'), perUserLimit Int @default(1) @map('per_user_limit'), expiresAt DateTime? @map('expires_at'), isActive Boolean @default(true) @map('is_active'), createdAt DateTime @default(now()), updatedAt DateTime @updatedAt
3.	Add enum: enum CouponType { PERCENTAGE FIXED FREE_SHIPPING }
4.	Add CouponCategory join table: couponId Int, categoryId Int; @@id([couponId,categoryId]); @@map('coupon_categories')
5.	Add CouponUsage model: id Int @id @default(autoincrement()), couponId Int @map('coupon_id'), userId Int @map('user_id'), orderId Int @unique @map('order_id'), discountAmount Decimal @db.Decimal(10,2) @map('discount_amount'), usedAt DateTime @default(now()) @map('used_at'); relations; @@map('coupon_usages'); @@index([couponId,userId])
6.	Add Coupon relations: usages CouponUsage[]; categories CouponCategory[]; @@map('coupons'); @@index([isActive,expiresAt])
7.	Add reverse relation to Order model: coupon Coupon? @relation; couponId Int?
8.Run: npx prisma migrate dev --name add_coupon_tables && npx prisma generate
9.	Verify DBeaver: coupons, coupon_usages, coupon_categories tables
Files Modified / Created
FILE	prisma/schema.prisma  ← MODIFY (add Coupon, CouponUsage, CouponCategory, CouponType enum + reverse on Order)
	prisma/migrations/[timestamp]_add_coupon_tables/migration.sql  ← AUTO-GENERATED
Connected Files (Read Only — Do Not Modify)
READ	src/config/prisma.ts  ← Client regenerated

Coupon Validator, Service, Controller & Routes + Order Integration   [Backend Developer]
Branch: feature/coupon-crud
Complete coupon system with order.service.ts integration. In Prisma there's no atomic $inc like MongoDB — use prisma.$transaction with optimistic locking pattern to prevent race conditions on limited coupons.
Step-by-Step Tasks
#	Task
1.Create src/validators/coupon.validator.ts: createCouponSchema (code uppercase regex, type enum, value positive, optional fields); updateCouponSchema = partial; applyCouponSchema (code string, cartSubtotal positive)
2.Create src/services/coupon.service.ts
3.	validate(code, userId, cartSubtotal, categoryIds[]): prisma.coupon.findUnique({where:{code:code.toUpperCase()}}); check isActive; check expiresAt > now; check usedCount < usageLimit if set; check user usage: prisma.couponUsage.count({where:{couponId,userId}}) < perUserLimit; check cartSubtotal >= minOrderAmount; check categories if restricted; return {valid,coupon,discountAmount}
4.calculateDiscount(coupon, subtotal): PERCENTAGE → Decimal math: min(subtotal * value/100, maxDiscount??Infinity); FIXED → min(value, subtotal); FREE_SHIPPING → {discountAmount:0, freeShipping:true}
5.apply(couponId, userId, orderId, discountAmount): use prisma.$transaction([prisma.coupon.update({where:{id:couponId},data:{usedCount:{increment:1}}}), prisma.couponUsage.create({data:{couponId,userId,orderId,discountAmount}})])
6.Admin CRUD: create, update, deactivate (set isActive=false), getAll with pagination, getUsageReport(couponId) using prisma.couponUsage.aggregate
7.Create controllers and routes: POST /validate → isAuthenticated; admin CRUD behind isAdmin; mount app.use('/api/coupons', couponRoutes)
8.INTEGRATION — open src/services/order.service.ts: after validateCartStock, if dto.couponCode exists import couponService and call validate(); add discountAmount to pricing calc; after tx.order.create(), call couponService.apply() outside the transaction
9.Mount: app.use('/api/coupons', couponRoutes)
Files Modified / Created
FILE	src/validators/coupon.validator.ts  ← CREATE
	src/services/coupon.service.ts  ← CREATE
	src/controllers/coupon.controller.ts  ← CREATE
	src/routes/coupon.routes.ts  ← CREATE
	src/server.ts  ← MODIFY
	src/services/order.service.ts  ← MODIFY (~15 lines)
Connected Files (Read Only — Do Not Modify)
READ	src/config/prisma.ts  ← $transaction + queries
	prisma/schema.prisma  ← Coupon, CouponUsage
	src/middleware/auth.ts  ← isAuthenticated, isAdmin
	src/utils/AppError.ts  ← errors


	Phase 11  Seller, Admin & Inventory Dashboards
Objective: Read-heavy aggregation endpoints using Prisma's groupBy(), aggregate(), and $queryRaw for complex SQL. No new migrations needed — all tables exist from previous phases. Prisma's groupBy() replaces MongoDB's $group aggregation pipeline. Assign senior developers.

Inventory Service & Routes   [Backend Developer]
Branch: feature/inventory-service
Add auditLog tracking via a new InventoryLog table — requires a small migration. Internal methods (reserve/release/deduct) are called by order and payment services only. HTTP endpoints expose overview and manual adjustment.
Step-by-Step Tasks
#	Task
1.	Open prisma/schema.prisma — add InventoryLog model: id Int @id @default(autoincrement()), inventoryId Int @map('inventory_id'), delta Int, reason String, beforeQty Int @map('before_qty'), afterQty Int @map('after_qty'), adjustedById Int? @map('adjusted_by_id'), createdAt DateTime @default(now()); relations to Inventory and User; @@map('inventory_logs')
2.	Add inventoryLogs InventoryLog[] reverse relation to Inventory model
3.Run: npx prisma migrate dev --name add_inventory_log && npx prisma generate
4.Create src/services/inventory.service.ts
5.reserveStock(productId, qty, tx?): use tx??prisma — inventory.update({where:{id:inv.id, quantity:{gte:inv.reserved+qty}},data:{reserved:{increment:qty}}}) — the where condition prevents over-reservation; if update returns null throw 400
6.releaseReservation(productId, qty): inventory.update({data:{reserved:{decrement:qty}}}) with floor protection
7.deductStock(productId, qty): inventory.update({data:{quantity:{decrement:qty},reserved:{decrement:qty}}})
8.manualAdjust(productId, delta, reason, adjustedById): prisma.$transaction: fetch inventory, validate quantity+delta>=0, update quantity, create InventoryLog
9.getInventoryOverview(sellerId?): prisma.$queryRaw or findMany with join — return products + inventory; filter by sellerId if provided; paginate
10.getLowStockAlerts(sellerId?): findMany where quantity <= lowStockThreshold, join Product for name+sku
11.Create controllers/inventory.controller.ts and routes/inventory.routes.ts — mount app.use('/api/inventory', inventoryRoutes)
Files Modified / Created
FILE	prisma/schema.prisma  ← MODIFY (add InventoryLog + reverse relation)
	prisma/migrations/[timestamp]_add_inventory_log/migration.sql  ← AUTO-GENERATED
	src/services/inventory.service.ts  ← CREATE
	src/controllers/inventory.controller.ts  ← CREATE
	src/routes/inventory.routes.ts  ← CREATE
	src/server.ts  ← MODIFY
Connected Files (Read Only — Do Not Modify)
READ	src/config/prisma.ts  ← $transaction + queries
	prisma/schema.prisma  ← Inventory, InventoryLog
	src/middleware/auth.ts  ← isSeller, isAdmin
	src/utils/AppError.ts  ← errors

Seller Dashboard Service & Routes   [Senior Backend Developer]
Branch: feature/seller-dashboard
Seller metrics using Prisma groupBy() and aggregate(). All queries are strictly scoped to sellerId. Returns chart-ready arrays for the frontend.
Step-by-Step Tasks
#	Task
1.Create src/services/seller.service.ts
2.getDashboardStats(sellerId): Promise.all — totalRevenue: prisma.order.aggregate({where:{sellerId,status:'DELIVERED'},_sum:{total:true}}); totalOrders: prisma.order.count({where:{sellerId}}); totalProducts: prisma.product.groupBy({by:['status'],where:{sellerId},_count:true}); averageRating: prisma.review.aggregate({where:{product:{sellerId}},_avg:{rating:true}}); pendingOrders: count where status IN ['PENDING','CONFIRMED','PROCESSING']; lowStockCount: from inventory service
3.getRevenueChart(sellerId, period, startDate, endDate): use prisma.$queryRaw with PostgreSQL DATE_TRUNC: SELECT DATE_TRUNC(${period}, created_at) as date, SUM(total) as revenue, COUNT(*) as order_count FROM orders WHERE seller_id=${sellerId} AND created_at BETWEEN ${startDate} AND ${endDate} GROUP BY date ORDER BY date ASC
4.getTopProducts(sellerId, limit=5): prisma.$queryRaw — join order_items with orders filtered by sellerId, GROUP BY product_id, SUM price*quantity as revenue, ORDER BY revenue DESC, join products for name+image
5.getPendingOrders(sellerId, page, limit): prisma.order.findMany({where:{sellerId,status:{in:['PENDING','CONFIRMED','PROCESSING']}},include:{user:{select:{id,name,email}}},orderBy:{createdAt:'desc'},skip,take})
6.getRecentReviews(sellerId, limit): prisma.review.findMany({where:{product:{sellerId}},include:{user:{select:{id,name,avatarUrl}},product:{select:{id,name}}},orderBy:{createdAt:'desc'},take:limit})
7.getOrderStatusBreakdown(sellerId): prisma.order.groupBy({by:['status'],where:{sellerId},_count:{status:true}}) — returns [{status, _count:{status:N}}]
8.Create src/controllers/seller.controller.ts and src/routes/seller.routes.ts — all behind isSeller; mount app.use('/api/seller', sellerRoutes)
Files Modified / Created
FILE	src/services/seller.service.ts  ← CREATE
	src/controllers/seller.controller.ts  ← CREATE
	src/routes/seller.routes.ts  ← CREATE
	src/server.ts  ← MODIFY
Connected Files (Read Only — Do Not Modify)
READ	src/config/prisma.ts  ← groupBy, aggregate, $queryRaw
	src/services/inventory.service.ts  ← getLowStockAlerts
	src/middleware/auth.ts  ← isSeller
	src/utils/asyncHandler.ts  ← wrapper

Admin Dashboard Service & Routes   [Senior Backend Developer]
Branch: feature/admin-dashboard
Platform-wide metrics with period comparison. Uses Prisma groupBy() and aggregate() plus $queryRaw for complex SQL. getSystemHealth checks Prisma and Redis connectivity.
Step-by-Step Tasks
#	Task
1.Create src/services/admin.service.ts
2.getPlatformStats(): Promise.all — totalUsers: prisma.user.count({where:{isActive:true}}); totalSellers: prisma.user.count({where:{role:'SELLER'}}); totalProducts: prisma.product.count({where:{status:'PUBLISHED'}}); totalOrders: prisma.order.count(); GMV: prisma.order.aggregate({where:{status:{in:['DELIVERED','REFUNDED']}},_sum:{total:true}}); compute thisMonth vs lastMonth GMV for changePercent
3.getUserGrowthChart(period): prisma.$queryRaw — SELECT DATE_TRUNC(${period}, created_at) as date, COUNT(*) as new_users FROM users WHERE is_active=true GROUP BY date ORDER BY date ASC
4.getOrderVolumeChart(period): prisma.$queryRaw — SELECT DATE_TRUNC(${period}, created_at) as date, COUNT(*) as order_count, SUM(total) as revenue FROM orders GROUP BY date ORDER BY date ASC
5.getTopSellers(limit): prisma.$queryRaw — join orders + users WHERE orders.status='DELIVERED' GROUP BY seller_id, SUM total, ORDER BY revenue DESC, LIMIT limit
6.getTopCategories(limit): prisma.product.groupBy({by:['categoryId'],_count:{id:true},_sum:{soldCount:true},orderBy:{_sum:{soldCount:'desc'}},take:limit}) — then populate category names
7.getRecentOrders(limit): prisma.order.findMany({include:{user:{select:{id,name}}},orderBy:{createdAt:'desc'},take:limit})
8.getPendingReviews(): prisma.review.findMany({where:{status:'PENDING'},include:{user:{select:{id,name}},product:{select:{id,name}}},orderBy:{createdAt:'asc'}})
9.getSystemHealth(): { dbStatus: await prisma.$queryRaw`SELECT 1` then 'ok', redisStatus: await redis.ping() then 'ok', uptime: process.uptime(), memory: process.memoryUsage() }
10.Create src/controllers/admin.controller.ts and src/routes/admin.routes.ts — all behind isAdmin; mount app.use('/api/admin', adminRoutes)
Files Modified / Created
FILE	src/services/admin.service.ts  ← CREATE
	src/controllers/admin.controller.ts  ← CREATE
	src/routes/admin.routes.ts  ← CREATE
	src/server.ts  ← MODIFY
Connected Files (Read Only — Do Not Modify)
READ	src/config/prisma.ts  ← all queries
	src/config/redis.ts  ← health check ping
	src/middleware/auth.ts  ← isAdmin
	src/utils/asyncHandler.ts  ← wrapper



Global Standards — All Phases
•	Branch naming: feature/{feature-name} or setup/{setup-name}. Never commit directly to main or develop.
•	Schema changes: Any new Prisma model or field requires a migration. Always run: npx prisma migrate dev --name [description]. Commit both schema.prisma and the generated migration SQL. Teammates run npx prisma migrate deploy to apply.
•	DBeaver sync: After every migration, right-click the connection in DBeaver → Refresh to see new tables and columns.
•	prisma generate: Run npx prisma generate after every schema.prisma change to update the TypeScript client types.
•	No direct delete: Use soft delete (isActive=false + deletedAt=now). Never use prisma.model.delete() for user-facing data.
•	Transactions: Use prisma.$transaction([]) for independent operations, prisma.$transaction(async tx=>{}) for dependent multi-step operations.
•	Response shape: All endpoints return { success: boolean, data: any, message: string, pagination?: {page,limit,total,totalPages} }.
•	Decimal not Float: All money fields use Decimal + @db.Decimal(10,2). Never Float for prices.
•	Tests required: Unit tests for services (mock prisma), integration tests for routes (test DB). PRs cannot merge without tests passing.

File Storage	Cloudinary — product images, avatars, review images via @cloudinary/sdk
API Docs	Swagger / OpenAPI 3.1 via swagger-ui-express + zod-openapi
CI/CD	GitHub Actions — lint, test, build, Docker push on every PR

•	Email verification: Users must verify email before placing orders. Never skip the isEmailVerified guard in order.service.ts.
•	File uploads: Always validate MIME type AND file size in both the multer filter and the upload service (double validation). Never trust the client-supplied Content-Type header alone.
•	STAFF scoping: Any route that a SELLER can access must also work for STAFF — but STAFF queries must be scoped to their sellerId. Use the requireSameSeller middleware rather than duplicating this check in services.
•	CI required: Every branch must pass all CI jobs before merge. No --no-verify commits. The PR template checklist is mandatory.
•	API docs: Any new endpoint requires a corresponding registry.registerPath() call in the matching openapi/paths file before the PR is approved.
