FROM node:18-alpine

WORKDIR /app

COPY package*.json ./

RUN npm install

COPY . .

# Tailwind building can run as part of Next.js startup
EXPOSE 3000

CMD ["npm", "run", "dev"]
