<!-- AGENTS.md — Leather-Inventory (Inventory Management System) -->

This document describes the full project structure, technology stack, conventions, and known issues. It is intended for AI coding agents and human developers who need to onboard quickly. The reader is assumed to know nothing about this project.

---

## Project Overview

**Leather-Inventory** is a full-stack inventory management system. It tracks products, stores, stock movements (goods-in), sales, and transfers between locations. The project is organized as a monorepo with two main applications:

- **`api/`** — Node.js / Express REST API backed by MongoDB (Mongoose).
- **`app/`** — React 19 / TypeScript single-page application built with Vite.

The repository is located at `C:\Users\HP\Documents\My-Project\Inventory Management System`.

---

## Technology Stack

### Backend (`api/`)

| Layer | Technology | Version (specified) |
|-------|-----------|---------------------|
| Runtime | Node.js | 18 (Docker base image) |
| Framework | Express | ^4.18.0 |
| Database | MongoDB | 6 (via Docker) |
| ODM | Mongoose | ^7.0.0 |
| Config | dotenv | ^16.0.0 |
| Auth | bcryptjs, jsonwebtoken | ^3.0.3, ^9.0.3 |
| Rate Limiting | express-rate-limit | ^8.5.2 |
| Dev reload | nodemon | ^3.0.0 |
| Telegram Bot | telegraf | ^4.x |
| Linter | ESLint | ^10.4.0 |

### Frontend (`app/`)

| Layer | Technology | Version (specified) |
|-------|-----------|---------------------|
| Runtime | Node.js | 22 (Docker build image) |
| Framework | React | ^19.2.4 |
| Language | TypeScript | ~5.9.3 |
| Bundler | Vite | ^7.3.1 |
| Styling | Tailwind CSS | ^4.2.1 |
| UI Components | shadcn/ui | v4 (radix-nova style) |
| Icons | Lucide React | ^1.7.0 |
| Data Fetching | TanStack Query (React Query) | ^5.100.5 |
| Authentication | Custom JWT | via jsonwebtoken |
| Forms | React Hook Form | ^7.72.1 |
| Validation | Yup | ^1.7.1 |
| Charts | Recharts | ^2.15.0 |
| PDF Generation | jspdf, jspdf-autotable | ^2.5.2, ^3.8.4 |
| Linter | ESLint | ^9.39.4 |
| Formatter | Prettier | ^3.8.1 |

### Container Services (Docker Compose — full stack)

- **backend** — the Node.js API (exposes `3000` internally)
- **mongo** — MongoDB 6 instance (exposes `27017` internally, volume `mongo-data`)
- **nginx** — reverse proxy + static file server for the React frontend (exposes `80`)

---

## Project Structure

