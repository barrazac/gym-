// server.js
require("dotenv").config();
const express = require("express");
const session = require("express-session");
const path = require("path");

const publicRoutes = require("./routes/public");
const authRoutes = require("./routes/auth");
const adminRoutes = require("./routes/admin");
const { readDb } = require("./lib/db");

const app = express();
const PORT = process.env.PORT || 3000;

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

app.use(
  session({
    secret: process.env.SESSION_SECRET || "cambia-esta-frase-secreta",
    resave: false,
    saveUninitialized: false,
    cookie: { maxAge: 1000 * 60 * 60 * 8 } // 8 horas
  })
);

// Rutas públicas (lo que ve el cliente vía QR)
app.use("/", publicRoutes);

// Login / logout del panel admin
app.use("/admin", authRoutes);

// Panel de administración (protegido)
app.use("/admin", adminRoutes);

// 404 genérico
app.use((req, res) => {
  res.status(404).render("public/not-found", {
    gymName: process.env.GYM_NAME || "Mi Gimnasio",
    mensaje: "Página no encontrada."
  });
});

// Manejo de errores (ej. archivo muy grande, tipo no permitido)
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).send(`
    <div style="font-family: sans-serif; padding: 40px; background:#0A0F1E; color:#EAF0FB; min-height:100vh;">
      <h1>Ocurrió un error</h1>
      <p>${err.message || "Error interno del servidor."}</p>
      <a href="/" style="color:#36E2C4;">Volver al inicio</a>
    </div>
  `);
});

app.listen(PORT, () => {
  const db = readDb(); // crea data/db.json si no existe, con categorías por defecto
  console.log(`\n🏋️  Servidor corriendo en http://localhost:${PORT}`);
  if (db.admins.length === 0) {
    console.log("⚠️  No hay administradores creados todavía.");
    console.log("   Corre: npm run seed-admin\n");
  }
});
