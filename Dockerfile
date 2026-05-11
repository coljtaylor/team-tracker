# syntax=docker/dockerfile:1.7

# ----------------------------------------------------------------------
# Stage 1: install dependencies
# ----------------------------------------------------------------------
FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
COPY prisma ./prisma
COPY prisma.config.ts ./
# Skip postinstall scripts during dep install; we run `prisma generate` explicitly in the build stage.
RUN npm ci --ignore-scripts

# ----------------------------------------------------------------------
# Stage 2: build the Next.js standalone bundle and generate Prisma client
# ----------------------------------------------------------------------
FROM node:22-alpine AS builder
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
# Stub DATABASE_URL so `prisma.config.ts`'s env() call succeeds during build.
# The real DATABASE_URL is provided at runtime via the container environment.
ENV DATABASE_URL="postgresql://build:build@stub:5432/build?schema=public"
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npx prisma generate
RUN npm run build

# ----------------------------------------------------------------------
# Stage 3: minimal runtime image
# ----------------------------------------------------------------------
FROM node:22-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

# Non-root user
RUN addgroup -g 1001 -S nodejs && adduser -S nextjs -u 1001 -G nodejs

# Next.js standalone output (small node_modules subset traced from app imports)
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=builder --chown=nextjs:nodejs /app/public ./public

# Prisma schema + migrations + config (needed for `prisma migrate deploy` at startup)
COPY --from=builder --chown=nextjs:nodejs /app/prisma ./prisma
COPY --from=builder --chown=nextjs:nodejs /app/prisma.config.ts ./prisma.config.ts

# Add just the Prisma CLI (and dotenv, since prisma.config.ts uses it).
# Run postinstall so Prisma downloads the schema engine binary (needed for `migrate deploy`),
# then make node_modules owned by the nextjs user.
RUN npm install --no-save --omit=dev prisma@7.8.0 dotenv@17.4.2 \
    && chown -R nextjs:nodejs /app/node_modules

# Entrypoint applies pending migrations, then execs the command.
COPY --chown=nextjs:nodejs docker/entrypoint.sh /usr/local/bin/entrypoint.sh
RUN chmod +x /usr/local/bin/entrypoint.sh

USER nextjs
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3000/seasons >/dev/null || exit 1

ENTRYPOINT ["/usr/local/bin/entrypoint.sh"]
CMD ["node", "server.js"]