```
.
├── api/                          # Backend REST API
│   ├── src/
│   │   ├── app.js                # Entry point: Express setup, DB connection, route mounting
│   │   ├── models/               # Mongoose schemas
│   │   │   ├── Category.js
│   │   │   ├── Goodin.js
│   │   │   ├── InvoiceCounter.js
│   │   │   ├── Products.js
│   │   │   ├── Sale.js
│   │   │   ├── Stock.js
│   │   │   ├── Stockout.js
│   │   │   ├── Stores.js
│   │   │   ├── SubCategory.js
│   │   │   ├── Transfer.js
│   │   │   └── User.js
│   │   ├── routes/               # Express route handlers (business logic lives here)
│   │   │   ├── auth.js
│   │   │   ├── categories.js
│   │   │   ├── dashboard.js
│   │   │   ├── goodIn.js
│   │   │   ├── product.js
│   │   │   ├── reports.js
│   │   │   ├── sales.js
│   │   │   ├── stock.js
│   │   │   ├── stockout.js
│   │   │   ├── stores.js
│   │   │   ├── subCategories.js
│   │   │   ├── transfers.js
│   │   │   └── users.js
│   │   └── middleware/
│   │       └── auth.js           # JWT verification middleware
│   │   └── scripts/
│   │       └── migrate-product-categories.js
│   ├── .env                      # Environment variables (PORT, MONGO_URI, JWT_SECRET)
│   ├── Dockerfile
│   ├── .dockerignore
│   ├── ecosystem.config.cjs      # PM2 production process config
│   ├── eslint.config.mjs
│   ├── package.json
│   ├── package-lock.json
│   └── seed-admin.js             # Bootstraps a default admin user
│
├── app/                          # Frontend React application
│   ├── src/
│   │   ├── App.tsx               # Root component with routing and auth guards
│   │   ├── main.tsx              # Application entry point (React root, providers)
│   │   ├── index.css             # Tailwind CSS imports + theme variables
│   │   ├── components/           # Shared / reusable components
│   │   │   ├── ui/               # shadcn/ui components (button, card, dialog, etc.)
│   │   │   ├── ProductImageCell.tsx
│   │   │   ├── Table.tsx
│   │   │   └── theme-provider.tsx
│   │   ├── features/             # Feature-based modules
│   │   │   ├── accounts/         # User account management
│   │   │   ├── categories/       # Category management
│   │   │   ├── dashboard/        # Dashboard / daily sales
│   │   │   ├── good-ins/         # Stock In (review stockouts)
│   │   │   ├── my-store/         # Sales user store view
│   │   │   ├── products/         # Product catalog
│   │   │   ├── reports/          # Sales/stock reports
│   │   │   ├── sales/            # Sales records
│   │   │   ├── stock/            # Central stock (warehouse)
│   │   │   ├── stockouts/        # Stock transfers to stores
│   │   │   ├── stores/           # Store management
│   │   │   └── sub-categories/   # Sub-category management
│   │   ├── hooks/                # Global custom hooks
│   │   │   ├── use-auth-session.ts
│   │   │   ├── use-mobile.ts
│   │   │   └── useSidebar.ts
│   │   ├── layout/               # Layout components
│   │   │   ├── app-sidebar-layout.tsx
│   │   │   └── auth-layout.tsx
│   │   ├── lib/                  # Utilities, API clients, schemas
│   │   │   ├── api-client.ts     # Generic fetcher wrapper (native fetch)
│   │   │   ├── auth.ts           # Auth API + localStorage session helpers
│   │   │   ├── auth-schemas.ts   # Yup schemas for login/signup
│   │   │   ├── axios.ts          # Legacy-named fetch wrapper (uses native fetch, not axios)
│   │   │   ├── query-client.ts   # TanStack Query client instance
│   │   │   └── utils.ts          # cn() utility
│   │   └── pages/                # Top-level page components
│   │       ├── Home.tsx
│   │       ├── login.tsx
│   │       ├── signup.tsx
│   │       └── NotFound.tsx
│   ├── .env                      # Frontend dev env (VITE_API_URL)
│   ├── .env.production           # Frontend production env (VITE_API_URL=/api)
│   ├── .env.example
│   ├── .dockerignore
│   ├── index.html
│   ├── vite.config.ts
│   ├── tsconfig.json
│   ├── tsconfig.app.json
│   ├── tsconfig.node.json
│   ├── components.json           # shadcn/ui configuration
│   ├── eslint.config.js
│   ├── .prettierrc
│   ├── package.json
│   └── package-lock.json
│
├── nginx/
│   ├── Dockerfile
│   └── default.conf              # Nginx reverse-proxy + SPA config
│
├── .env.example                  # Example environment variables for Docker Compose
├── .gitignore
├── DEPLOY.md                     # DigitalOcean VPS deployment guide
├── README.md
└── AGENTS.md                     # This file
```

**Note:** The backend does not use a `controllers/` directory. All request handling logic is implemented directly inside route files.

---

## Build, Run, and Test Commands

### Backend (`api/`)

```bash
cd api

# Install dependencies
npm install

# Start in production mode
npm start                 # node src/app.js

# Start in development mode with auto-reload
npm run dev               # nodemon src/app.js

# Lint manually (no script in package.json)
npx eslint src/

# Seed default admin user
node seed-admin.js
```

**Docker Compose (full stack):**

```bash
# From the project root
cp .env.example .env   # Edit .env and set JWT_SECRET
docker-compose up --build
```

