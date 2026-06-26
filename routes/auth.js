// routes/auth.js
const express = require("express");
const bcrypt = require("bcryptjs");
const { readDb } = require("../lib/db");

const router = express.Router();

router.get("/login", (req, res) => {
  if (req.session && req.session.adminId) {
    return res.redirect("/admin");
  }
  res.render("admin/login", { error: null, gymName: process.env.GYM_NAME || "Mi Gimnasio" });
});

router.post("/login", (req, res) => {
  const { username, password } = req.body;
  const db = readDb();
  const admin = db.admins.find(
    (a) => a.username.toLowerCase() === String(username || "").toLowerCase()
  );

  if (!admin || !bcrypt.compareSync(password || "", admin.passwordHash)) {
    return res.render("admin/login", {
      error: "Usuario o contraseña incorrectos.",
      gymName: process.env.GYM_NAME || "Mi Gimnasio"
    });
  }

  req.session.adminId = admin.id;
  req.session.username = admin.username;
  res.redirect("/admin");
});

router.post("/logout", (req, res) => {
  req.session.destroy(() => {
    res.redirect("/admin/login");
  });
});

module.exports = router;
