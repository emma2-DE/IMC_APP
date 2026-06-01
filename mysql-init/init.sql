-- ============================================================
-- Script d'initialisation de la base de données IMC
-- ============================================================

-- FIX: forcer l'encodage UTF-8 du client pour l'import (sinon les
-- accents des données de démo sont stockés en mojibake — ex. « DÃ©nutrition »).
SET NAMES utf8mb4;

CREATE DATABASE IF NOT EXISTS imc_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE imc_db;

CREATE TABLE IF NOT EXISTS calculs_imc (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  prenom        VARCHAR(100)   NOT NULL,
  age           INT            NOT NULL,
  genre         ENUM('homme','femme','autre') NOT NULL,
  poids_kg      DECIMAL(5,2)   NOT NULL,
  taille_cm     DECIMAL(5,1)   NOT NULL,
  imc           DECIMAL(5,2)   NOT NULL,
  categorie     VARCHAR(50)    NOT NULL,
  date_calcul   DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ip_client     VARCHAR(45)
) ENGINE=InnoDB;

CREATE INDEX idx_date ON calculs_imc(date_calcul);

-- FIX: catégorie corrigée pour correspondre au backend ('Dénutrition légère' au lieu de 'Insuffisance pondérale')
INSERT INTO calculs_imc (prenom, age, genre, poids_kg, taille_cm, imc, categorie, ip_client)
VALUES
  ('Alice',  28, 'femme', 62.0, 165.0, 22.77, 'Poids normal',       '127.0.0.1'),
  ('Bob',    45, 'homme', 95.0, 178.0, 29.97, 'Surpoids',           '127.0.0.1'),
  ('Carlos', 33, 'homme', 55.0, 175.0, 17.96, 'Dénutrition légère', '127.0.0.1');