This builds and starts the backend, MongoDB, and nginx (with the built frontend). The application is available at `http://localhost`.

### Frontend (`app/`)

```bash
cd app

# Install dependencies
npm install

# Start development server
npm start                 # vite

# Production build
npm run build             # tsc -b && vite build

# Preview production build
npm run preview           # vite preview

# Lint
npm run lint              # eslint .

# Format
npm run format            # prettier --write "**/*.{ts,tsx}"

# Type check only
npm run typecheck         # tsc --noEmit
```

**Note:** The backend has tests for e-invoicing, company separation, HR, payroll and finance only (`npm test` in `api/`, with `TEST_MONGO_URI`). The frontend has none.

---

## Environment Variables

### Backend (`api/.env`)

| Variable | Default | Purpose |
|----------|---------|---------|
| `PORT` | `3000` | HTTP port the Express server listens on |
| `MONGO_URI` | `mongodb://localhost:27017/inventory_db` | MongoDB connection string |
| `JWT_SECRET` | *(none)* | Secret key for signing JWT tokens |
| `JWT_EXPIRES_IN` | `1d` | JWT token expiration time |
| `CORS_ORIGIN` | *(empty)* | Optional comma-separated allowed origins |
| `TELEGRAM_BOT_TOKEN` | *(none)* | Telegram bot token for sale notifications |
| `TELEGRAM_CHAT_ID` | *(none)* | Target chat or group ID(s) for sale notifications. Use comma-separated values for multiple IDs (e.g. `123456789,-987654321`) |

In Docker Compose, `MONGO_URI` is overridden to `mongodb://mongo:27017/inventory_db` and `JWT_SECRET` is read from the root `.env` file.

### Frontend (`app/.env`)

| Variable | Example | Purpose |
|----------|---------|---------|
| `VITE_API_URL` | `http://localhost:3000` | Base URL for backend API calls |

See `app/.env.example` for the template.

### Docker Compose (root `.env`)

| Variable | Example | Purpose |
|----------|---------|---------|
| `JWT_SECRET` | *(none)* | Shared secret for backend token signing |
| `JWT_EXPIRES_IN` | `1d` | Token lifetime |
| `CORS_ORIGIN` | *(empty)* | CORS restriction (optional) |

---

## Backend API Routes

All routes are mounted in `api/src/app.js`. Every route except `/api/auth` and `/health` is protected by `authMiddleware`.

| Prefix | Route File | Supported Methods |
|--------|-----------|-------------------|
| `/api/platform` | `routes/platform.js` | `POST /login`, `GET /companies`, `POST /companies`, `PATCH /companies/:id` (platform owner only) |
| `/api/auth` | `routes/auth.js` | `POST /company`, `POST /register`, `POST /login`, `POST /change-password`, `GET /me` |
| `/api/users` | `routes/users.js` | `GET`, `PATCH /:id`, `POST /:id/link`, `DELETE /:id` |
| `/api/products` | `routes/product.js` | `POST`, `GET`, `GET /:id`, `PATCH /:id`, `DELETE /:id` |
| `/api/sales` | `routes/sales.js` | `POST`, `GET`, `GET /:id`, `PATCH /:id`, `DELETE /:id` |
| `/api/goodIns` | `routes/goodIn.js` | `POST`, `GET`, `GET /:id`, `PATCH /:id`, `DELETE /:id` |
| `/api/stores` | `routes/stores.js` | `POST`, `GET`, `GET /:id`, `PUT /:id`, `DELETE /:id` |
| `/api/transfers` | `routes/transfers.js` | `POST`, `GET` |
| `/api/categories` | `routes/categories.js` | `GET`, `POST`, `GET /:id`, `PUT /:id`, `DELETE /:id` |
| `/api/sub-categories` | `routes/subCategories.js` | `GET`, `POST`, `GET /:id`, `PUT /:id`, `DELETE /:id`, `GET /category/:categoryId` |
| `/api/dashboard` | `routes/dashboard.js` | `GET /daily-sales`, `GET /store/:storeId` |
| `/api/stock` | `routes/stock.js` | `POST`, `GET`, `GET /:id`, `PATCH /:id`, `DELETE /:id`, `GET /available` |
| `/api/stockouts` | `routes/stockout.js` | `POST`, `GET`, `GET /:id`, `PATCH /:id`, `DELETE /:id`, `PATCH /:id/accept`, `PATCH /:id/reject` |
| `/api/reports` | `routes/reports.js` | `GET` |
| `/health` | *(inline)* | `GET` — returns DB connectivity status |

