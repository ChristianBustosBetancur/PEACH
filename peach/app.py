from server.api import app

# Vite serves the UI during development. In production, Vercel can promote
# this frontend to its CDN and route /api/* to the existing ASGI app.
app.frontend("/", directory="dist", fallback=None, check_dir=False)
