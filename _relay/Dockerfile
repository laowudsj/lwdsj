FROM node:24-bookworm-slim
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends openjdk-17-jre-headless ca-certificates curl \
    && rm -rf /var/lib/apt/lists/* \
    && curl -fsSL --retry 3 https://github.com/ViaVersion/ViaProxy/releases/download/v3.5.1/ViaProxy-3.5.1.jar -o via.jar \
    && echo 'd2e5a69bea90e3b5d9e1c8be182070f9af22b008d1ba2ddae998bd3961be660c  via.jar' | sha256sum -c -
COPY _relay/package*.json ./
RUN npm ci --ignore-scripts --no-fund --no-audit && mkdir work && chown node:node work
COPY _relay/*.cjs game.html ./
USER node
ENV PORT=10000
EXPOSE 10000
CMD ["node","server.cjs"]