### Global Error Handling

- `401` — returned by `authMiddleware` for missing or invalid JWT tokens.
- `404` — returned for unknown routes via a catch-all middleware.
- `500` — returned by a centralized error handler that logs `err.stack` to the console.

---

## Data Models (Backend)

### User

- `name` (String, required)
- `email` (String, required, unique)
- `phone` (String, unique, sparse)
- `password` (String, required) — hashed with bcrypt (salt rounds 10)
- `role` (String, enum: `['admin', 'sales', 'stock', 'hr', 'finance']`, default: `'stock'`)
- `is_active` (Boolean)
- `store` (ObjectId ref Store)
- `employee` (ObjectId ref Employee, unique, sparse)
- Timestamps enabled

### Products

- `name` (String, required)
- `description` (String)
- `category` (ObjectId ref Category)
- `subCategory` (ObjectId ref SubCategory)
- `price` — subdocument `{ amount: Number, currency: String (default 'USD') }`
- `previous_prices` (Number)
- `tags` (Array of String)
- `image` (String)

### Sale

- `items` — array of `{ item_id: ObjectId ref Products, quantity: Number, price: Number }`
- `totalAmount` (Number, required)
- `customerName` (String)
- `store` (ObjectId ref Store, required)
- `processedBy` (ObjectId ref User, required)
- `date_time` (Date, required, default `Date.now`)
- `invoiceNumber` (String, required, unique)
- Timestamps enabled

### GoodIn (Stock In)

- `created_by` (ObjectId ref User, required)
- `date` (Date, default `Date.now`, required)
- `store` (ObjectId ref Store, required)
- `user` (ObjectId ref User, required)
- `items` — array of `{ item_id: ObjectId ref Products, quantity: Number, price: Number }`
- `is_accepted` (Boolean, default `false`)
- `accepted_at` (Date, default `null`)
- Timestamps enabled

### Store

- `name` (String, required)
- `code` (String, required, unique, uppercase, trimmed)
- `address` (String, required)
- `manager_id` (ObjectId ref User)
- `items` — array of `{ item_id: ObjectId ref Products, quantity: Number, price: Number }`

### Category

- `name` (String, required)
- Timestamps enabled

### SubCategory

- `name` (String, required)
- `category` (ObjectId ref Category, required)
- Timestamps enabled

### Stock

- `created_by` (ObjectId ref User, required)
- `date` (Date, default `Date.now`, required)
- `items` — array of `{ item_id: ObjectId ref Products, quantity: Number, remaining: Number, price: Number }`
- `totalAmount` (Number, required)
- `description` (String)
- `note` (String)
- Timestamps enabled

### Stockout

- `created_by` (ObjectId ref User, required)
- `date` (Date, default `Date.now`, required)
- `store` (ObjectId ref Store, required)
- `items` — array of `{ item_id: ObjectId ref Products, quantity: Number, price: Number }`
- `status` (String, enum: `['pending', 'accepted', 'rejected']`, default: `'pending'`)
- `accepted_by` (ObjectId ref User)
- `accepted_at` (Date)
- `note` (String)
- Timestamps enabled

### InvoiceCounter

- `store` (ObjectId ref Store, required, unique)
- `sequence` (Number, default `0`)

---

## Frontend Architecture

### Routing

React Router v7 (`BrowserRouter`) is used. Route definitions live in `app/src/App.tsx`.

