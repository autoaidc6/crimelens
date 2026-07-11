FROM node:22-alpine

WORKDIR /app

# Install dependencies needed for better-sqlite3
RUN apk add --no-cache python3 make g++

COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build

# Expose the standard port
EXPOSE 3000

# Start the compiled backend
CMD ["npm", "start"]
