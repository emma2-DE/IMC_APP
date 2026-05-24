/**
 * ============================================================
 * server.js – Point d'entrée de l'API REST IMC
 * ============================================================
 * Framework  : Express.js (Node.js)
 * Base de données : MySQL (via mysql2)
 * Port       : 3001 (configurable via .env)
 *
 * Routes disponibles :
 *   POST /api/imc          → Calculer et sauvegarder un IMC
 *   GET  /api/imc/history  → Récupérer l'historique (50 derniers)
 *   GET  /api/imc/stats    → Statistiques globales
 *   GET  /api/health       → Vérification de l'état du serveur
 * ============================================================
 */

'use strict';

require('dotenv').config();

const express      = require('express');
const cors         = require('cors');
const helmet       = require('helmet');
const morgan       = require('morgan');
const rateLimit    = require('express-rate-limit');
const { body, validationResult } = require('express-validator');
const mysql        = require('mysql2/promise');

const app  = express();
const PORT = process.env.PORT || 3001;

// ─── Connexion à la base de données ─────────────────────────
/**
 * Pool de connexions MySQL.
 * Un pool est préférable à une connexion unique car il gère
 * automatiquement la reconnexion et la concurrence.
 */
const pool = mysql.createPool({
  host              : process.env.DB_HOST     || 'localhost',
  port              : Number(process.env.DB_PORT) || 3306,
  user              : process.env.DB_USER     || 'root',
  password          : process.env.DB_PASSWORD || '',
  database          : process.env.DB_NAME     || 'imc_db',
  waitForConnections: true,
  connectionLimit   : 10,        // Max 10 connexions simultanées
  queueLimit        : 0,
  connectTimeout    : 10000,     // 10 s
});

// ─── Middlewares globaux ─────────────────────────────────────

// Sécurité HTTP (headers)
app.use(helmet({ contentSecurityPolicy: false }));

// Journalisation des requêtes HTTP
app.use(morgan('combined'));

// Parsing JSON
app.use(express.json());

// CORS – autorise les origines listées dans .env
const allowedOrigins = (process.env.ALLOWED_ORIGINS || '')
  .split(',')
  .map(o => o.trim())
  .filter(Boolean);

app.use(cors({
  origin : (origin, callback) => {
    // Autoriser les requêtes sans origin (ex: Postman, curl)
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error(`Origine CORS refusée : ${origin}`));
    }
  },
  methods : ['GET', 'POST'],
}));

// Limitation du débit : max 100 requêtes / 15 min par IP
const limiter = rateLimit({
  windowMs : 15 * 60 * 1000,
  max      : 100,
  message  : { success: false, error: 'Trop de requêtes. Réessayez dans 15 min.' },
});
app.use('/api/', limiter);

// ─── Utilitaire IMC ─────────────────────────────────────────

/**
 * Calcule l'IMC et retourne la catégorie OMS associée.
 *
 * Formule : IMC = poids(kg) / (taille(m))²
 *
 * Catégories OMS :
 *  < 16.0  → Dénutrition sévère
 *  16-16.9 → Dénutrition modérée
 *  17-18.4 → Dénutrition légère
 *  18.5-24.9 → Poids normal
 *  25-29.9 → Surpoids
 *  30-34.9 → Obésité modérée (Classe I)
 *  35-39.9 → Obésité sévère  (Classe II)
 *  ≥ 40    → Obésité morbide  (Classe III)
 *
 * @param {number} poids_kg  Poids en kilogrammes
 * @param {number} taille_cm Taille en centimètres
 * @returns {{ imc: number, categorie: string, risque: string }}
 */
function calculerIMC(poids_kg, taille_cm) {
  const tailleM = taille_cm / 100;
  const imc     = poids_kg / (tailleM * tailleM);
  const imcArrondi = Math.round(imc * 100) / 100;

  let categorie, risque;

  if      (imc < 16.0)  { categorie = 'Dénutrition sévère';       risque = 'Très élevé'; }
  else if (imc < 17.0)  { categorie = 'Dénutrition modérée';      risque = 'Élevé';      }
  else if (imc < 18.5)  { categorie = 'Dénutrition légère';       risque = 'Modéré';     }
  else if (imc < 25.0)  { categorie = 'Poids normal';             risque = 'Faible';     }
  else if (imc < 30.0)  { categorie = 'Surpoids';                 risque = 'Modéré';     }
  else if (imc < 35.0)  { categorie = 'Obésité modérée';          risque = 'Élevé';      }
  else if (imc < 40.0)  { categorie = 'Obésité sévère';           risque = 'Très élevé'; }
  else                  { categorie = 'Obésité morbide';           risque = 'Extrême';    }

  return { imc: imcArrondi, categorie, risque };
}

