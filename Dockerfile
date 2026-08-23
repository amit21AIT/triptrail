# ==============================================================================
# Multi-Stage Production Dockerfile for Tripshala / RoamCanvas
# ==============================================================================

# Stage 1: Build Frontend (Vite + React)
FROM node:22-alpine AS frontend-builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

# Stage 2: Build Backend (Express + TypeScript + Prisma)
FROM node:22-alpine AS backend-builder
WORKDIR /app/server
COPY server/package*.json ./
COPY server/prisma ./prisma/
RUN npm ci
COPY server/ ./
RUN npx prisma generate
RUN npm run build

# Stage 3: Production Runtime Container
FROM node:22-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=5000

# Install production dependencies only
COPY server/package*.json ./
COPY server/prisma ./prisma/
RUN npm ci --omit=dev && npx prisma generate

# Copy built backend & generated Prisma client
COPY --from=backend-builder /app/server/dist ./dist

# Copy built frontend assets (for optional static serving or reverse proxy)
COPY --from=frontend-builder /app/dist ./public-client

# Expose API port
EXPOSE 5000

# Start server
CMD ["node", "dist/server.js"]
