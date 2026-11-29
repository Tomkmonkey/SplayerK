FROM node:22-alpine

RUN apk add --no-cache git tini

WORKDIR /app

# 固定版本，避免上游接口变动
RUN git clone https://github.com/MakcRe/KuGouMusicApi.git . \
    && git checkout d6c4cf1666bbffa67f76141315770d763cfb28d3

RUN npm install -g pnpm@10.28.1 \
    && pnpm install --prod --frozen-lockfile

ENV NODE_ENV=production \
    PORT=3000 \
    HOST=0.0.0.0 \
    platform=lite

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
    CMD wget -qO- http://127.0.0.1:3000/search/hot >/dev/null || exit 1

ENTRYPOINT ["/sbin/tini", "--"]
CMD ["node", "app.js"]
