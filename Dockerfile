# Multi-stage Dockerfile for AIRE Bee
# Stage 1: Build Next.js application
FROM node:22-bookworm-slim AS builder

WORKDIR /app

# Copy package files
COPY package*.json ./
COPY .npmrc ./

# Install dependencies
RUN npm ci

# Copy source code
COPY . .

# Generate Prisma client
RUN npx prisma generate

# Build Next.js application
RUN npm run build

# Stage 2: Runtime with Node + Python
FROM python:3.11-slim

WORKDIR /app

# Install system dependencies (including curl for downloads and Node.js)
RUN apt-get update && apt-get install -y \
    curl \
    wget \
    gnupg \
    libportaudio2 \
    && rm -rf /var/lib/apt/lists/*

# Install Node.js 22
RUN curl -fsSL https://deb.nodesource.com/setup_22.x | bash - && \
    apt-get install -y nodejs && \
    rm -rf /var/lib/apt/lists/*

# Set environment variables
ENV NODE_ENV=production
ENV PYTHONUNBUFFERED=1
ENV PYTHONIOENCODING=utf-8

# Copy requirements.txt
COPY requirements.txt ./

# Install Python dependencies
RUN pip install --no-cache-dir -r requirements.txt

# Create models directory and download Kokoro model files
RUN mkdir -p models && \
    curl -L https://github.com/nazdridoy/kokoro-tts/releases/download/v1.0.0/kokoro-v1.0.onnx -o models/kokoro-v1.0.onnx && \
    curl -L https://github.com/nazdridoy/kokoro-tts/releases/download/v1.0.0/voices-v1.0.bin -o models/voices-v1.0.bin && \
    test -s models/kokoro-v1.0.onnx && \
    test -s models/voices-v1.0.bin

# Copy package files for runtime
COPY package*.json ./
COPY .npmrc ./

# Reuse dependencies from builder and prune dev dependencies without network access
COPY --from=builder /app/node_modules ./node_modules
RUN npm prune --omit=dev && npm cache clean --force

# Copy Prisma client from builder
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/node_modules/.prisma ./node_modules/.prisma

# Copy public and scripts directories
COPY public ./public
COPY scripts ./scripts
COPY prisma ./prisma

# Expose port
EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
    CMD curl -f http://localhost:3000/ || exit 1

# Start application
CMD ["npm", "start"]