| Route | Layout | Roles | Component |
|-------|--------|-------|-----------|
| `/` | AppSidebarLayout | `admin`, `hr`, `finance` | `ErpHome` (module home) |
| `/dashboard` | AppSidebarLayout | `admin` | `Home` (Dashboard) |
| `/accounts` | AppSidebarLayout | `admin` | `AccountsPage` |
| `/category` | AppSidebarLayout | `admin`, `stock` | `CategoryPage` |
| `/products` | AppSidebarLayout | `admin`, `stock` | `ProductPage` |
| `/stock` | AppSidebarLayout | `admin`, `stock` | `StockPage` |
| `/stockouts` | AppSidebarLayout | `admin`, `stock` | `StockoutPage` |
| `/stores` | AppSidebarLayout | `admin` | `StorePage` |
| `/stores/:id` | AppSidebarLayout | `admin` | `StoreDetailPage` |
| `/sales` | AppSidebarLayout | `admin`, `sales` | `SalesPage` |
| `/good-ins` | AppSidebarLayout | `admin`, `sales` | `GoodInPage` |
| `/my-store` | AppSidebarLayout | `sales` | `MyStorePage` |
| `/reports` | AppSidebarLayout | `admin` | `ReportsPage` |
| `/login` | AuthLayout | Public | `LoginPage` |
| `*` | AppSidebarLayout | Any authed | `NotFound` / role redirect |

Auth guards:
- `RequireAuth` — redirects unauthenticated users to `/login`.
- `RedirectIfAuthed` — redirects authenticated users to their role's default route.
- `RequireRole` — redirects users without the required role to their default route.

Default role routes:
- `admin` → `/`
- `sales` → `/my-store`
- `stock` → `/stock`

### State Management & Data Fetching

- **TanStack Query** (`@tanstack/react-query`) handles server-state caching, mutations, and invalidation.
- Each feature module exposes an `api.ts` (raw fetch wrappers) and `hooks.ts` (query/mutation hooks).
- The global `QueryClient` is instantiated in `lib/query-client.ts` and provided in `main.tsx`.

### Authentication

- **Custom JWT auth** (`lib/auth.ts`) provides `login`, `register`, `changePassword`, `fetchCurrentUser`, and session management via `localStorage`.
- The `fetcher` in `lib/api-client.ts` injects the `Bearer` token on every request and clears the session on `401` responses.
- `useAuthSession()` is a TanStack Query hook that validates the token via `GET /api/auth/me`.
- The backend implements JWT auth in `routes/auth.js` with bcrypt-hashed passwords and express-rate-limit on the login endpoint.

### Feature-Based Folder Structure

Features are colocated under `src/features/<feature-name>/`:

```
features/<name>/
  api.ts           # API calls using fetcher from lib/api-client.ts
  hooks.ts         # TanStack Query hooks
  types.ts         # TypeScript interfaces / types
  components/      # Feature-specific UI components
  pages/           # Feature-specific page components (if any)
```

### Shared Code

- `src/components/ui/` — shadcn/ui primitive components (alert-dialog, button, card, dialog, dropdown-menu, input, label, select, separator, sheet, sidebar, skeleton, table, tabs, tooltip).
- `src/components/theme-provider.tsx` — Light/dark theme provider with system detection.
- `src/lib/utils.ts` — `cn()` utility merging `clsx` + `tailwind-merge`.
- `src/lib/api-client.ts` — Generic `fetcher<T>` wrapper for JSON API calls using native `fetch`.
- `src/lib/axios.ts` — Another native `fetch` wrapper (legacy filename; does not use the axios library).
- `src/lib/auth-schemas.ts` — Yup schemas for login and signup forms.
- `src/hooks/` — Global custom hooks (`useAuthSession`, `use-mobile`, `useSidebar`).
- `src/layout/` — Reusable layout shells (`AppSidebarLayout`, `AuthLayout`).

---

## Code Style Guidelines

### Backend (`api/`)

- **Module system:** ES Modules (`"type": "module"` in `package.json`). All source files use `import` / `export default`.
- **Quotes:** Mixed; most files use single quotes in imports and strings.
- **Semicolons:** Used consistently.
- **Indentation:** 2 spaces.
- **Error handling:** Async route handlers wrap logic in `try / catch` and return JSON error responses.
- **No TypeScript.**

### Frontend (`app/`)

