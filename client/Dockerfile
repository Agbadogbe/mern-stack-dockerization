# Stage 1: Build
FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

# Stage 2: Serveur de production
FROM nginx:stable-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
# Copie du build React vers Nginx
COPY --from=build /app/dist /usr/share/nginx/html
# Note: Pour le HTTPS sur le front, il faudrait ajouter les certificats à Nginx ici
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]