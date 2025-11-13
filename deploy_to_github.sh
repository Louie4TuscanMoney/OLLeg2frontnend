#!/bin/bash
# Deploy Frontend to GitHub

set -e

echo "============================================"
echo "Deploying Frontend to GitHub"
echo "============================================"
echo ""

# Check if .env.local exists and warn
if [ -f ".env.local" ]; then
    echo "⚠️  WARNING: .env.local exists (will be ignored by git)"
    echo "   Make sure to add environment variables to Vercel after deployment"
    echo ""
fi

# Initialize git if not already
if [ ! -d ".git" ]; then
    echo "Initializing git repository..."
    git init
    git branch -M main
fi

# Add all files
echo "Adding files to git..."
git add .

# Check if there are changes
if git diff --cached --quiet; then
    echo "No changes to commit"
else
    echo "Committing changes..."
    git commit -m "Initial frontend deployment - Agent Engine Dashboard"
fi

echo ""
echo "============================================"
echo "✅ Ready to push to GitHub!"
echo "============================================"
echo ""
echo "Next steps:"
echo ""
echo "1. Create a new GitHub repository (or use existing):"
echo "   https://github.com/new"
echo ""
echo "2. Add remote and push:"
echo "   git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO.git"
echo "   git push -u origin main"
echo ""
echo "3. Deploy to Vercel:"
echo "   - Go to vercel.com"
echo "   - Import your GitHub repo"
echo "   - Add environment variables:"
echo "     VITE_API_BASE=http://82.221.170.234:3000"
echo "     VITE_API_KEY=your_agent_api_key"
echo "   - Deploy!"
echo ""
