#  IMCCloud – Application de Calcul d'IMC

> Application Cloud full-stack pour le calcul de l'Indice de Masse Corporelle (IMC)  
> Réalisée dans le cadre du cours de Cloud Computing

---

##  Architecture Technique

```
┌─────────────────────────────────────────────────────────────┐
│                        INTERNET / BROWSER                   │
└────────────────────────┬────────────────────────────────────┘
                         │ HTTP :80
┌────────────────────────▼────────────────────────────────────┐
│              NGINX – Reverse Proxy (port 80)                │
│   Routes /api/* → Backend   │   Routes /* → Frontend        │
└────────────┬────────────────────────────┬───────────────────┘
             │                            │
┌────────────▼────────────┐  ┌────────────▼────────────────┐
│  Backend – Node.js      │  │  Frontend – React + Nginx   │
│  Express  (port 3001)   │  │  (fichiers statiques HTML)  │
│  API REST JSON          │  │                             │
└────────────┬────────────┘  └─────────────────────────────┘
             │ mysql2 (pool)
┌────────────▼────────────┐
│  MySQL 8.0 (port 3306)  │
│  Base : imc_db          │
│  Table: calculs_imc     │
└─────────────────────────┘
```

### Technologies utilisées

| Couche         | Technologie          | Rôle                              |
|---------------|----------------------|-----------------------------------|
| Frontend      | React 18 + CSS3      | Interface utilisateur SPA         |
| Backend       | Node.js 20 + Express | API REST JSON                     |
| Base de données | MySQL 8.0          | Stockage persistant des calculs   |
| Serveur web   | Nginx (Alpine)       | Reverse proxy + fichiers statiques|
| Conteneurisation | Docker + Compose | Orchestration multi-services      |
| Validation    | express-validator    | Validation côté serveur           |
| Sécurité      | Helmet, CORS, rate-limit | Protection HTTP               |

---

##  Structure du projet

```
imc-app/
├── docker-compose.yml          # Orchestration de tous les services
├── README.md                   # Ce fichier
│
├── mysql-init/
│   └── init.sql                # Script SQL (création table + données demo)
│
├── nginx/
│   └── default.conf            # Config du reverse proxy
│
├── backend/                    # API Node.js/Express
│   ├── Dockerfile
│   ├── .env                    # Variables d'environnement
│   ├── package.json
│   └── server.js               # Code principal de l'API
│
└── frontend/                   # Application React
    ├── Dockerfile              # Build multi-étapes
    ├── nginx.conf              # Config Nginx pour le SPA
    ├── package.json
    └── src/
        ├── index.js            # Point d'entrée React
        ├── App.jsx             # Composants (Form, Result, History, Stats)
        └── App.css             # Styles CSS
```

---

##  Installation et démarrage

### Prérequis

- [Docker](https://docs.docker.com/get-docker/) ≥ 24.0
- [Docker Compose](https://docs.docker.com/compose/install/) ≥ 2.20
- Ports 80 et 3306 disponibles sur la machine hôte

### Démarrage rapide

```bash
# 1. Cloner ou décompresser le projet
cd imc-app

# 2. Construire et démarrer tous les services
docker compose up --build

# 3. Ouvrir l'application dans le navigateur
#    http://localhost
```

>  Le premier démarrage peut prendre 2–4 minutes (téléchargement des images Docker + build React).

### Commandes utiles

```bash
# Démarrage en arrière-plan
docker compose up --build -d

# Voir les logs en temps réel
docker compose logs -f

# Logs d'un service spécifique
docker compose logs -f backend

# Arrêter les services (données conservées)
docker compose down

# Arrêter ET supprimer les données MySQL
docker compose down -v

# Redémarrer un seul service
docker compose restart backend
```

---

##  Points d'accès

| URL                              | Description                          |
|----------------------------------|--------------------------------------|
| `http://localhost/`              | Application web principale           |
| `http://localhost/api/health`    | État du serveur et de la DB          |
| `http://localhost/api/imc`       | POST – Calculer et sauvegarder un IMC|
| `http://localhost/api/imc/history`| GET – 50 derniers calculs           |
| `http://localhost/api/imc/stats` | GET – Statistiques globales          |
| `localhost:3306`                 | MySQL direct (outil DB externe)      |

---

##  Documentation de l'API REST

### `POST /api/imc` – Calculer un IMC

**Corps de la requête :**
```json
{
  "prenom"   : "Alice",
  "age"      : 28,
  "genre"    : "femme",
  "poids_kg" : 62.0,
  "taille_cm": 165.0
}
```

**Réponse (201 Created) :**
```json
{
  "success"    : true,
  "id"         : 4,
  "prenom"     : "Alice",
  "imc"        : 22.77,
  "categorie"  : "Poids normal",
  "risque"     : "Faible",
  "date_calcul": "2026-05-23T12:34:56.789Z"
}
```

### `GET /api/imc/history` – Historique

```json
{
  "success": true,
  "count"  : 3,
  "data"   : [ { "id": 1, "prenom": "Alice", "imc": 22.77, ... } ]
}
```

### `GET /api/imc/stats` – Statistiques

```json
{
  "success": true,
  "global" : { "total_calculs": 10, "imc_moyen": 24.5, "imc_min": 17.96, "imc_max": 35.2 },
  "par_categorie": [ { "categorie": "Poids normal", "nombre": 5 } ]
}
```

---

##  Formule IMC et catégories OMS

```
IMC = Poids (kg) ÷ (Taille (m))²
```

| IMC          | Catégorie              | Risque santé |
|-------------|------------------------|--------------|
| < 16.0       | Dénutrition sévère     | Très élevé   |
| 16.0 – 16.9  | Dénutrition modérée    | Élevé        |
| 17.0 – 18.4  | Dénutrition légère     | Modéré       |
| 18.5 – 24.9  | **Poids normal**       | Faible     |
| 25.0 – 29.9  | Surpoids               | Modéré       |
| 30.0 – 34.9  | Obésité modérée (I)    | Élevé        |
| 35.0 – 39.9  | Obésité sévère (II)    | Très élevé   |
| ≥ 40.0       | Obésité morbide (III)  | Extrême      |

*Source : Organisation Mondiale de la Santé (OMS)*

---

## 🗄️ Schéma de la base de données

```sql
TABLE calculs_imc (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  prenom      VARCHAR(100)   -- Prénom de la personne
  age         INT            -- Âge en années
  genre       ENUM(homme, femme, autre)
  poids_kg    DECIMAL(5,2)   -- Poids en kg
  taille_cm   DECIMAL(5,1)   -- Taille en cm
  imc         DECIMAL(5,2)   -- Valeur IMC calculée
  categorie   VARCHAR(50)    -- Catégorie OMS
  date_calcul DATETIME       -- Horodatage automatique
  ip_client   VARCHAR(45)    -- IP du client
)
```

---

##  Sécurité implémentée

- **Helmet** – Headers HTTP sécurisés (XSS, CSRF, clickjacking)
- **CORS** – Origines autorisées configurables
- **Rate limiting** – Max 100 req/15 min par IP
- **Validation** – Toutes les entrées sont validées côté serveur
- **Pool MySQL** – Pas de concaténation SQL (requêtes préparées)
- **Variables d'env** – Secrets jamais dans le code source

---

##  Avertissement médical

Cette application est un **outil informatif uniquement**.  
L'IMC est un indicateur statistique qui ne tient pas compte de la composition corporelle, de la musculature, ni des facteurs ethniques. Consultez toujours un professionnel de santé pour un avis médical.