- **Module system:** ES Modules.
- **Quotes:** Double quotes for strings and imports.
- **Semicolons:** **None** (enforced by Prettier).
- **Indentation:** 2 spaces.
- **Trailing commas:** `es5` style (enforced by Prettier).
- **Print width:** 80 characters.
- **Tailwind class ordering:** `prettier-plugin-tailwindcss` handles sorting.
- **TypeScript strictness:** Strict mode enabled. `noUnusedLocals` and `noUnusedParameters` are active — unused variables will fail the build.
- **Import alias:** `@/` maps to `./src/` (configured in `vite.config.ts` and `tsconfig.json`).

### shadcn/ui Conventions

- Style: `radix-nova`
- Base color: `neutral`
- CSS variables: enabled
- Icon library: `lucide`
- Components are added with `npx shadcn@latest add <component>`.
- Imported as: `import { Button } from "@/components/ui/button"`.

---

## Known Issues & Gaps

1. **Missing Input Validation** — No middleware (e.g., Joi, Zod, express-validator) validates request bodies on the backend before they reach Mongoose. Validation relies solely on schema-level rules and ad-hoc checks in route handlers.
2. **ESLint Configuration Uses Browser Globals for Backend** — `api/eslint.config.mjs` sets `globals: globals.browser` for a Node.js backend. It should use `globals.node` instead.
3. **Few Tests** — Only e-invoicing, company separation, HR, payroll and finance are covered (`api/test/`).
4. **No CI/CD** — No GitHub Actions, pre-commit hooks, or deployment pipelines are configured.
5. **No automated backups** — MongoDB backups are not configured (see `DEPLOY.md` for a manual cron-based backup strategy).
6. **Password length mismatch** — The frontend signup form (`auth-schemas.ts`) requires passwords of at least 8 characters, but the backend register endpoint (`routes/auth.js`) only enforces a minimum of 6 characters.
7. **Legacy filename** — `app/src/lib/axios.ts` is named after the axios library but implements a native `fetch` wrapper.

---

## Security Considerations

- **Passwords are hashed with bcrypt** (salt rounds 10) via `routes/auth.js`.
- **JWT authentication** is implemented via `middleware/auth.js` and `routes/auth.js`.
- **Rate limiting** is applied to the login endpoint (`/api/auth/login`) via `express-rate-limit`: 20 attempts per 15-minute window.
- **`.env` files** contain connection strings and secrets. Both `api/.env` and `app/.env` are ignored in `.gitignore`. The root `.env` file (used by Docker Compose) should also be kept secret.
- **CORS is configurable** on the backend (`app.use(cors(corsOptions))`) via the `CORS_ORIGIN` environment variable. In production, both frontend and backend are served from the same domain via Nginx, so CORS is typically not needed.
- The `/api/auth/register` endpoint is protected by `authMiddleware` and restricts account creation to admins only.
- The `seed-admin.js` script creates a default admin with a hardcoded password (`admin12345`). This password should be changed immediately after first login.

---

## ERP Modules

The website is an ERP with six modules plus Administration (staff accounts, admin only), defined in `app/src/hooks/useSidebar.ts` (`ERP_MODULES`: title, color, pages and the roles that open each page). `/` is the module home (`pages/ErpHome.tsx`) for `admin`, `hr` and `finance`; the inventory dashboard moved to `/dashboard`. `sales` and `stock` accounts only have Inventory & Sales and skip the home.

| Module | Frontend | API | Roles |
|--------|----------|-----|-------|
| Inventory & Sales | the original features | the original routes | admin, sales, stock |
| HR | `features/hr/` | `/api/hr` | admin, hr (finance reads) |
| Attendance | `features/attendance/` | none yet: waiting for a fingerprint device | admin, hr |
| Payroll | `features/payroll/` | `/api/payroll` | admin, hr, finance; only admin and finance approve, pay and change tax settings |
| Finance | `features/finance/` | `/api/finance` | admin, finance |
| Reports | `features/business-reports/` | uses the others | admin, finance |
| Administration | `features/accounts/` | `/api/users` | admin |

