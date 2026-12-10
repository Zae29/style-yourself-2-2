# One image with the website and the API. Build from the repository root:
#   docker build -t style-yourself .
FROM node:22-alpine AS site
WORKDIR /app/client
COPY client/package*.json ./
RUN npm ci
COPY client ./
RUN npm run build

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY server/package*.json ./server/
RUN cd server && npm ci --omit=dev
COPY server/src ./server/src
COPY --from=site /app/client/dist ./client/dist
WORKDIR /app/server
EXPOSE 8080
USER node
CMD ["node", "src/index.js"]
