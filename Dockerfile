FROM node:22-alpine

WORKDIR /app

RUN npm install --global pnpm@9.15.9

COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile --prod=false

COPY src ./src

ENV NODE_ENV=production

EXPOSE 3002

USER node

CMD ["pnpm", "exec", "tsx", "src/server.ts"]
