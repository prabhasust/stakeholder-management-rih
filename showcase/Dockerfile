# Showcase image: the hub as `npm run start:local` runs it (simulated mode, synthetic data pack, mock services),
# behind one port for Cloud Run. Built by showcase/showcase.sh from a `git archive` of one commit, so only tracked
# files go in: no .local/, no .env, no node_modules from the laptop. Not a product deploy.
FROM node:24.18.0-bookworm-slim

# openssl: the local start makes its own self-signed loopback certificate at each start.
RUN apt-get update \
 && apt-get install -y --no-install-recommends openssl ca-certificates \
 && rm -rf /var/lib/apt/lists/*

WORKDIR /app
RUN chown node:node /app
USER node

# Dev dependencies are needed: the start runs TypeScript through tsx and serves the web app through Vite.
# --ignore-scripts: no package install script runs in the image.
ENV PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 NPM_CONFIG_UPDATE_NOTIFIER=false
COPY --chown=node:node package.json package-lock.json ./
RUN npm ci --ignore-scripts --no-audit --no-fund

COPY --chown=node:node . .

# The web app's production build, with the same profile and settings the local start gives the dev server
# (tests/fixtures/environment-profiles/simulated-local.json, build version "local"). On Cloud Run the dev server's
# on-demand compiling and dependency re-bundling stall the first page, so the front door serves these files instead.
# vite.config.ts reads a certificate when it loads: a throwaway one is made and deleted in this same step, so no key
# is left in any image layer. The hub makes its own certificate at each start.
RUN mkdir -p .local/tls \
 && openssl req -x509 -newkey rsa:2048 -nodes -days 1 -subj "/CN=build-only" \
      -keyout .local/tls/key.pem -out .local/tls/cert.pem 2>/dev/null \
 && SRIH_PROFILE=tests/fixtures/environment-profiles/simulated-local.json \
      node_modules/.bin/vite build --config apps/web/vite.config.ts --outDir /app/.showcase/web --emptyOutDir --logLevel warn \
 && rm -rf .local

ENV PORT=8080
EXPOSE 8080
CMD ["node", ".showcase/front-door.mjs"]
