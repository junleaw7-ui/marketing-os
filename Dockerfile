# The online copy of Marketing OS (docs/ONLINE.md). Not used on the owner's computer.
FROM node:24-slim
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates && rm -rf /var/lib/apt/lists/*
RUN npm install -g @anthropic-ai/claude-code@2.1.332
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY . .
ENV ONLINE=1 DATA_DIR=/data DISABLE_AUTOUPDATER=1 TZ=Asia/Kuala_Lumpur
CMD ["node", "scripts/online-start.js"]