- Pay is worked out in `api/src/services/payroll.js` (pure functions, `test/payroll.test.js`). Ethiopian tax and pension are the defaults; each company can edit them. A run goes draft → approved → paid, and its lines are copies, so later changes to an employee don't alter it.
- An account is always for an employee (`POST /api/auth/register` with `employee`). Its name, email, phone, role and store come from the employee and follow later changes there (`services/accounts.js`). Once an account exists only an admin may change the role. Marking the employee as left switches the account off; `authMiddleware` refuses inactive and deleted accounts and reads the current role on every request. Only a company's first admin, and accounts from before HR, have no employee; the latter are linked with `POST /api/users/:id/link`.
- Contract documents are kept in the company's database (`EmployeeDocument`), read by admin and HR only. Never put private files in `uploads/`: nginx serves that folder to anyone.
- A new expense needs its receipt (PDF, JPG or PNG), sent in the same request; the file is in `ExpenseReceipt`. Demo mode takes no files, so it asks for none.
- Amounts are in birr. Calendar dates are `YYYY-MM-DD` strings and months `YYYY-MM`, never `Date`, so time zones can't move them.
- Finance counts a payroll on the day it is paid and converts sales with the rate saved on each sale. Cost of goods is not known to the system.
- The Income and Expenses reports are one page, `MoneyReportPage`. Income includes sales and expenses include paid payrolls, so their totals agree with the Financial report.
- The airport's Concession and MAG document (`/finance/concession`) is worked out in `features/finance/concession.ts`; the inputs and that month's terms are saved in `ConcessionReport`. The Word file is the airport's own layout with `{{names}}` in it (`features/finance/assets/`), so its wording, "INCENTICE" included, is kept on purpose.
- The look is two Hallmark themes in `index.css`: Ribbon at night (`.dark`, the default) and Coral in light mode, which has firmer titles and 8px buttons (`--title-weight`, `--radius-control`). Use the tokens and the surfaces `panel`, `part` (raised control), `part-lit` (primary button), `bed` (inputs) and `panel-raised` (dialogs, menus), never literal colors. Headings and leading figures are `font-heading` (Instrument Sans); the rest, table figures included, is Figtree with `tabular-nums`.
- The theme is changed with `ThemeSwitch` (`app/src/components/ThemeSwitch.tsx`), in the top bar and on the sign-in pages, on the website only.
- Every table is `DataTable` (`app/src/components/Table.tsx`). A column with `value` can be sorted, and its text is searched when the table has `search`; dates go in as numbers (`time()` from `lib/utils.ts`). Pass `error` and `onRetry`, and `filterKey` when filters sit outside the table. Controls that belong on the line of the search field go in `toolbar`; several filters go in a `Popover` behind one Filters button, as on the Sales page, so the rows keep the height. Lists remember their state with `useViewState`, in the browser's history entry rather than the address, because searches hold names and phone numbers.
- What can be done with a row goes in `actions` of `DataTable` (with `rowName`), not in a column: it becomes the icon buttons, the right-click menu, and the action sheet on phones. Something that is on or off is a `SwitchField`, long forms fold with `FormSection`, and icon buttons show their `aria-label` as a tooltip.
- The top bar has breadcrumbs (`layout/breadcrumbs.tsx`; a detail page gives its name with `useNamePage`) and the site search (`layout/site-search.tsx`, Ctrl K), which only finds what the role can open.
- The Inventory & Sales pages add `app/src/components/inventory.tsx` on top of `erp.tsx`: `DeleteDialog`, `Details` and `ProductLines` for detail pop-ups, `FormButtons`, `RemoveLine`. A product's picture is a `ProductThumb`. Moments are shown with `formatMoment`, calendar dates with `formatDay`.
- A product's `code` is the company's own: optional, unique within the company whatever its case, and sent to PEDS as `ItemCode`. Without one the field is missing, never empty, because of its unique sparse index. Search products with `matchesProduct`, and show the code with `ProductCode`.
- Every page is laid out on 12 columns (`index.css`): its root is `page-grid`, and rows or panels inside are `page-row`, which use the same columns. What is in them takes all 12 unless it has a `col-span`. Set only `gap-y` on them, and change spans with container sizes (`@2xl:`, `@5xl:`), because the sidebar changes how wide a page is. Dialogs and table columns are not on the grid.
- Every step of signing in (staff, demo, owner) is an `AuthStep` inside `AuthLayout` (`layout/auth-layout.tsx`): a large title over the `horizon`, and one panel beside it. A password field is a `PasswordInput`.
- On a phone (under 768px, and in the Android app) every table with `mobileRow` is a `MobileList`: `title`, `detail`, `value` and `note` per row, `mobileGroup` for headings such as days. `actions`, `menuActions` and `rowName` are shared with the table. Give every new table a `mobileRow`.
- Phone navigation is `layout/bottom-nav.tsx`, fed by `usePhoneNav()`: Home, the main pages of the open module, and More (the rest, the other modules, theme, language, password). An admin's Home on a phone is `PhoneHome`: one screen, no graph, no box around the revenue.
- Dialogs are sheets from the bottom on phones; their buttons go in `FormActions`, which stays in view.
- Every text on screen goes through `t()` from `lib/i18n`, with the Amharic in `lib/i18n/am.ts` (the English text is the key). Amharic uses the Ethiopian calendar, also in `<Input type="date">`; payroll months stay Gregorian. Saved values (categories, statuses) stay English and are translated when shown. Excel files, receipts, payslips and the airport document stay English. Don't use a translated text as a React key.
- A phone's web view can't print or open tabs: files go to the share sheet with `saveFile` (`lib/native.ts`).
- New pages use the building blocks in `app/src/components/erp.tsx`; new routes use `api/src/routes/helpers.js` and `requireRole`.

