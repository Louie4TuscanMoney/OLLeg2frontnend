# Deploy Frontend to GitHub

## Quick Deploy

### Option 1: Create New GitHub Repo (Recommended)

1. **On GitHub, create new repository:**
   - Go to: https://github.com/new
   - Repository name: `agent-engine-frontend` (or your choice)
   - Description: "Agent Engine Dashboard - Props Trading Frontend"
   - Make it Public or Private (your choice)
   - **Don't** initialize with README, .gitignore, or license
   - Click "Create repository"

2. **On your Mac, in frontend directory:**
```bash
cd /Users/embrace/Desktop/Leg2/frontend

# Initialize git (if not already)
git init
git branch -M main

# Add all files (except .env.local - it's in .gitignore)
git add .

# Commit
git commit -m "Initial frontend - Agent Engine Dashboard"

# Add remote (replace YOUR_USERNAME with your GitHub username)
git remote add origin https://github.com/YOUR_USERNAME/agent-engine-frontend.git

# Push to GitHub
git push -u origin main
```

3. **Deploy to Vercel:**
   - Go to: https://vercel.com
   - Click "Add New Project"
   - Import your GitHub repo: `agent-engine-frontend`
   - Add environment variables:
     - `VITE_API_BASE`: `http://82.221.170.234:3000`
     - `VITE_API_KEY`: `your_long_api_key_from_runpod`
   - Click "Deploy"
   - Done! ✅

### Option 2: Add to Existing Repo

If you want to add frontend to your existing `runpodleg2` repo:

```bash
cd /Users/embrace/Desktop/Leg2
git add frontend/
git commit -m "Add frontend React dashboard"
git push origin main
```

---

## Important: CORS Configuration

**Before the frontend works, add CORS to RunPod backend!**

See: `frontend/CORS_UPDATE.md` for instructions.

The backend needs to allow requests from:
- `http://localhost:5173` (local dev)
- `https://your-app.vercel.app` (production)

