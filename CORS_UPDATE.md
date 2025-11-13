# CORS Configuration for Frontend Access

## Problem
Your Vite frontend (running on Vercel or localhost) needs to call the RunPod API, but browsers block cross-origin requests by default.

## Solution: Add CORS to Agent Engine

Update `cmd/agent/main.go` to allow requests from your frontend domains.

### Step 1: Add CORS Handler Dependency

```bash
cd /Users/embrace/Desktop/Leg2
go get github.com/gorilla/handlers
```

### Step 2: Update main.go

Add import:
```go
import (
    "github.com/gorilla/handlers"
    // ... existing imports
)
```

Update the router setup (around line 189-190):

**Before:**
```go
// Setup routes
router := mux.NewRouter()
```

**After:**
```go
// Setup routes
router := mux.NewRouter()

// CORS configuration
corsMiddleware := handlers.CORS(
    handlers.AllowedOrigins([]string{
        "http://localhost:5173",           // Vite dev server
        "http://localhost:3000",           // Alternative dev port
        "http://localhost:5174",           // Alternative dev port
        "https://*.vercel.app",            // Vercel preview deployments
        "https://your-app.vercel.app",     // Your production Vercel domain
        // Add your actual Vercel domain here after deployment
    }),
    handlers.AllowedMethods([]string{"GET", "POST", "OPTIONS"}),
    handlers.AllowedHeaders([]string{"Content-Type", "X-Agent-Auth"}),
    handlers.AllowCredentials(false),
    handlers.MaxAge(3600),
)

// Wrap router with CORS
router = corsMiddleware(router).(*mux.Router)
```

### Step 3: Rebuild and Deploy

```bash
# Rebuild binary
bash build.sh

# Copy new binary to RunPod
scp agent-engine-linux root@82.221.170.234:/opt/agent-engine/

# On RunPod, restart service
ssh root@82.221.170.234
sudo systemctl restart agent-engine
```

### Alternative: Simple CORS Function (if handlers package not available)

If you prefer not to add the dependency, add a simple CORS handler:

```go
// Add this function
func corsMiddleware(next http.Handler) http.Handler {
    return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
        origin := r.Header.Get("Origin")
        
        // Allow localhost and Vercel domains
        allowedOrigins := []string{
            "http://localhost:5173",
            "http://localhost:3000",
            "https://*.vercel.app",
            // Add your Vercel domain after deployment
        }
        
        for _, allowed := range allowedOrigins {
            if origin == allowed || (strings.Contains(allowed, "*") && strings.Contains(origin, "vercel.app")) {
                w.Header().Set("Access-Control-Allow-Origin", origin)
                break
            }
        }
        
        w.Header().Set("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        w.Header().Set("Access-Control-Allow-Headers", "Content-Type, X-Agent-Auth")
        w.Header().Set("Access-Control-Max-Age", "3600")
        
        if r.Method == "OPTIONS" {
            w.WriteHeader(http.StatusOK)
            return
        }
        
        next.ServeHTTP(w, r)
    })
}

// Then wrap router:
router := mux.NewRouter()
// ... add routes ...
http.Handle("/", corsMiddleware(router))
```

## Testing CORS

After updating, test from browser console on your frontend:

```javascript
fetch('http://82.221.170.234:3000/healthz')
  .then(res => res.json())
  .then(data => console.log('Success:', data))
  .catch(err => console.error('CORS Error:', err));
```

If CORS is working, you'll see the health check response. If not, you'll see a CORS error.

## Important Notes

1. **Update Allowed Origins** after deploying to Vercel with your actual domain
2. **Rebuild Binary** after CORS changes
3. **Restart Service** on RunPod after updating binary
4. **Test Locally** first with `http://localhost:5173`

