# ============================================================
# Dockerfile – Backend Node.js/Express
# Image de base légère : node:20-alpine
# ============================================================

FROM node:20-alpine

# Métadonnées
LABEL maintainer="IMC App"
LABEL description="API REST Node.js pour le calcul d'IMC"

# Répertoire de travail dans le conteneur
WORKDIR /app

# Copier les fichiers de dépendances en premier
# (optimise le cache Docker : ne réinstalle que si package.json change)
COPY package.json package-lock.json* ./

# Installer les dépendances de production uniquement
RUN npm install --omit=dev

# Copier le reste du code source
COPY . .

# Exposer le port de l'API
EXPOSE 3001

# Commande de démarrage
CMD ["node", "server.js"]
