FROM node:18

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .

EXPOSE 3004

HEALTHCHECK --interval=10s --timeout=3s --retries=5 \
 CMD wget -qO- http://localhost:3004/api/logs/health || exit 1

CMD ["node","src/index.js"]