---

## Companies

Several companies share one installation, each with **its own MongoDB database**. Staff enter a company code before signing in; the JWT names the company and `authMiddleware` sets it for the request. Models that belong to a company must be created with `companyModel()` from `api/src/tenancy/model.js`, never `mongoose.model()`; they throw outside a company context. Background jobs use `forEachCompany` or `runInCompany`, and middleware that parses streams needs `keepCompany`. `Company` and `PlatformOwner` live in the main database. The owner page is `/owner` (`app/src/features/platform/`, `api/src/routes/platform.js`). See `COMPANIES.md`.

---

## Electronic Tax Invoices and Phone App

`api/src/services/einvoice/` queues sales for tax registration through a swappable provider (`EINVOICE_PROVIDER`: `off`, `mock`, `mor`); the UI is in `app/src/features/einvoices/`. The Ministry's API (`mor`) is not implemented. The Android app in `app/android/` wraps the frontend with Capacitor (`npm run mobile:sync`). Backend tests run with `npm test` in `api/`. See `EINVOICE.md`.

---

## Demo Mode

A public demo runs from `docker-compose.demo.yml` with `DEMO_MODE=true` (backend) and `VITE_DEMO_MODE=true` (frontend build arg). Code lives in `api/src/demo/` (sample-data seed, request guard, daily reset cron) and `app/src/lib/demo.ts`. `api/seed-demo.js` wipes and re-seeds the database and refuses to run without `DEMO_MODE=true`. See `DEMO.md`.

---

## Deployment Notes

- The backend `Dockerfile` uses the official `node:18-alpine` image, installs dependencies, copies the full source, exposes port `3000`, and runs `node src/app.js`.
- The backend server binds to `0.0.0.0` explicitly (see `src/app.js`), which is required for Docker container accessibility.
- MongoDB data is persisted via a named Docker volume (`mongo-data`).
- The frontend is built inside the `nginx/Dockerfile` multi-stage build (using `node:22-alpine`) and served by nginx alongside API proxy routes.
- For production VPS deployment, see `DEPLOY.md` which covers Ubuntu + Nginx + PM2 + MongoDB Atlas + Let's Encrypt.
- `api/ecosystem.config.cjs` is the PM2 process configuration for production.
- `app/.env.production` sets `VITE_API_URL=/api` for same-domain deployment behind Nginx.
- `docker-compose.erp.yml` runs branch `erp` as a second, fully separate copy on the live server (port 8090, folder `~/inventory-erp`). See `ERP-PREVIEW.md`.
