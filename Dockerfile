# ---------- Stage 1: Build the React client ----------
FROM node:20-alpine AS client-build

WORKDIR /app/client
COPY client/package*.json ./
RUN npm ci
COPY client/ ./
# In production the client calls the API on the same origin, so no
# VITE_API_URL is needed (it falls back to same-origin relative paths
# once the app is served from the same domain as the API).
RUN npm run build

# ---------- Stage 2: Production server ----------
FROM node:20-alpine AS production

WORKDIR /app/server
COPY server/package*.json ./
RUN npm ci --omit=dev
COPY server/ ./
COPY database/migrations/ ../database/migrations/

# Bring in the built client so Express can serve it as static files.
COPY --from=client-build /app/client/dist ../client-dist

ENV NODE_ENV=production
EXPOSE 5000

CMD ["sh", "-c", "node scripts/migrate.js && node server.js"]
