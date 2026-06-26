// routes/public.js
const express = require("express");
const path = require("path");
const fs = require("fs");
const { readDb } = require("../lib/db");

const router = express.Router();

router.get("/", (req, res) => {
  const db = readDb();
  const counts = {};
  db.exercises.forEach((e) => {
    counts[e.categoryId] = (counts[e.categoryId] || 0) + 1;
  });
  res.render("public/home", {
    gymName: process.env.GYM_NAME || "Mi Gimnasio",
    categories: db.categories,
    counts,
    routineCount: db.routines.length
  });
});

router.get("/rutinas", (req, res) => {
  const db = readDb();
  const routines = db.routines.map((routine) => ({
    ...routine,
    exerciseCount: (routine.exerciseIds || []).length
  }));

  res.render("public/routines", {
    gymName: process.env.GYM_NAME || "Mi Gimnasio",
    routines
  });
});

router.get("/rutinas/:id", (req, res) => {
  const db = readDb();
  const routine = db.routines.find((item) => item.id === req.params.id);

  if (!routine) {
    return res.status(404).render("public/not-found", {
      gymName: process.env.GYM_NAME || "Mi Gimnasio",
      mensaje: "Esa rutina no existe."
    });
  }

  const exercisesById = new Map(db.exercises.map((exercise) => [exercise.id, exercise]));
  const categoriesById = new Map(db.categories.map((category) => [category.id, category]));
  const exercises = (routine.exerciseIds || [])
    .map((exerciseId) => exercisesById.get(exerciseId))
    .filter(Boolean)
    .map((exercise) => ({
      ...exercise,
      categoria: categoriesById.get(exercise.categoryId) || null
    }));

  res.render("public/routine", {
    gymName: process.env.GYM_NAME || "Mi Gimnasio",
    routine,
    exercises
  });
});

router.get("/categoria/:id", (req, res) => {
  const db = readDb();
  const categoria = db.categories.find((c) => c.id === req.params.id);
  if (!categoria) {
    return res.status(404).render("public/not-found", {
      gymName: process.env.GYM_NAME || "Mi Gimnasio",
      mensaje: "Esa categoría no existe."
    });
  }
  const ejercicios = db.exercises.filter((e) => e.categoryId === categoria.id);
  res.render("public/category", {
    gymName: process.env.GYM_NAME || "Mi Gimnasio",
    categoria,
    ejercicios
  });
});

router.get("/ejercicio/:id", (req, res) => {
  const db = readDb();
  const ejercicio = db.exercises.find((e) => e.id === req.params.id);
  if (!ejercicio) {
    return res.status(404).render("public/not-found", {
      gymName: process.env.GYM_NAME || "Mi Gimnasio",
      mensaje: "Ese ejercicio no existe."
    });
  }
  const categoria = db.categories.find((c) => c.id === ejercicio.categoryId);
  const relatedRoutines = db.routines.filter((routine) =>
    Array.isArray(routine.exerciseIds) && routine.exerciseIds.includes(ejercicio.id)
  );
  res.render("public/exercise", {
    gymName: process.env.GYM_NAME || "Mi Gimnasio",
    ejercicio,
    categoria,
    relatedRoutines
  });
});

// ---------- Chat Mirha (página dedicada) ----------
router.get("/chat", (req, res) => {
  res.render("public/chat", {
    gymName: process.env.GYM_NAME || "Mi Gimnasio"
  });
});

// ---------- Chatbot API ----------
router.post("/api/chat", (req, res) => {
  const mensaje = (req.body.mensaje || "").toLowerCase().trim();
  if (!mensaje) return res.json({ respuesta: "Escribe tu pregunta y te ayudo 😊" });

  let reglas = [];
  try {
    const raw = fs.readFileSync(path.join(__dirname, "../data/chatbot.json"), "utf-8");
    reglas = JSON.parse(raw);
  } catch {
    return res.json({ respuesta: "El asistente no está disponible en este momento." });
  }

  for (const regla of reglas) {
    if ((regla.palabras || []).some((p) => mensaje.includes(p.toLowerCase()))) {
      return res.json({ respuesta: regla.respuesta });
    }
  }

  res.json({
    respuesta: "No tengo información sobre eso aún 🤔 Para más detalles, pregunta en recepción o llámanos directamente."
  });
});

module.exports = router;
