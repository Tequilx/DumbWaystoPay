# syntax=docker/dockerfile:1
# One image runs everything: REST API, Colyseus game server and the built web app.
# Render: Language = Docker. Local: docker compose up --build
FROM node:22-alpine
WORKDIR /app
RUN corepack enable

# Install dependencies first so Docker can cache this layer.
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/server/package.json apps/server/
COPY apps/web/package.json apps/web/
COPY packages/shared/package.json packages/shared/
RUN pnpm install --frozen-lockfile

COPY . .
RUN pnpm build

ENV NODE_ENV=production
ENV WEB_DIST_DIR=../web/dist
ENV PORT=2567
EXPOSE 2567
# Create/update tables, then start. Render sets PORT itself.
CMD ["sh", "-c", "pnpm --filter @dwtp/server db:migrate && pnpm start"]
