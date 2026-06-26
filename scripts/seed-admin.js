// scripts/seed-admin.js
// Crea el primer usuario administrador. Se corre una sola vez desde la
// terminal con:  npm run seed-admin
const readline = require("readline");
const bcrypt = require("bcryptjs");
const { readDb, writeDb, genId } = require("../lib/db");

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });

function ask(question) {
  return new Promise((resolve) => rl.question(question, resolve));
}

function askHidden(question) {
  // Pregunta ocultando lo que se escribe (para la contraseña)
  return new Promise((resolve) => {
    const stdin = process.stdin;
    process.stdout.write(question);
    stdin.resume();
    stdin.setRawMode(true);
    let value = "";
    const onData = (char) => {
      char = char.toString("utf8");
      if (char === "\n" || char === "\r" || char === "\u0004") {
        stdin.setRawMode(false);
        stdin.pause();
        stdin.removeListener("data", onData);
        process.stdout.write("\n");
        resolve(value);
      } else if (char === "\u0003") {
        process.exit();
      } else if (char === "\u007f") {
        value = value.slice(0, -1);
      } else {
        value += char;
      }
    };
    stdin.on("data", onData);
  });
}

(async () => {
  console.log("=== Crear administrador ===");
  const username = (await ask("Nombre de usuario: ")).trim();
  const password = await askHidden("Contraseña: ");
  rl.close();

  if (!username || !password) {
    console.error("Usuario y contraseña son obligatorios.");
    process.exit(1);
  }

  const db = readDb();
  const exists = db.admins.find((a) => a.username.toLowerCase() === username.toLowerCase());
  if (exists) {
    console.error(`Ya existe un administrador con el usuario "${username}".`);
    process.exit(1);
  }

  const hash = bcrypt.hashSync(password, 10);
  db.admins.push({
    id: genId("admin"),
    username,
    passwordHash: hash,
    createdAt: new Date().toISOString()
  });
  writeDb(db);

  console.log(`\n✅ Administrador "${username}" creado con éxito. Ya puedes iniciar sesión en /admin/login`);
  process.exit(0);
})();
