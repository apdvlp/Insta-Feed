# InstaFeed — Dual React Application Platform

This repository is architected into **two completely separate, distinct React projects** powered by a single **FastAPI backend**:

1. **User Social Media Client (`frontend/`)** — An Instagram-style feed experience for creators and members.
2. **Admin Operations Dashboard (`admin/`)** — An executive-grade, dark-themed operations console for platform management, moderation, user directory, metrics, and system configuration.

---

## 🏛️ Architecture Overview

```
                      ┌────────────────────────────┐
                      │    FastAPI REST Backend    │
                      │    http://127.0.0.1:8000   │
                      └─────────────┬──────────────┘
                                    │
            ┌───────────────────────┴───────────────────────┐
            ▼                                               ▼
┌───────────────────────────────┐       ┌───────────────────────────────┐
│       User React Project      │       │      Admin React Project      │
│     (Social Feed & Stories)   │       │    (Operations Dashboard)     │
│          Port: 5173           │       │          Port: 5174           │
│     http://localhost:5173     │       │     http://localhost:5174     │
└───────────────────────────────┘       └───────────────────────────────┘
```

---

## 🚀 Quick Start Guide

### 1. Start the Backend API (Port 8000)
```powershell
cd backend
python -m uvicorn app.main:app --reload --port 8000
```
*(If database is empty, seed demo users & posts with `python seed_data.py`)*

### 2. Start the User Social App (Port 5173)
```powershell
cd frontend
npm run dev
```
Accessible at: **[http://localhost:5173](http://localhost:5173)**

### 3. Start the Admin Dashboard Console (Port 5174)
```powershell
cd admin
npm run dev
```
Accessible at: **[http://localhost:5174](http://localhost:5174)**

---

## 🔑 Demo Account Credentials

| Account Role | Username | Password | Access Rights |
| :--- | :--- | :--- | :--- |
| **Superuser Administrator** | `admin` | `admin123` | Full Admin Console & User Social App |
| **Creator Account** | `aman` | `aman123` | User Social Feed, Post Creator |
| **Creator Account** | `sofia` | `sofia123` | User Social Feed, Post Creator |

---

## 🌟 Distinct Features by Project

### 1. User Social Application (`frontend/` — Port 5173)
- **Instagram-Style Feed**: Minimal, clean photo timeline with likes, heart animations, and comments drawer.
- **Stories Bar**: Creator story circles with gradient ring indicators.
- **Media Composer**: Image upload with live preview, aspect-ratio options, and caption authoring.
- **Profile Hub**: Grid & feed view switcher for creator posts.
- **Seamless Admin Gateway**: When logged in as superuser, displays a prominent `Admin Console (5174) ↗` badge that launches the dedicated dashboard in a new tab. Internal `/admin` route redirects to the dedicated console.

### 2. Admin Operations Console (`admin/` — Port 5174)
- **Executive Overview (`/`)**:
  - Top KPI Metric Cards (Pending Review, Total Posts, Registered Creators, Engagements) with sparkline trends.
  - Interactive SVG visual charts (7-day submissions velocity area chart & engagement distribution donut).
  - High-priority pending moderation quick-tray with 1-click Approve / Reject.
  - Active creators leaderboard table.
  - Infrastructure specs and quick export summary.
- **Moderation Queue (`/moderation`)**:
  - Dedicated review desk with full image inspector zoom modal.
  - Filter by `@username`, post ID, or caption text.
  - Batch **"Approve All"** button for clearing pending submissions instantly.
- **User Directory (`/users`)**:
  - Searchable user table with avatar badges, email, phone, role indicator (Superuser vs Creator), post count, and join dates.
- **Content Library (`/posts`)**:
  - Full archive of all approved and pending posts with status filters, comment inspection, revoke approval, and delete actions.
- **System Infrastructure & API Health (`/system`)**:
  - Live server ping test measuring API latency in milliseconds.
  - SQLite/MySQL database status and storage diagnostics.
- **Platform Governance & Settings (`/settings`)**:
  - Strict vs auto-moderation toggles, user registration toggle, notification preferences, maintenance mode switch, and JSON config export.

---

## 📦 Root Project Scripts

From the root directory (`c:\Users\Aman2\Desktop\insta`):

```bash
# Run User App
npm run dev:user

# Run Admin App
npm run dev:admin

# Build Both React Apps for Production
npm run build
```
