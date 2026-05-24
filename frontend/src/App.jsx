/**
 * App.jsx – Composant principal de l'application IMC
 *
 * Architecture des composants :
 *   App
 *   ├── Header         – Barre de navigation
 *   ├── IMCForm        – Formulaire de saisie
 *   ├── IMCResult      – Résultat et jauge visuelle
 *   ├── IMCHistory     – Tableau historique (depuis DB)
 *   └── IMCStats       – Statistiques globales
 */

import { useState, useEffect } from "react";
import "./App.css";

// ─── Configuration de l'API ──────────────────────────────────
const API_BASE = process.env.REACT_APP_API_URL || "/api";

// ─── Données des catégories IMC ─────────────────────────────
const CATEGORIES_IMC = [
  { min: 0,    max: 16,   label: "Dénutrition sévère",  couleur: "#1e3a5f", emoji: "⚠️" },
  { min: 16,   max: 17,   label: "Dénutrition modérée", couleur: "#2563eb", emoji: "📉" },
  { min: 17,   max: 18.5, label: "Dénutrition légère",  couleur: "#60a5fa", emoji: "↙️" },
  { min: 18.5, max: 25,   label: "Poids normal",         couleur: "#16a34a", emoji: "✅" },
  { min: 25,   max: 30,   label: "Surpoids",             couleur: "#f59e0b", emoji: "⚡" },
  { min: 30,   max: 35,   label: "Obésité modérée",      couleur: "#f97316", emoji: "🔶" },
  { min: 35,   max: 40,   label: "Obésité sévère",       couleur: "#dc2626", emoji: "🔴" },
  { min: 40,   max: 100,  label: "Obésité morbide",      couleur: "#7f1d1d", emoji: "🚨" },
];

/** Retourne la couleur d'une valeur IMC */
function getCouleurIMC(imc) {
  const cat = CATEGORIES_IMC.find(c => imc >= c.min && imc < c.max);
  return cat ? cat.couleur : "#6b7280";
}

// ─── Composant : Header ──────────────────────────────────────
function Header({ onglet, setOnglet }) {
  return (
    <header className="header">
      <div className="header-inner">
        <div className="logo">
          <span className="logo-icon">⚖️</span>
          <span className="logo-text">IMC<span className="logo-accent">Cloud</span></span>
        </div>
        <nav className="nav">
          {[
            { id: "calcul",     label: "Calculer" },
            { id: "historique", label: "Historique" },
            { id: "stats",      label: "Statistiques" },
          ].map(item => (
            <button
              key={item.id}
              className={`nav-btn ${onglet === item.id ? "active" : ""}`}
              onClick={() => setOnglet(item.id)}
            >
              {item.label}
            </button>
          ))}
        </nav>
      </div>
    </header>
  );
}

