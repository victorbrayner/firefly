FROM mcr.microsoft.com/playwright:v1.65.2-jammy

RUN npm install -g pnpm@12.28.0

WORKDIR /app

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY contracts/package.json ./contracts/
COPY design-system/package.json ./design-system/
COPY backend/package.json ./backend/
COPY frontend/package.json ./frontend/
RUN pnpm install --frozen-lockfile --filter frontend...

COPY frontend/ ./frontend/

WORKDIR /app/frontend
CMD ["pnpm", "exec", "playwright", "test"]