// ─── Routes ─────────────────────────────────────────────────

/**
 * GET /api/health
 * Retourne l'état du serveur et de la connexion DB.
 * Utilisé par Docker healthcheck et les outils de monitoring.
 */
app.get('/api/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ success: true, status: 'OK', db: 'connectée', timestamp: new Date() });
  } catch (err) {
    res.status(503).json({ success: false, status: 'DB inaccessible', error: err.message });
  }
});

/**
 * POST /api/imc
 * Calcule l'IMC, le sauvegarde en DB et retourne le résultat.
 *
 * Corps attendu (JSON) :
 *  {
 *    "prenom"   : "Alice",
 *    "age"      : 28,
 *    "genre"    : "femme",
 *    "poids_kg" : 62.0,
 *    "taille_cm": 165.0
 *  }
 */
app.post('/api/imc', [
  body('prenom')
    .trim()
    .notEmpty()   .withMessage('Le prénom est requis')
    .isLength({ max: 100 }).withMessage('Prénom trop long (max 100 caractères)'),
  body('age')
    .isInt({ min: 1, max: 120 }).withMessage('Âge invalide (1-120)'),
  body('genre')
    .isIn(['homme', 'femme', 'autre']).withMessage('Genre invalide'),
  body('poids_kg')
    .isFloat({ min: 1, max: 500 }).withMessage('Poids invalide (1-500 kg)'),
  body('taille_cm')
    .isFloat({ min: 50, max: 300 }).withMessage('Taille invalide (50-300 cm)'),
], async (req, res) => {
  // Validation des entrées
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }

  const { prenom, age, genre, poids_kg, taille_cm } = req.body;

  // Calcul IMC
  const { imc, categorie, risque } = calculerIMC(
    parseFloat(poids_kg),
    parseFloat(taille_cm)
  );

  // Adresse IP du client
  const ip = req.headers['x-forwarded-for']?.split(',')[0] || req.socket.remoteAddress || null;

  try {
    // Insertion en base de données
    const [result] = await pool.execute(
      `INSERT INTO calculs_imc
         (prenom, age, genre, poids_kg, taille_cm, imc, categorie, ip_client)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [prenom, age, genre, poids_kg, taille_cm, imc, categorie, ip]
    );

    res.status(201).json({
      success     : true,
      id          : result.insertId,
      prenom,
      age,
      genre,
      poids_kg    : parseFloat(poids_kg),
      taille_cm   : parseFloat(taille_cm),
      imc,
      categorie,
      risque,
      date_calcul : new Date(),
    });
  } catch (err) {
    console.error('[DB Error]', err);
    res.status(500).json({ success: false, error: 'Erreur serveur lors de la sauvegarde.' });
  }
});

/**
 * GET /api/imc/history
 * Retourne les 50 derniers calculs IMC (tri décroissant par date).
 */
app.get('/api/imc/history', async (_req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT id, prenom, age, genre, poids_kg, taille_cm, imc, categorie, date_calcul
       FROM calculs_imc
       ORDER BY date_calcul DESC
       LIMIT 50`
    );
    res.json({ success: true, count: rows.length, data: rows });
  } catch (err) {
    console.error('[DB Error]', err);
    res.status(500).json({ success: false, error: 'Impossible de récupérer l\'historique.' });
  }
});

/**
 * GET /api/imc/stats
 * Retourne des statistiques agrégées sur les calculs effectués.
 */
app.get('/api/imc/stats', async (_req, res) => {
  try {
    const [[global]] = await pool.query(
      `SELECT
         COUNT(*)          AS total_calculs,
         ROUND(AVG(imc),2) AS imc_moyen,
         ROUND(MIN(imc),2) AS imc_min,
         ROUND(MAX(imc),2) AS imc_max
       FROM calculs_imc`
    );
    const [parCategorie] = await pool.query(
      `SELECT categorie, COUNT(*) AS nombre
       FROM calculs_imc
       GROUP BY categorie
       ORDER BY nombre DESC`
    );
    res.json({ success: true, global, par_categorie: parCategorie });
  } catch (err) {
    console.error('[DB Error]', err);
    res.status(500).json({ success: false, error: 'Impossible de récupérer les statistiques.' });
  }
});

// ─── Gestion des routes inconnues ───────────────────────────
app.use((_req, res) => {
  res.status(404).json({ success: false, error: 'Route introuvable.' });
});

// ─── Démarrage du serveur ────────────────────────────────────
app.listen(PORT, () => {
  console.log(`✅ Serveur IMC démarré sur le port ${PORT}`);
  console.log(`   ENV  : ${process.env.NODE_ENV}`);
  console.log(`   DB   : ${process.env.DB_HOST}:${process.env.DB_PORT}/${process.env.DB_NAME}`);
});

module.exports = app;
