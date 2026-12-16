FROM node:24-bookworm-slim
WORKDIR /app
RUN chown node:node /app
USER node
COPY --chown=node:node package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY --chown=node:node app.json tsconfig.json ./
COPY --chown=node:node assets assets
COPY --chown=node:node src src
ENV CI=1 BROWSER=none EXPO_OFFLINE=1 EXPO_NO_TELEMETRY=1
CMD ["./node_modules/.bin/expo", "start", "--web", "--lan", "--port", "8081", "--max-workers", "3"]
