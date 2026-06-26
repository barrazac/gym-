// routes/admin.js
const express = require("express");
const QRCode = require("qrcode");
const bcrypt = require("bcryptjs");
const { readDb, writeDb, genId } = require("../lib/db");
const { upload, mediaType } = require("../lib/upload");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();
router.use(requireAuth);

function buildExerciseGroups(db) {
  return db.categories
    .map((category) => ({
      ...category,
      exercises: db.exercises.filter((exercise) => exercise.categoryId === category.id)
    }))
    .filter((group) => group.exercises.length > 0);
}

function normalizeExerciseIds(value) {
  if (Array.isArray(value)) return value.filter(Boolean);
  if (typeof value === "string" && value.trim()) return [value];
  return [];
}

// ---------- Dashboard ----------
router.get("/", (req, res) => {
  const db = readDb();
  const exerciseCountByCategory = {};
  db.exercises.forEach((e) => {
    exerciseCountByCategory[e.categoryId] = (exerciseCountByCategory[e.categoryId] || 0) + 1;
  });
  res.render("admin/dashboard", {
    gymName: process.env.GYM_NAME || "Mi Gimnasio",
    username: req.session.username,
    categories: db.categories,
    exercises: db.exercises,
    exerciseCountByCategory,
    routines: db.routines,
    error: req.query.error || null
  });
});

// ---------- Categorías ----------
router.post("/categorias", (req, res) => {
  const { nombre, icono } = req.body;
  if (!nombre || !nombre.trim()) {
    return res.redirect("/admin");
  }
  const db = readDb();
  const id = nombre
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "") || genId("cat");

  const finalId = db.categories.some((c) => c.id === id) ? `${id}-${genId("x")}` : id;

  db.categories.push({
    id: finalId,
    nombre: nombre.trim(),
    icono: (icono || "🏋️").trim()
  });
  writeDb(db);
  res.redirect("/admin");
});

router.post("/categorias/:id/eliminar", (req, res) => {
  const db = readDb();
  const tieneEjercicios = db.exercises.some((e) => e.categoryId === req.params.id);
  if (tieneEjercicios) {
    return res.redirect("/admin?error=categoria-con-ejercicios");
  }
  db.categories = db.categories.filter((c) => c.id !== req.params.id);
  writeDb(db);
  res.redirect("/admin");
});

// ---------- Detalle de Categoría ----------
router.get("/categorias/:id", (req, res) => {
  const db = readDb();
  const categoria = db.categories.find((c) => c.id === req.params.id);
  if (!categoria) return res.redirect("/admin");
  const exercises = db.exercises.filter((e) => e.categoryId === categoria.id);
  res.render("admin/category-detail", {
    gymName: process.env.GYM_NAME || "Mi Gimnasio",
    username: req.session.username,
    categoria,
    exercises
  });
});

// ---------- Ejercicios ----------
router.get("/ejercicios/nuevo", (req, res) => {
  const db = readDb();
  const { categoryId } = req.query;
  const preferredCategory = categoryId
    ? db.categories.find((c) => c.id === categoryId) || null
    : null;
  if (categoryId && !preferredCategory) return res.redirect("/admin");
  res.render("admin/exercise-form", {
    gymName: process.env.GYM_NAME || "Mi Gimnasio",
    username: req.session.username,
    categories: db.categories,
    ejercicio: null,
    preferredCategory,
    error: null
  });
});

router.post("/ejercicios", upload.array("archivos", 10), (req, res, next) => {
  try {
    const { nombre, categoryId, descripcion, videoUrl } = req.body;
    if (!nombre || !categoryId) {
      return res.status(400).send("Nombre y categoría son obligatorios.");
    }
    const db = readDb();
    const archivos = (req.files || []).map((f) => ({
      filename: f.filename,
      originalName: f.originalname,
      tipo: mediaType(f.mimetype)
    }));

    db.exercises.push({
      id: genId("ej"),
      nombre: nombre.trim(),
      categoryId,
      descripcion: (descripcion || "").trim(),
      videoUrl: (videoUrl || "").trim(),
      archivos,
      createdAt: new Date().toISOString()
    });
    writeDb(db);
    res.redirect(`/admin/categorias/${categoryId}`);
  } catch (err) {
    next(err);
  }
});

