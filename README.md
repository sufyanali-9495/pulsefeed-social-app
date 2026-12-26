# PulseFeed — Mini Social Post Application

A clean, responsive full-stack social feed application inspired by the **TaskPlanet** Social Page, built for the **3W Business Private Limited — Full Stack Internship Assignment (Round 1)**.

## Features
- **Account Authentication:** Secure signup & login (`bcryptjs` password hashing + JWT Bearer authentication) with persistent sessions and inline form validation.
- **Create Posts (Flexible):** Post **text only**, **image only**, or **both**. Supports both **direct image file upload** (client-side compressed JPEG/WebP/GIF stored safely in MongoDB so images persist across Render restarts) and **external image URLs**.
- **Public Social Feed:** All users' posts visible in a clean, TaskPlanet-inspired card layout with avatars, relative timestamps, full-screen image lightbox, and shimmer loading states.
- **Instant Likes & Comments:** Optimistic instant UI updates on like/comment actions; stores **liker usernames** and **commenter usernames** directly inside the `posts` document; expandable **"Liked by"** username chips; atomic duplicate-like prevention; delete support for your own posts and comments.
- **Feed Discovery & Pagination:** Server-side pagination (`Load more posts`), live debounced search (posts, usernames, comments), segmented tabs (`All Posts`, `Popular`, `My Posts`), live community stats, and a Top Contributors leaderboard.
- **Responsive Mobile-First UI:** Crafted purely with modular **Basic CSS** (zero TailwindCSS), featuring a 3-column desktop layout and a TaskPlanet-style fixed mobile bottom navigation bar.

## Tech Stack
- **Frontend:** React 18, Vite, Lucide Icons, Modular Basic CSS (**no TailwindCSS**)
- **Backend:** Node.js, Express 4, Mongoose 8, `bcryptjs`, `jsonwebtoken`, `helmet`, `cors`
- **Database:** MongoDB (MongoDB Atlas)

## Strict Database Design (Only 2 Collections)
Per assignment requirements, this project uses **only two MongoDB collections**:
1. **`users`** — `username`, `usernameLower`, `email`, `passwordHash`, `bio`, `createdAt`, `updatedAt`
2. **`posts`** — `authorId`, `authorUsername`, `text`, `imageUrl`, `likes: [{ userId, username, createdAt }]`, `likesCount`, `comments: [{ _id, userId, username, text, createdAt }]`, `commentsCount`, `createdAt`, `updatedAt`

## Folder Structure
```text
3w-social-post-app/
├── backend/                # Node.js + Express + MongoDB API
│   ├── src/
│   │   ├── config/db.js
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── utils/
│   │   └── app.js
│   ├── scripts/seed.js     # Optional sample posts seeder
│   ├── tests/api.test.js   # Automated integration tests
│   └── server.js
├── frontend/               # React + Vite + Basic CSS UI
│   ├── public/_redirects   # Netlify SPA routing
│   ├── vercel.json         # Vercel SPA routing
│   └── src/
│       ├── api/client.js
│       ├── components/
│       ├── styles/
│       ├── utils/
│       └── App.jsx
└── render.yaml             # Render deployment blueprint
```

## API Endpoints
| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Server & database health check |
| `POST` | `/api/auth/signup` | Public | Register a new user (`username`, `email`, `password`) |
| `POST` | `/api/auth/login` | Public | Authenticate user (`email`, `password`) |
| `GET` | `/api/auth/me` | Bearer JWT | Get current signed-in user profile |
| `GET` | `/api/posts` | Optional | Paginated feed (`page`, `limit`, `sort`, `scope`, `search`) |
| `GET` | `/api/posts/:id` | Optional | Fetch single post |
| `POST` | `/api/posts` | Bearer JWT | Create post (text, image, or both) |
| `DELETE` | `/api/posts/:id` | Bearer JWT | Delete own post |
| `POST` | `/api/posts/:id/like` | Bearer JWT | Toggle like & store/remove username atomically |
| `POST` | `/api/posts/:id/comments` | Bearer JWT | Add comment with commenter username |
| `DELETE` | `/api/posts/:id/comments/:commentId` | Bearer JWT | Delete own comment (or comment on own post) |

## Local Setup

### 1. Backend
```bash
cd backend
npm install
cp .env.example .env
# Edit .env with your MONGODB_URI and a long random JWT_SECRET
npm run seed   # Optional: adds 3 demo posts
npm run dev    # Starts API at http://localhost:5000
```

### 2. Frontend
```bash
cd frontend
npm install
npm run dev    # Starts React app at http://localhost:5173
```

### 3. Run Automated Tests
```bash
cd backend
npm test
```
Tests run against an isolated in-memory MongoDB server and verify auth, validation, text/image posts, duplicate-like protection, comments, permissions, pagination, search, and that **only `users` and `posts` collections** exist.

## Production Deployment

1. **MongoDB Atlas (Database):**
   - Create a free M0 cluster, add a database user, allow network access (`0.0.0.0/0` for Render), and copy the connection string.
2. **Render (Backend):**
   - Create a **Web Service** pointing to your public GitHub repo with **Root Directory:** `backend`.
   - Build Command: `npm install` | Start Command: `npm start`.
   - Environment variables: `MONGODB_URI`, `JWT_SECRET` (random 32+ chars), `CLIENT_ORIGIN` (your Vercel/Netlify URL, no trailing slash).
3. **Vercel or Netlify (Frontend):**
   - Import the repo with **Root Directory:** `frontend`.
   - Build Command: `npm run build` | Output Directory: `dist`.
   - Environment variable: `VITE_API_URL=https://<your-render-service>.onrender.com/api`.
   - Update `CLIENT_ORIGIN` on Render with your live frontend URL.
