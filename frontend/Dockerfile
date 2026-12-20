
FROM node:20-alpine

WORKDIR /app

COPY package*.json ./

RUN npm install

COPY . .

# Build the React + Vite application
RUN node ./node_modules/vite/bin/vite.js build

# Render production port
ENV NODE_ENV=production

EXPOSE 10000

# Start the production preview server
CMD ["sh", "-c", "node ./node_modules/vite/bin/vite.js preview --host 0.0.0.0 --port ${PORT:-10000}"]