router.get("/ejercicios/:id/editar", (req, res) => {
  const db = readDb();
  const ejercicio = db.exercises.find((e) => e.id === req.params.id);
  if (!ejercicio) return res.redirect("/admin");
  const preferredCategory = db.categories.find((c) => c.id === ejercicio.categoryId) || null;
  res.render("admin/exercise-form", {
    gymName: process.env.GYM_NAME || "Mi Gimnasio",
    username: req.session.username,
    categories: db.categories,
    ejercicio,
    preferredCategory,
    error: null
  });
});

router.post("/ejercicios/:id/editar", upload.array("archivos", 10), (req, res, next) => {
  try {
    const db = readDb();
    const ejercicio = db.exercises.find((e) => e.id === req.params.id);
    if (!ejercicio) return res.redirect("/admin");

    const { nombre, categoryId, descripcion, videoUrl } = req.body;
    ejercicio.nombre = (nombre || ejercicio.nombre).trim();
    ejercicio.categoryId = categoryId || ejercicio.categoryId;
    ejercicio.descripcion = (descripcion || "").trim();
    ejercicio.videoUrl = (videoUrl || "").trim();

    const nuevosArchivos = (req.files || []).map((f) => ({
      filename: f.filename,
      originalName: f.originalname,
      tipo: mediaType(f.mimetype)
    }));
    ejercicio.archivos = [...(ejercicio.archivos || []), ...nuevosArchivos];

    writeDb(db);
    res.redirect(`/admin/categorias/${ejercicio.categoryId}`);
  } catch (err) {
    next(err);
  }
});

router.post("/ejercicios/:id/archivos/:filename/eliminar", (req, res) => {
  const db = readDb();
  const ejercicio = db.exercises.find((e) => e.id === req.params.id);
  if (ejercicio) {
    ejercicio.archivos = (ejercicio.archivos || []).filter(
      (a) => a.filename !== req.params.filename
    );
    writeDb(db);
  }
  res.redirect(`/admin/ejercicios/${req.params.id}/editar`);
});

router.post("/ejercicios/:id/eliminar", (req, res) => {
  const db = readDb();
  const ejercicio = db.exercises.find((e) => e.id === req.params.id);
  const categoryId = ejercicio ? ejercicio.categoryId : null;
  db.routines = db.routines.map((routine) => ({
    ...routine,
    exerciseIds: (routine.exerciseIds || []).filter((exerciseId) => exerciseId !== req.params.id)
  }));
  db.exercises = db.exercises.filter((e) => e.id !== req.params.id);
  writeDb(db);
  res.redirect(categoryId ? `/admin/categorias/${categoryId}` : "/admin");
});

// ---------- Rutinas ----------
router.get("/rutinas", (req, res) => {
  const db = readDb();
  res.render("admin/routines", {
    gymName: process.env.GYM_NAME || "Mi Gimnasio",
    username: req.session.username,
    routines: db.routines,
    exercises: db.exercises,
    categories: db.categories
  });
});

router.get("/rutinas/nueva", (req, res) => {
  const db = readDb();
  res.render("admin/routine-form", {
    gymName: process.env.GYM_NAME || "Mi Gimnasio",
    username: req.session.username,
    routine: null,
    exerciseGroups: buildExerciseGroups(db),
    error: null
  });
});

router.post("/rutinas", (req, res) => {
  const db = readDb();
  const exerciseIds = normalizeExerciseIds(req.body.exerciseIds);
  const { nombre, objetivo, descripcion, nivel, duracion } = req.body;

  if (!nombre || !nombre.trim()) {
    return res.status(400).render("admin/routine-form", {
      gymName: process.env.GYM_NAME || "Mi Gimnasio",
      username: req.session.username,
      routine: { ...req.body, exerciseIds },
      exerciseGroups: buildExerciseGroups(db),
      error: "El nombre de la rutina es obligatorio."
    });
  }

  db.routines.push({
    id: genId("rut"),
    nombre: nombre.trim(),
    objetivo: (objetivo || "").trim(),
    descripcion: (descripcion || "").trim(),
    nivel: (nivel || "").trim(),
    duracion: (duracion || "").trim(),
    exerciseIds,
    createdAt: new Date().toISOString()
  });
  writeDb(db);
  res.redirect("/admin/rutinas");
});

