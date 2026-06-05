# Deployment Guide

This project uses:
- **Frontend** → [Vercel](https://vercel.com)
- **Backend** → [Render](https://render.com)

---

## 🚀 Backend — Deploy to Render

1. Go to [render.com](https://render.com) → **New Web Service**
2. Connect your GitHub repo
3. Set **Root Directory** to `backend`
4. Render auto-detects `render.yaml` — click **Deploy**
5. Set these **Environment Variables** in Render dashboard:

| Variable | Value |
|---|---|
| `MONGODB_URI` | `mongodb+srv://...` |
| `JWT_SECRET` | (auto-generated) |
| `GROQ_API_KEY` | your Groq key |
| `GEMINI_API_KEY` | your Gemini key |
| `GEMINI_MODEL` | `gemini-2.5-flash` |
| `ALLOWED_ORIGIN` | `https://your-app.vercel.app` |
| `FRONTEND_URL` | `https://your-app.vercel.app` |

6. Copy your Render URL (e.g. `https://avatar-chatbot-api.onrender.com`)

---

## 🌐 Frontend — Deploy to Vercel

### Option 1: Vercel Dashboard (Recommended)

1. Go to [vercel.com](https://vercel.com) → **New Project**
2. Import your GitHub repo
3. Vercel auto-detects Vite — keep default settings
4. Set **Root Directory** to `frontend`
5. Set this **Environment Variable**:

| Variable | Value |
|---|---|
| `VITE_API_URL` | `https://your-render-url.onrender.com` |

6. Click **Deploy** ✅

### Option 2: Vercel CLI

```bash
npm install -g vercel
cd frontend
vercel --prod
```

When prompted, set `VITE_API_URL` to your Render backend URL.

---

## 🔄 Update CORS after deployment

Once both are deployed, update these on **Render**:
```
ALLOWED_ORIGIN=https://your-app.vercel.app
FRONTEND_URL=https://your-app.vercel.app
```

---

## ✅ Verify

- Open `https://your-app.vercel.app` — app should load
- Open `https://your-render-url.onrender.com/health` — should return `{"status":"ok"}`
