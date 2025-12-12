FROM node:18-slim

RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential python3 ca-certificates && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY package*.json ./
RUN npm ci --silent

COPY . .

RUN npx hardhat compile

CMD ["npx", "hardhat", "test", "--network", "hardhat"]
