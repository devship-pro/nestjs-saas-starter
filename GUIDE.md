# NestJS SaaS Starter Kit - Complete Guide

A production-ready NestJS SaaS starter template with authentication, multi-tenancy, billing, and email support.

---

## 📑 Table of Contents

1. [Quick Start](#-quick-start)
2. [Project Structure](#-project-structure)
3. [Authentication](#-authentication)
4. [Users Management](#-users-management)
5. [Multi-tenancy](#-multi-tenancy)
6. [Billing & Subscriptions](#-billing--subscriptions)
7. [Email System](#-email-system)
8. [Role-Based Access Control](#-role-based-access-control)
9. [API Reference](#-api-reference)
10. [Configuration](#-configuration)
11. [Deployment](#-deployment)
12. [Troubleshooting](#-troubleshooting)

---

## 🚀 Quick Start

### Prerequisites

- Node.js 18+
- PostgreSQL 14+ (or Docker)
- pnpm (recommended) or npm
- Stripe account (for billing)

### Installation

```bash
# 1. Clone the repository
git clone https://github.com/YOUR_USERNAME/nestjs-saas-starter.git
cd nestjs-saas-starter

# 2. Install dependencies
pnpm install

# 3. Copy environment file
cp .env.example .env

# 4. Configure your .env file (see Configuration section)

# 5. Start database (using Docker)
docker-compose -f docker-compose.dev.yml up -d

# 6. Start the application
pnpm run start:dev

# 7. Access the API
# API: http://localhost:3000/api/v1
# Swagger Docs: http://localhost:3000/docs
```

---

## 📁 Project Structure

```
src/
├── common/                    # Shared utilities
│   ├── decorators/           # Custom decorators (@Roles)
│   └── guards/               # Auth & role guards
│
├── config/                    # Configuration files
│   ├── app.config.ts         # App settings
│   ├── auth.config.ts        # JWT settings
│   ├── database.config.ts    # Database settings
│   ├── mail.config.ts        # Email settings
│   └── payment.config.ts     # Stripe/LemonSqueezy settings
│
├── modules/
│   ├── auth/                 # Authentication module
│   │   ├── controllers/      # Auth endpoints
│   │   ├── decorators/       # @CurrentUser decorator
│   │   ├── dto/              # Login, Register DTOs
│   │   ├── guards/           # JWT guard
│   │   ├── services/         # Auth logic
│   │   └── strategies/       # Passport JWT strategy
│   │
│   ├── users/                # User management module
│   │   ├── controllers/      # User CRUD endpoints
│   │   ├── dto/              # User DTOs
│   │   ├── entities/         # User entity
│   │   └── services/         # User logic
│   │
│   ├── tenants/              # Multi-tenancy module
│   │   ├── controllers/      # Tenant endpoints
│   │   ├── dto/              # Tenant DTOs
│   │   ├── entities/         # Tenant entity
│   │   └── services/         # Tenant logic
│   │
│   ├── billing/              # Billing module
│   │   ├── constants/        # Plan limits, price mappings
│   │   ├── controllers/      # Billing endpoints
│   │   ├── dto/              # Billing DTOs
│   │   ├── entities/         # Subscription entity
│   │   ├── interfaces/       # Payment provider interface
│   │   ├── providers/        # Stripe & LemonSqueezy providers
│   │   └── services/         # Billing logic
│   │
│   └── mail/                 # Email module
│       ├── controllers/      # Test email endpoints
│       ├── services/         # Mail sending logic
│       └── templates/        # Handlebars email templates
│
└── main.ts                   # Application entry point
```

---

## 🔐 Authentication

### How It Works

The app uses **JWT (JSON Web Tokens)** with a dual-token system:

- **Access Token**: Short-lived (15 min), used for API requests
- **Refresh Token**: Long-lived (7 days), used to get new access tokens

```
┌─────────────────────────────────────────────────────────┐
│                 AUTHENTICATION FLOW                     │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  1. User logs in with email/password                    │
│     POST /auth/login                                    │
│                                                         │
│  2. Server returns:                                     │
│     • accessToken (expires in 15 min)                   │
│     • refreshToken (expires in 7 days)                  │
│                                                         │
│  3. Client stores tokens and uses accessToken           │
│     Authorization: Bearer <accessToken>                 │
│                                                         │
│  4. When accessToken expires:                           │
│     POST /auth/refresh { refreshToken }                 │
│     → Get new accessToken                               │
│                                                         │
│  5. When refreshToken expires:                          │
│     → User must login again                             │
│                                                         │
└─────────────────────────────────────────────────────────┘
```

### Register a New User

```bash
POST /api/v1/auth/register
Content-Type: application/json

{
  "firstName": "John",
  "lastName": "Doe",
  "email": "john@example.com",
  "password": "securePassword123"
}
```

**Response:**
```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiIs...",
  "refreshToken": "eyJhbGciOiJIUzI1NiIs...",
  "user": {
    "id": "uuid-here",
    "firstName": "John",
    "lastName": "Doe",
    "email": "john@example.com",
    "role": "member",
    "status": "pending"
  }
}
```

### Login

```bash
POST /api/v1/auth/login
Content-Type: application/json

{
  "email": "john@example.com",
  "password": "securePassword123"
}
```

### Refresh Token

```bash
POST /api/v1/auth/refresh
Content-Type: application/json

{
  "refreshToken": "eyJhbGciOiJIUzI1NiIs..."
}
```

### Get Current User

```bash
GET /api/v1/auth/me
Authorization: Bearer <accessToken>
```

### Logout

```bash
POST /api/v1/auth/logout
Authorization: Bearer <accessToken>
```

---

## 👥 Users Management

### User Roles

| Role | Description | Permissions |
|------|-------------|-------------|
| `super_admin` | System administrator | Full access to everything |
| `owner` | Tenant owner | Manage own tenant & all users |
| `admin` | Tenant administrator | Manage users in tenant |
| `member` | Regular user | Basic access |

### User Status

| Status | Description |
|--------|-------------|
| `active` | User can access the system |
| `inactive` | User is disabled |
| `pending` | Awaiting email verification |
| `suspended` | Account suspended |

### User Endpoints

```bash
# Create user (Admin only)
POST /api/v1/users
Authorization: Bearer <accessToken>
{
  "firstName": "Jane",
  "lastName": "Smith",
  "email": "jane@example.com",
  "password": "password123",
  "role": "member"
}

# Get all users (Admin only)
GET /api/v1/users?page=1&limit=10
Authorization: Bearer <accessToken>

# Get user by ID
GET /api/v1/users/:id
Authorization: Bearer <accessToken>

# Update user (Admin only)
PATCH /api/v1/users/:id
Authorization: Bearer <accessToken>
{
  "firstName": "Jane Updated",
  "role": "admin"
}

# Delete user (Owner only)
DELETE /api/v1/users/:id
Authorization: Bearer <accessToken>
```

---

## 🏢 Multi-tenancy

### What is Multi-tenancy?

Multi-tenancy allows multiple organizations (tenants) to use the same application while keeping their data isolated.

```
┌─────────────────────────────────────────────────────────┐
│                 YOUR APPLICATION                        │
├─────────────────────────────────────────────────────────┤
│                                                         │
│   ┌─────────────┐  ┌─────────────┐  ┌─────────────┐    │
│   │  TENANT A   │  │  TENANT B   │  │  TENANT C   │    │
│   │  Acme Corp  │  │  Tech Inc   │  │  StartupXYZ │    │
│   ├─────────────┤  ├─────────────┤  ├─────────────┤    │
│   │ 5 users     │  │ 12 users    │  │ 3 users     │    │
│   │ Pro Plan    │  │ Enterprise  │  │ Free Plan   │    │
│   └─────────────┘  └─────────────┘  └─────────────┘    │
│                                                         │
│   Each tenant is ISOLATED - can't see other tenants!   │
└─────────────────────────────────────────────────────────┘
```

### Tenant Endpoints

```bash
# Create tenant (creates organization)
POST /api/v1/tenants
Authorization: Bearer <accessToken>
{
  "name": "Acme Corporation"
}

# Get all tenants (Admin only)
GET /api/v1/tenants?page=1&limit=10
Authorization: Bearer <accessToken>

# Get my tenants
GET /api/v1/tenants/my-tenants
Authorization: Bearer <accessToken>

# Get tenant by ID
GET /api/v1/tenants/:id
Authorization: Bearer <accessToken>

# Get tenant by slug
GET /api/v1/tenants/slug/:slug
Authorization: Bearer <accessToken>

# Update tenant
PATCH /api/v1/tenants/:id
Authorization: Bearer <accessToken>
{
  "name": "Acme Corp Inc."
}

# Delete tenant
DELETE /api/v1/tenants/:id
Authorization: Bearer <accessToken>
```

### Managing Tenant Users

```bash
# Add user to tenant
POST /api/v1/tenants/:id/users
Authorization: Bearer <accessToken>
{
  "userId": "user-uuid-here",
  "role": "member"
}

# Get all users in tenant
GET /api/v1/tenants/:id/users
Authorization: Bearer <accessToken>

# Remove user from tenant
DELETE /api/v1/tenants/:id/users/:userId
Authorization: Bearer <accessToken>

# Get tenant plan details & limits
GET /api/v1/tenants/:id/plan
Authorization: Bearer <accessToken>

# Response:
{
  "plan": "starter",
  "currentUsers": 5,
  "maxUsers": 10,
  "canAddUsers": true
}
```

---

## 💳 Billing & Subscriptions

### Subscription Plans

| Plan | Price | User Limit | Features |
|------|-------|------------|----------|
| **Free** | $0/mo | 3 users | Basic features |
| **Starter** | $29/mo | 10 users | + Priority support |
| **Professional** | $79/mo | 50 users | + Advanced features |
| **Enterprise** | $199/mo | Unlimited | + Custom integrations |

### Payment Providers

The app supports multiple payment providers:

- **Stripe** (recommended for US/EU)
- **LemonSqueezy** (global, handles taxes)

Set your provider in `.env`:
```env
PAYMENT_DEFAULT_PROVIDER=stripe
```

### Billing Flow

```
┌─────────────────────────────────────────────────────────┐
│                    BILLING FLOW                         │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  1. POST /billing/checkout                              │
│     → Creates Stripe Checkout Session                   │
│     → Returns checkout URL                              │
│                                                         │
│  2. User completes payment on Stripe                    │
│                                                         │
│  3. Stripe sends webhook to your server                 │
│     POST /billing/webhook/stripe                        │
│                                                         │
│  4. Your server:                                        │
│     → Updates subscription status                       │
│     → Updates tenant plan                               │
│                                                         │
│  5. Tenant now has upgraded plan!                       │
│                                                         │
└─────────────────────────────────────────────────────────┘
```

### Billing Endpoints

```bash
# Create checkout session
POST /api/v1/billing/checkout
Authorization: Bearer <accessToken>
{
  "tenantId": "tenant-uuid",
  "priceId": "price_xxxxx"  # From Stripe Dashboard
}

# Response:
{
  "url": "https://checkout.stripe.com/...",
  "sessionId": "cs_xxxxx"
}

# Get subscription status
GET /api/v1/billing/subscription/:tenantId
Authorization: Bearer <accessToken>

# Response:
{
  "id": "sub-uuid",
  "tenantId": "tenant-uuid",
  "status": "active",
  "stripePriceId": "price_xxxxx",
  "currentPeriodStart": "2026-01-01T00:00:00Z",
  "currentPeriodEnd": "2026-02-01T00:00:00Z",
  "cancelAtPeriodEnd": false
}

# Create customer portal session (manage subscription)
POST /api/v1/billing/portal
Authorization: Bearer <accessToken>
{
  "tenantId": "tenant-uuid"
}

# Get current payment provider
GET /api/v1/billing/provider
```

### Setting Up Stripe

1. Create account at https://stripe.com
2. Get API keys from Dashboard → Developers → API Keys
3. Create products and prices in Dashboard → Products
4. Set up webhook endpoint in Dashboard → Developers → Webhooks

**Local webhook testing:**
```bash
# Install Stripe CLI
stripe login

# Forward webhooks to local server
stripe listen --forward-to localhost:3000/api/v1/billing/webhook/stripe
```

### Mapping Stripe Prices to Plans

Update `src/modules/billing/constants/price-plans.ts`:

```typescript
export const PRICE_TO_PLAN: Record<string, SubscriptionPlan> = {
  'price_your_starter_id': SubscriptionPlan.STARTER,
  'price_your_pro_id': SubscriptionPlan.PROFESSIONAL,
  'price_your_enterprise_id': SubscriptionPlan.ENTERPRISE,
};
```

---

## 📧 Email System

### Email Templates

The app includes pre-built email templates:

| Template | Purpose | Triggered By |
|----------|---------|--------------|
| `welcome.hbs` | Welcome new users | User registration |
| `email-verification.hbs` | Verify email address | Registration |
| `password-reset.hbs` | Reset password link | Forgot password |
| `subscription-confirmed.hbs` | Payment confirmation | Successful payment |

Templates location: `src/modules/mail/templates/`

### Email Provider Setup

**Development (Mailtrap):**
```env
MAIL_HOST=sandbox.smtp.mailtrap.io
MAIL_PORT=587
MAIL_USER=your_mailtrap_username
MAIL_PASSWORD=your_mailtrap_password
MAIL_FROM=noreply@yourapp.com
```

**Production (SendGrid, AWS SES, etc.):**
```env
MAIL_HOST=smtp.sendgrid.net
MAIL_PORT=587
MAIL_USER=apikey
MAIL_PASSWORD=your_sendgrid_api_key
MAIL_FROM=noreply@yourdomain.com
```

### Testing Emails

```bash
# Send test welcome email
POST /api/v1/mail/test/welcome
{
  "email": "test@example.com",
  "name": "Test User"
}

# Send test password reset email
POST /api/v1/mail/test/password-reset
{
  "email": "test@example.com",
  "name": "Test User"
}
```

### Customizing Templates

Edit the `.hbs` files in `src/modules/mail/templates/`:

```handlebars
<!-- welcome.hbs -->
<h1>Welcome, {{name}}!</h1>
<p>Thanks for joining us.</p>
<a href="{{loginUrl}}">Go to Dashboard</a>
```

Variables are passed from the mail service:
```typescript
await this.mailService.sendWelcomeEmail(user.email, user.firstName);
```

---

## 🛡️ Role-Based Access Control

### Using the @Roles Decorator

```typescript
import { Roles } from '../common/decorators/roles.decorator';
import { UserRole } from '../modules/users/entities/user.entity';

@Controller('admin')
@UseGuards(JwtAuthGuard, RolesGuard)
export class AdminController {
  
  // Only super_admin and owner can access
  @Get('dashboard')
  @Roles(UserRole.SUPER_ADMIN, UserRole.OWNER)
  getDashboard() {
    return { message: 'Admin dashboard' };
  }

  // Only super_admin can access
  @Delete('users/:id')
  @Roles(UserRole.SUPER_ADMIN)
  deleteUser() {
    return { message: 'User deleted' };
  }
}
```

### Permission Matrix

| Endpoint | super_admin | owner | admin | member |
|----------|-------------|-------|-------|--------|
| GET /users | ✅ | ✅ | ✅ | ❌ |
| POST /users | ✅ | ✅ | ✅ | ❌ |
| DELETE /users | ✅ | ✅ | ❌ | ❌ |
| GET /tenants | ✅ | ✅ | ✅ | ❌ |
| POST /billing/checkout | ✅ | ✅ | ❌ | ❌ |

---

## 📚 API Reference

### Base URL
```
http://localhost:3000/api/v1
```

### Authentication Endpoints

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| POST | `/auth/register` | Register new user | No |
| POST | `/auth/login` | Login | No |
| POST | `/auth/refresh` | Refresh tokens | No |
| POST | `/auth/logout` | Logout | Yes |
| GET | `/auth/me` | Get current user | Yes |

### User Endpoints

| Method | Endpoint | Description | Roles |
|--------|----------|-------------|-------|
| POST | `/users` | Create user | admin+ |
| GET | `/users` | List users | admin+ |
| GET | `/users/:id` | Get user | all |
| PATCH | `/users/:id` | Update user | admin+ |
| DELETE | `/users/:id` | Delete user | owner+ |

### Tenant Endpoints

| Method | Endpoint | Description | Roles |
|--------|----------|-------------|-------|
| POST | `/tenants` | Create tenant | all |
| GET | `/tenants` | List tenants | admin+ |
| GET | `/tenants/my-tenants` | My tenants | all |
| GET | `/tenants/:id` | Get tenant | all |
| PATCH | `/tenants/:id` | Update tenant | owner+ |
| DELETE | `/tenants/:id` | Delete tenant | owner+ |
| POST | `/tenants/:id/users` | Add user | admin+ |
| GET | `/tenants/:id/users` | List users | admin+ |
| DELETE | `/tenants/:id/users/:userId` | Remove user | admin+ |
| GET | `/tenants/:id/plan` | Get plan details | all |

### Billing Endpoints

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| POST | `/billing/checkout` | Create checkout | Yes |
| POST | `/billing/portal` | Customer portal | Yes |
| GET | `/billing/subscription/:tenantId` | Get subscription | Yes |
| GET | `/billing/provider` | Get provider | No |
| POST | `/billing/webhook/stripe` | Stripe webhook | No |
| POST | `/billing/webhook/lemonsqueezy` | LS webhook | No |

---

## ⚙️ Configuration

### Environment Variables

```env
# Application
NODE_ENV=development
PORT=3000
API_PREFIX=api/v1
FRONTEND_URL=http://localhost:4200

# Database
DB_HOST=localhost
DB_PORT=5433
DB_USERNAME=postgres
DB_PASSWORD=your_password
DB_DATABASE=saas_starter

# JWT
JWT_SECRET=your-super-secret-jwt-key
JWT_EXPIRES_IN=15m
JWT_REFRESH_SECRET=your-super-secret-refresh-key
JWT_REFRESH_EXPIRES_IN=7d

# Stripe
PAYMENT_DEFAULT_PROVIDER=stripe
STRIPE_SECRET_KEY=sk_test_xxxxx
STRIPE_WEBHOOK_SECRET=whsec_xxxxx

# LemonSqueezy (alternative)
LEMONSQUEEZY_API_KEY=xxxxx
LEMONSQUEEZY_STORE_ID=xxxxx
LEMONSQUEEZY_WEBHOOK_SECRET=xxxxx

# Mail
MAIL_HOST=sandbox.smtp.mailtrap.io
MAIL_PORT=587
MAIL_SECURE=false
MAIL_USER=xxxxx
MAIL_PASSWORD=xxxxx
MAIL_FROM=noreply@yourapp.com
```

---

## 🚀 Deployment

### Using Docker

```bash
# Build and run everything
docker-compose up -d

# View logs
docker-compose logs -f

# Stop
docker-compose down
```

### Manual Deployment

```bash
# Build
pnpm run build

# Start production
pnpm run start:prod
```

### Environment Checklist

Before deploying to production:

- [ ] Set `NODE_ENV=production`
- [ ] Use strong JWT secrets
- [ ] Configure real SMTP provider
- [ ] Set up Stripe production keys
- [ ] Configure proper CORS origins
- [ ] Set up SSL/HTTPS
- [ ] Configure database backups

---

## 🔧 Troubleshooting

### Database Connection Error

```
Error: password authentication failed for user "postgres"
```

**Solution:** Check your `.env` database credentials match your PostgreSQL setup.

### JWT Token Expired

```
Error: Unauthorized - Token expired
```

**Solution:** Use the refresh token endpoint to get a new access token.

### Stripe Webhook Failing

```
Error: Webhook signature verification failed
```

**Solution:** 
1. Make sure `STRIPE_WEBHOOK_SECRET` is correct
2. For local testing, use Stripe CLI: `stripe listen --forward-to localhost:3000/api/v1/billing/webhook/stripe`

### User Limit Reached

```
Error: User limit reached (10). Please upgrade your plan.
```

**Solution:** Upgrade the tenant's subscription plan or remove unused users.

---

## 📞 Support

- **Documentation:** You're reading it!
- **Issues:** Open a GitHub issue
- **Email:** your-email@example.com

---

## 📄 License

MIT License - feel free to use in personal and commercial projects.

---

## ☕ Support This Project

If this starter kit helped you, consider supporting its development:

- ⭐ Star the repo on GitHub
- 🐛 Report bugs and suggest features
- 🤝 Contribute code improvements
- ☕ [Buy me a coffee](https://buymeacoffee.com/YOUR_USERNAME)

---

Made with ❤️ by [Your Name]