router.get("/rutinas/:id/editar", (req, res) => {
  const db = readDb();
  const routine = db.routines.find((item) => item.id === req.params.id);
  if (!routine) return res.redirect("/admin/rutinas");

  res.render("admin/routine-form", {
    gymName: process.env.GYM_NAME || "Mi Gimnasio",
    username: req.session.username,
    routine,
    exerciseGroups: buildExerciseGroups(db),
    error: null
  });
});

router.post("/rutinas/:id/editar", (req, res) => {
  const db = readDb();
  const routine = db.routines.find((item) => item.id === req.params.id);
  if (!routine) return res.redirect("/admin/rutinas");

  const exerciseIds = normalizeExerciseIds(req.body.exerciseIds);
  const { nombre, objetivo, descripcion, nivel, duracion } = req.body;

  if (!nombre || !nombre.trim()) {
    return res.status(400).render("admin/routine-form", {
      gymName: process.env.GYM_NAME || "Mi Gimnasio",
      username: req.session.username,
      routine: { ...routine, ...req.body, exerciseIds },
      exerciseGroups: buildExerciseGroups(db),
      error: "El nombre de la rutina es obligatorio."
    });
  }

  routine.nombre = nombre.trim();
  routine.objetivo = (objetivo || "").trim();
  routine.descripcion = (descripcion || "").trim();
  routine.nivel = (nivel || "").trim();
  routine.duracion = (duracion || "").trim();
  routine.exerciseIds = exerciseIds;

  writeDb(db);
  res.redirect("/admin/rutinas");
});

router.post("/rutinas/:id/eliminar", (req, res) => {
  const db = readDb();
  db.routines = db.routines.filter((item) => item.id !== req.params.id);
  writeDb(db);
  res.redirect("/admin/rutinas");
});

// ---------- Administradores ----------
router.get("/administradores", (req, res) => {
  const db = readDb();
  let error = null;
  if (req.query.error === "ultimo-admin") {
    error = "No puedes eliminar al último administrador que queda.";
  }
  res.render("admin/admins", {
    gymName: process.env.GYM_NAME || "Mi Gimnasio",
    username: req.session.username,
    admins: db.admins,
    currentAdminId: req.session.adminId,
    error
  });
});

router.post("/administradores", (req, res) => {
  const { username, password } = req.body;
  const db = readDb();

  if (!username || !password || password.length < 4) {
    return res.render("admin/admins", {
      gymName: process.env.GYM_NAME || "Mi Gimnasio",
      username: req.session.username,
      admins: db.admins,
      currentAdminId: req.session.adminId,
      error: "Usuario obligatorio y contraseña de al menos 4 caracteres."
    });
  }

  const yaExiste = db.admins.some(
    (a) => a.username.toLowerCase() === username.trim().toLowerCase()
  );
  if (yaExiste) {
    return res.render("admin/admins", {
      gymName: process.env.GYM_NAME || "Mi Gimnasio",
      username: req.session.username,
      admins: db.admins,
      currentAdminId: req.session.adminId,
      error: "Ya existe un administrador con ese nombre de usuario."
    });
  }

  db.admins.push({
    id: genId("admin"),
    username: username.trim(),
    passwordHash: bcrypt.hashSync(password, 10),
    createdAt: new Date().toISOString()
  });
  writeDb(db);
  res.redirect("/admin/administradores");
});

router.post("/administradores/:id/eliminar", (req, res) => {
  const db = readDb();
  if (db.admins.length <= 1) {
    return res.redirect("/admin/administradores?error=ultimo-admin");
  }
  db.admins = db.admins.filter((a) => a.id !== req.params.id);
  writeDb(db);
  if (req.params.id === req.session.adminId) {
    return req.session.destroy(() => res.redirect("/admin/login"));
  }
  res.redirect("/admin/administradores");
});

// ---------- QR ----------
router.get("/qr", async (req, res) => {
  const baseUrl = process.env.BASE_URL || `${req.protocol}://${req.get("host")}`;
  const qrDataUrl = await QRCode.toDataURL(baseUrl, { width: 480, margin: 2 });
  res.render("admin/qr", {
    gymName: process.env.GYM_NAME || "Mi Gimnasio",
    username: req.session.username,
    qrDataUrl,
    baseUrl
  });
});

module.exports = router;
