# FCAJ Interview Questions Know-How

A comprehensive Q&A platform for IT roles on AWS (Data Engineer, AI Engineer, Backend, Frontend, Cloud Architect, etc.).
Built with a modern web stack, this platform allows users to ask questions, share knowledge through articles, and climb the leaderboard.

## Features

- **Authentication & Roles**: Member, Expert, and Admin roles.
- **Q&A System**: Ask questions, provide answers, upvote/downvote, and mark answers as accepted.
- **Articles**: Write detailed articles to share knowledge and best practices.
- **Leaderboard**: Gamified ranking system based on total upvotes across questions, answers, and articles.
- **Moderation**: Admins and Experts can edit or delete content.
- **Real-time Notifications**: Get notified when someone answers your question or comments on your article.

## Tech Stack

- **Frontend**: React, Vite, React Router, Axios
- **Backend**: Python, FastAPI, SQLAlchemy
- **Database**: PostgreSQL
- **Infrastructure**: Docker & Docker Compose, Nginx

## Quick Start

### 1. Prerequisites
- Docker
- Docker Compose

### 2. Run the application
```bash
docker compose up -d --build
```

### 3. Access the application
- Frontend: `http://localhost`
- Backend API Docs: `http://localhost/docs`

### 4. Seed the Database
To populate the database with default Admin and Expert accounts:
```bash
docker compose exec backend python -m app.seed
```
Default accounts:
- **Admin**: `admin@fcaj.com` / `admin123`
- **Expert**: `expert@fcaj.com` / `password123`
