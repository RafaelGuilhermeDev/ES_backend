FROM node:24-bookworm-slim
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY app.json tsconfig.json ./
COPY assets assets
COPY src src
CMD ["npx", "expo", "start", "--web", "--lan", "--port", "8081"]
