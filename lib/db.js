// lib/db.js
// Base de datos simple basada en un archivo JSON. No requiere instalar
// ni configurar ningun motor de base de datos: todo vive en data/db.json.
const fs = require("fs");
const path = require("path");

const DB_PATH = path.join(__dirname, "..", "data", "db.json");

const DEFAULT_DATA = {
  admins: [],
  categories: [
    { id: "pecho", nombre: "Pecho", icono: "💪" },
    { id: "espalda", nombre: "Espalda", icono: "🏋️" },
    { id: "piernas", nombre: "Piernas", icono: "🦵" },
    { id: "hombros", nombre: "Hombros", icono: "🤸" },
    { id: "brazos", nombre: "Brazos", icono: "💪" },
    { id: "abdomen", nombre: "Abdomen", icono: "🔥" },
    { id: "gluteos", nombre: "Glúteos", icono: "⚡" },
    { id: "cardio", nombre: "Cardio", icono: "🏃" }
  ],
  exercises: [],
  routines: []
};

function normalizeDb(data) {
  const normalized = {
    admins: Array.isArray(data.admins) ? data.admins : [],
    categories: Array.isArray(data.categories) ? data.categories : JSON.parse(JSON.stringify(DEFAULT_DATA.categories)),
    exercises: Array.isArray(data.exercises) ? data.exercises : [],
    routines: Array.isArray(data.routines)
      ? data.routines.map((routine) => ({
          ...routine,
          exerciseIds: Array.isArray(routine.exerciseIds) ? routine.exerciseIds : []
        }))
      : []
  };

  return normalized;
}

function ensureDbFile() {
  const dir = path.dirname(DB_PATH);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  if (!fs.existsSync(DB_PATH)) {
    fs.writeFileSync(DB_PATH, JSON.stringify(DEFAULT_DATA, null, 2));
  }
}

function readDb() {
  ensureDbFile();
  const raw = fs.readFileSync(DB_PATH, "utf-8");
  try {
    const parsed = JSON.parse(raw);
    const normalized = normalizeDb(parsed);

    if (JSON.stringify(parsed) !== JSON.stringify(normalized)) {
      fs.writeFileSync(DB_PATH, JSON.stringify(normalized, null, 2));
    }

    return normalized;
  } catch (e) {
    console.error("[db] Error leyendo data/db.json, se restaura por defecto:", e.message);
    fs.writeFileSync(DB_PATH, JSON.stringify(DEFAULT_DATA, null, 2));
    return JSON.parse(JSON.stringify(DEFAULT_DATA));
  }
}

function writeDb(data) {
  ensureDbFile();
  fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2));
}

function genId(prefix) {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

module.exports = { readDb, writeDb, genId };
