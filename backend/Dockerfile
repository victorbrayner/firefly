# builder: toolchain completa. Também é a imagem do serviço backend-dev
# (testes, lint) no compose.
FROM node:24-alpine AS builder

RUN npm install -g pnpm@12.28.0

WORKDIR /app

# Manifests primeiro: o install só reexecuta quando dependências mudam.
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY contracts/package.json ./contracts/
COPY design-system/package.json ./design-system/
COPY frontend/package.json ./frontend/
COPY backend/package.json ./backend/
COPY backend/prisma/ ./backend/prisma/
COPY backend/prisma.config.ts ./backend/
RUN pnpm install --frozen-lockfile --filter backend...

COPY contracts/ ./contracts/
COPY backend/ ./backend/
RUN pnpm --filter backend... run build

# Só dependências de produção, com o contracts compilado copiado para dentro.
RUN pnpm --filter backend deploy --prod --ignore-scripts /prod/backend

WORKDIR /app/backend

# migrate: aplica as migrations versionadas. Roda como job único, até o fim,
# antes de cada nova versão do backend subir.
FROM builder AS migrate
WORKDIR /app/backend
CMD ["pnpm", "run", "prisma:deploy"]

# runner: só o necessário para executar, sem toolchain e sem root.
FROM node:24-alpine AS runner

RUN apk add --no-cache wget

ENV NODE_ENV=production
WORKDIR /app

COPY --from=builder --chown=node:node /prod/backend/package.json ./
COPY --from=builder --chown=node:node /prod/backend/node_modules ./node_modules
COPY --from=builder --chown=node:node /app/backend/dist ./dist

USER node
EXPOSE 8000

CMD ["node", "dist/main"]
