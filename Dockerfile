FROM node:22-alpine

# Keep all application files under one predictable directory in the image.
WORKDIR /app
# Production mode hides internal error details from HTTP clients.
ENV NODE_ENV=production

# .dockerignore prevents local-only files from entering the build context.
COPY . .

# Document the port used by the Node process; publishing is configured at runtime.
EXPOSE 3000

# Exec form forwards operating-system signals directly to Node.
CMD ["node", "src/server.js"]
