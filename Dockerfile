# The online copy of Marketing OS (docs/ONLINE.md). Not used on the owner's computer.
FROM node:24-slim
# Fonts for the words burned into a video (media.js SUBTITLE_FONTS, CJK_FONTS):
# the slim image has none, and Chinese needs Noto CJK (23 Dec 2026).
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates fonts-dejavu-core fonts-noto-cjk && rm -rf /var/lib/apt/lists/*
RUN npm install -g @anthropic-ai/claude-code@2.1.332
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY . .
ENV ONLINE=1 DATA_DIR=/data DISABLE_AUTOUPDATER=1 TZ=Asia/Kuala_Lumpur
CMD ["node", "scripts/online-start.js"]
