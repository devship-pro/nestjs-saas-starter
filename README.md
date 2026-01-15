# 🚀 Devship Pro – NestJS SaaS Starter Kit

**Devship Pro** is a **100% free and open-source** NestJS SaaS starter kit designed to help developers **ship real SaaS products faster**.

No paywalls.  
No locked features.  
Just a solid, production-ready foundation.

---

## 💚 Free & Open Source

This project is **completely free** under the **MIT License**.

You can:
- ✅ Use it for personal projects
- ✅ Use it for commercial SaaS products
- ✅ Modify it however you want
- ✅ Deploy it to production

If it helps you, all I ask is:
- ⭐ Star the repo
- ☕ Consider supporting the work (optional)

---

## ✨ What’s Included

- 🔐 Authentication (JWT Access + Refresh tokens)
- 🏢 Multi-tenancy (organizations / workspaces)
- 🛡️ Role-Based Access Control (RBAC)
- 💳 Subscription billing (Stripe & LemonSqueezy)
- 📊 Plan limits & usage enforcement
- 📧 Email system with templates
- 🧩 Clean, modular NestJS architecture
- 📘 Swagger API documentation
- 🐳 Docker-ready setup

This is **not a demo** — it’s meant to be used in real products.

---

## 🎯 Who Is This For?

Devship Pro is built for:

- Indie hackers launching SaaS ideas
- Startup founders validating products
- Agencies building multi-tenant apps
- Backend developers tired of rebuilding auth & billing
- Teams that want a clean NestJS base they can trust

If you want to focus on **your product logic**, not boilerplate — this is for you.

---

## 🚀 Quick Start

```bash
git clone https://github.com/devship-pro/nestjs-saas-starter.git
cd nestjs-saas-starter

pnpm install
cp .env.example .env

docker-compose -f docker-compose.dev.yml up -d
pnpm run start:dev
