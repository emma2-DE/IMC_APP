# ── Étape 1 : Build ──────────────────────────────────────────
FROM node:20-alpine AS builder

WORKDIR /app

# Copier les dépendances en premier (cache Docker)
COPY package.json ./
RUN npm install

# Copier le code source et compiler
COPY . .
ENV REACT_APP_API_URL=/api
RUN npm run build

# ── Étape 2 : Serveur Nginx ───────────────────────────────────
FROM nginx:alpine

# Supprimer la config Nginx par défaut
RUN rm -f /etc/nginx/conf.d/default.conf

# Copier la configuration personnalisée
COPY nginx.conf /etc/nginx/conf.d/app.conf

# Copier les fichiers compilés depuis l'étape builder
COPY --from=builder /app/build /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
