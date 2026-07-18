FROM node:20-slim

# Install system dependencies required for Puppeteer / Chromium
RUN apt-get update && apt-get install -y \
    chromium \
    fonts-ipafont-gothic fonts-wqy-zenhei fonts-thai-tlwg fonts-kacst fonts-freefont-ttf libxss1 \
    --no-install-recommends \
    && rm -rf /var/lib/apt/lists/*

# Point Puppeteer to use the system-installed Chromium package
ENV PUPPETEER_SKIP_CHROMIUM_DOWNLOAD=true \
    PUPPETEER_EXECUTABLE_PATH=/usr/bin/chromium

WORKDIR /app

# Copy monorepo configurations to install dependencies
COPY package.json package-lock.json ./
COPY apps/backend/package.json ./apps/backend/
COPY apps/frontend/package.json ./apps/frontend/

# Install dependencies for the monorepo
RUN npm ci

# Copy the rest of the application files
COPY . .

# Build the backend application
RUN npm run build --workspace=@ai-integration/backend

ENV PORT=4000
EXPOSE 4000

# Start the built backend
CMD ["npm", "start", "--workspace=@ai-integration/backend"]
