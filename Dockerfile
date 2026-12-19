FROM node:20-alpine AS build
WORKDIR /app
COPY package.json ./
COPY client/package.json client/package.json
COPY server/package.json server/package.json
RUN npm install --prefix server && npm install --prefix client
COPY client client
COPY server server
RUN npm run build --prefix client

FROM node:20-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app/server ./server
COPY --from=build /app/client/dist ./client/dist
EXPOSE 5000
CMD ["node", "server/src/index.js"]
