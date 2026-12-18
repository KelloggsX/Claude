# Obraz portalu. Build Next.js odbywa się przy starcie kontenera (docker-entrypoint.sh),
# bo prerenderowanie stron kategorii i ogłoszeń potrzebuje działającej bazy danych.
FROM node:22-bookworm-slim

RUN apt-get update \
  && apt-get install -y --no-install-recommends openssl ca-certificates curl \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

COPY package.json package-lock.json prisma.config.ts ./
COPY prisma ./prisma
RUN npm ci

COPY . .

ENV NODE_ENV=production \
    HOSTNAME=0.0.0.0 \
    PORT=3000 \
    UPLOAD_DIR=/app/uploads

EXPOSE 3000
CMD ["sh", "docker-entrypoint.sh"]
