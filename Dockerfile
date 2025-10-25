FROM node:18-alpine

RUN apk add --no-cache wireguard-tools curl

WORKDIR /usr/src/app

COPY package*.json ./

RUN npm install

COPY . .

EXPOSE 8678

CMD [ "node", "server.js" ]
