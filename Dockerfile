# syntax=docker/dockerfile:1
FROM node:24.20.0-bookworm AS build
RUN npm install --global npm@11.19.0
RUN apt-get update && apt-get install -y --no-install-recommends unzip xz-utils libglu1-mesa \
    && rm -rf /var/lib/apt/lists/*
# The release commit is checked in addition to the tag. Flutter stays in this
# build stage; the shared Dart engine is compiled into the Web artifact.
RUN git clone --depth 1 --branch 3.47.2 https://github.com/flutter/flutter.git /opt/flutter \
    && test "$(git -C /opt/flutter rev-parse HEAD)" = d3b14c876900e553bc736ca19295fc09e3853e8e
ENV PATH="/opt/flutter/bin:${PATH}" SWAYBOUND_FLUTTER_SDK=/opt/flutter
WORKDIR /app
COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/package.json
COPY apps/web/package.json apps/web/package.json
COPY packages/contracts/package.json packages/contracts/package.json
RUN npm ci
COPY apps/mobile/pubspec.yaml apps/mobile/pubspec.lock apps/mobile/
# Pub resolves this local plugin even when only compiling the shared Web engine.
COPY packages/swaybound_sensors/ packages/swaybound_sensors/
# Render's build user namespace cannot restore upstream archive owner IDs.
# Scope this to Flutter's cache extraction; runtime ownership stays explicit.
RUN cd apps/mobile && TAR_OPTIONS=--no-same-owner flutter pub get --enforce-lockfile
COPY packages/contracts/ packages/contracts/
COPY apps/api/ apps/api/
COPY apps/web/ apps/web/
COPY apps/mobile/lib/ apps/mobile/lib/
COPY scripts/build-desktop-playtest.sh scripts/build-desktop-playtest.sh
RUN npm run build --workspace @journalocracy/api \
    && npm run build --workspace @journalocracy/web

FROM node:24.20.0-bookworm-slim AS dependencies
RUN npm install --global npm@11.19.0
WORKDIR /app
COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/package.json
COPY apps/web/package.json apps/web/package.json
COPY packages/contracts/package.json packages/contracts/package.json
RUN npm ci --omit=dev --workspace @journalocracy/api --workspace @journalocracy/contracts \
    && npm cache clean --force

FROM node:24.20.0-bookworm-slim AS runtime
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates openssl \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /app
ENV NODE_ENV=production HOST=0.0.0.0 PORT=10000
COPY --from=dependencies --chown=node:node /app/ /app/
COPY --from=build --chown=node:node /app/apps/api/dist/ apps/api/dist/
COPY --from=build --chown=node:node /app/apps/api/prisma/ apps/api/prisma/
COPY --from=build --chown=node:node /app/apps/web/dist/ apps/web/dist/
COPY --from=build --chown=node:node /app/packages/contracts/dist/ packages/contracts/dist/
COPY --chown=node:node deploy/prisma.config.ts deploy/prisma.config.ts
USER node
EXPOSE 10000
# Migrations are a separate pre-deploy operation, never a startup side effect.
CMD ["node", "apps/api/dist/server.js"]