// ─── Composant : Formulaire IMC ──────────────────────────────
function IMCForm({ onResultat }) {
  const [form, setForm] = useState({
    prenom: "", age: "", genre: "homme", poids_kg: "", taille_cm: "",
  });
  const [loading, setLoading] = useState(false);
  const [erreur, setErreur]   = useState(null);

  /** Met à jour un champ du formulaire */
  const handleChange = (e) => {
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  /** Soumet le formulaire à l'API */
  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErreur(null);

    try {
      const response = await fetch(`${API_BASE}/imc`, {
        method : "POST",
        headers: { "Content-Type": "application/json" },
        body   : JSON.stringify({
          ...form,
          age      : Number(form.age),
          poids_kg : parseFloat(form.poids_kg),
          taille_cm: parseFloat(form.taille_cm),
        }),
      });

      const data = await response.json();

      if (!data.success) {
        const msg = data.errors
          ? data.errors.map(e => e.msg).join(" | ")
          : data.error || "Erreur inconnue";
        throw new Error(msg);
      }

      onResultat(data);
    } catch (err) {
      setErreur(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card form-card">
      <h2 className="card-title">Calcul de l'IMC</h2>
      <p className="card-subtitle">
        Renseignez vos informations pour obtenir votre indice de masse corporelle.
      </p>

      {erreur && <div className="alert alert-error">{erreur}</div>}

      <form onSubmit={handleSubmit} className="form">
        {/* Prénom */}
        <div className="form-group">
          <label htmlFor="prenom">Prénom</label>
          <input
            id="prenom" name="prenom" type="text"
            placeholder="Ex : Alice"
            value={form.prenom} onChange={handleChange} required
          />
        </div>

        {/* Âge + Genre */}
        <div className="form-row">
          <div className="form-group">
            <label htmlFor="age">Âge (ans)</label>
            <input
              id="age" name="age" type="number"
              placeholder="28" min="1" max="120"
              value={form.age} onChange={handleChange} required
            />
          </div>
          <div className="form-group">
            <label htmlFor="genre">Genre</label>
            <select id="genre" name="genre" value={form.genre} onChange={handleChange}>
              <option value="homme">Homme</option>
              <option value="femme">Femme</option>
              <option value="autre">Autre</option>
            </select>
          </div>
        </div>

        {/* Poids + Taille */}
        <div className="form-row">
          <div className="form-group">
            <label htmlFor="poids_kg">Poids (kg)</label>
            <input
              id="poids_kg" name="poids_kg" type="number"
              placeholder="62.0" step="0.1" min="1" max="500"
              value={form.poids_kg} onChange={handleChange} required
            />
          </div>
          <div className="form-group">
            <label htmlFor="taille_cm">Taille (cm)</label>
            <input
              id="taille_cm" name="taille_cm" type="number"
              placeholder="165" step="0.5" min="50" max="300"
              value={form.taille_cm} onChange={handleChange} required
            />
          </div>
        </div>

        <button type="submit" className="btn-primary" disabled={loading}>
          {loading ? "Calcul en cours…" : "Calculer mon IMC"}
        </button>
      </form>
    </div>
  );
}

// ─── Composant : Résultat IMC ────────────────────────────────
function IMCResult({ resultat }) {
  if (!resultat) return null;

  const { prenom, imc, categorie, risque, poids_kg, taille_cm } = resultat;
  const couleur = getCouleurIMC(imc);

  // Position de l'aiguille sur la jauge (IMC 15 → 45)
  const pct = Math.min(Math.max(((imc - 15) / 30) * 100, 0), 100);

  return (
    <div className="card result-card" style={{ borderColor: couleur }}>
      <h2 className="card-title">
        Résultat de {prenom}
      </h2>

      {/* Valeur IMC principale */}
      <div className="imc-value" style={{ color: couleur }}>
        {imc.toFixed(1)}
      </div>
      <div className="imc-unit">kg/m²</div>

      {/* Jauge visuelle */}
      <div className="gauge-container">
        <div className="gauge-bar">
          <div className="gauge-fill" style={{ width: `${pct}%`, background: couleur }} />
          <div className="gauge-needle" style={{ left: `${pct}%` }} />
        </div>
        <div className="gauge-labels">
          <span>Insuffisant</span><span>Normal</span><span>Surpoids</span><span>Obésité</span>
        </div>
      </div>

      {/* Badge catégorie */}
      <div className="badge" style={{ background: couleur }}>
        {categorie}
      </div>

      {/* Détails */}
      <div className="result-details">
        <div className="detail-item">
          <span className="detail-label">Risque santé</span>
          <span className="detail-value">{risque}</span>
        </div>
        <div className="detail-item">
          <span className="detail-label">Poids</span>
          <span className="detail-value">{poids_kg} kg</span>
        </div>
        <div className="detail-item">
          <span className="detail-label">Taille</span>
          <span className="detail-value">{taille_cm} cm</span>
        </div>
      </div>

      {/* Tableau de référence OMS */}
      <details className="reference-table">
        <summary>Tableau de référence OMS</summary>
        <table>
          <thead>
            <tr><th>IMC</th><th>Catégorie</th></tr>
          </thead>
          <tbody>
            {CATEGORIES_IMC.map(c => (
              <tr key={c.label} style={{ background: imc >= c.min && imc < c.max ? c.couleur + "22" : "transparent" }}>
                <td>{c.min} – {c.max === 100 ? "+" : c.max}</td>
                <td>{c.emoji} {c.label}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>

      <p className="disclaimer">
        ⚠️ Cet outil est informatif. Consultez un professionnel de santé pour un avis médical.
      </p>
    </div>
  );
}

// ─── Composant : Historique ──────────────────────────────────
function IMCHistory() {
  const [historique, setHistorique] = useState([]);
  const [loading, setLoading]       = useState(true);
  const [erreur, setErreur]         = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const res  = await fetch(`${API_BASE}/imc/history`);
        const data = await res.json();
        if (!data.success) throw new Error(data.error);
        setHistorique(data.data);
      } catch (err) {
        setErreur(err.message);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) return <div className="loading">Chargement de l'historique…</div>;
  if (erreur)  return <div className="alert alert-error">{erreur}</div>;

  return (
    <div className="card">
      <h2 className="card-title">Historique des calculs</h2>
      <p className="card-subtitle">{historique.length} calcul(s) enregistré(s)</p>
      <div className="table-wrapper">
        <table className="data-table">
          <thead>
            <tr>
              <th>#</th><th>Prénom</th><th>Âge</th><th>Genre</th>
              <th>Poids</th><th>Taille</th><th>IMC</th><th>Catégorie</th><th>Date</th>
            </tr>
          </thead>
          <tbody>
            {historique.map(row => (
              <tr key={row.id}>
                <td>{row.id}</td>
                <td>{row.prenom}</td>
                <td>{row.age}</td>
                <td>{row.genre}</td>
                <td>{row.poids_kg} kg</td>
                <td>{row.taille_cm} cm</td>
                <td style={{ color: getCouleurIMC(row.imc), fontWeight: 700 }}>
                  {Number(row.imc).toFixed(1)}
                </td>
                <td>
                  <span className="badge-small" style={{ background: getCouleurIMC(row.imc) }}>
                    {row.categorie}
                  </span>
                </td>
                <td>{new Date(row.date_calcul).toLocaleString("fr-CA")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ─── Composant : Statistiques ────────────────────────────────
function IMCStats() {
  const [stats, setStats]   = useState(null);
  const [loading, setLoading] = useState(true);
  const [erreur, setErreur]   = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const res  = await fetch(`${API_BASE}/imc/stats`);
        const data = await res.json();
        if (!data.success) throw new Error(data.error);
        setStats(data);
      } catch (err) {
        setErreur(err.message);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) return <div className="loading">Chargement des statistiques…</div>;
  if (erreur)  return <div className="alert alert-error">{erreur}</div>;

  const { global: g, par_categorie } = stats;
  const max = Math.max(...par_categorie.map(c => c.nombre));

  return (
    <div className="card">
      <h2 className="card-title">Statistiques globales</h2>

      <div className="stats-grid">
        <div className="stat-box">
          <div className="stat-number">{g.total_calculs}</div>
          <div className="stat-label">Calculs totaux</div>
        </div>
        <div className="stat-box">
          <div className="stat-number" style={{ color: getCouleurIMC(g.imc_moyen) }}>
            {g.imc_moyen}
          </div>
          <div className="stat-label">IMC moyen</div>
        </div>
        <div className="stat-box">
          <div className="stat-number">{g.imc_min}</div>
          <div className="stat-label">IMC minimum</div>
        </div>
        <div className="stat-box">
          <div className="stat-number">{g.imc_max}</div>
          <div className="stat-label">IMC maximum</div>
        </div>
      </div>

      <h3 className="section-subtitle">Distribution par catégorie</h3>
      <div className="bar-chart">
        {par_categorie.map(c => (
          <div key={c.categorie} className="bar-item">
            <div className="bar-label">{c.categorie}</div>
            <div className="bar-track">
              <div
                className="bar-fill"
                style={{
                  width     : `${(c.nombre / max) * 100}%`,
                  background: getCouleurIMC(
                    CATEGORIES_IMC.find(cat => cat.label === c.categorie)?.min + 0.1 || 22
                  ),
                }}
              />
            </div>
            <div className="bar-count">{c.nombre}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Composant racine ────────────────────────────────────────
export default function App() {
  const [onglet,   setOnglet]   = useState("calcul");
  const [resultat, setResultat] = useState(null);

  const handleResultat = (data) => {
    setResultat(data);
  };

  return (
    <div className="app">
      <Header onglet={onglet} setOnglet={setOnglet} />

      <main className="main">
        {onglet === "calcul" && (
          <div className="calcul-layout">
            <IMCForm onResultat={handleResultat} />
            <IMCResult resultat={resultat} />
          </div>
        )}
        {onglet === "historique" && <IMCHistory />}
        {onglet === "stats"      && <IMCStats />}
      </main>

      <footer className="footer">
        <p>
          IMCCloud · Node.js + React + MySQL + Docker ·{" "}
          <a href={`${API_BASE}/health`} target="_blank" rel="noreferrer">
            API Health
          </a>
        </p>
      </footer>
    </div>
  );
}
