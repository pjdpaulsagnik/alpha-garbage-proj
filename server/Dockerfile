FROM node:22-alpine

WORKDIR /app

COPY package.json package-lock.json* ./
RUN npm install --omit=dev

COPY src ./src
COPY dashboard ./dashboard

ENV PORT=3000
ENV UPLOADS_DIR=/data/uploads
EXPOSE 3000

CMD ["node", "src/index.js"]
