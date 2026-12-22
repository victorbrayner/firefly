FROM node:24-alpine AS builder

RUN npm install -g pnpm@12.28.0

WORKDIR /app

# Manifests primeiro: o install só reexecuta quando dependências mudam.
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY contracts/package.json ./contracts/
COPY design-system/package.json ./design-system/
COPY backend/package.json ./backend/
COPY frontend/package.json ./frontend/
RUN pnpm install --frozen-lockfile --filter frontend...

COPY contracts/ ./contracts/
COPY design-system/ ./design-system/
COPY frontend/ ./frontend/
RUN pnpm --filter frontend... run build

WORKDIR /app/frontend

FROM node:24-alpine AS runner

RUN apk add --no-cache wget

WORKDIR /app

ENV NODE_ENV=production
ENV HOSTNAME=0.0.0.0
ENV PORT=3000

# No monorepo, o standalone espelha a árvore do workspace (server em frontend/).
COPY --from=builder --chown=node:node /app/frontend/.next/standalone ./
COPY --from=builder --chown=node:node /app/frontend/.next/static ./frontend/.next/static

USER node

EXPOSE 3000

CMD ["node", "frontend/server.js"]
