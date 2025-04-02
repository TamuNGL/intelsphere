# Use Node.js LTS version as the base image
FROM node:20-alpine AS base

# Set working directory
WORKDIR /app

# Install dependencies based on lockfile
FROM base AS deps
COPY package.json package-lock.json ./
RUN npm ci

# Build the application
FROM base AS builder
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# Create public directory if it doesn't exist
RUN mkdir -p public
RUN npm run build

# Production image, copy built app
FROM base AS runner
WORKDIR /app

ENV NODE_ENV production

# Create a non-root user and set proper permissions
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs
# Create public directory in the final image
RUN mkdir -p public && chown nextjs:nodejs public
USER nextjs

# Copy necessary files from the builder stage
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=builder --chown=nextjs:nodejs /app/public ./public

# Expose port
EXPOSE 3000

# Set environment variables
ENV PORT 3000
ENV HOSTNAME "0.0.0.0"

# Start the application
CMD ["node", "server.js"] 