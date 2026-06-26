# Biblioteca de Ejercicios — Gimnasio

Web para gimnasio con panel de administración (subir ejercicios con texto, foto, PDF y video)
y vista pública de solo lectura para los clientes, accesible vía código QR.

## ¿Qué incluye?

- **Panel admin** (`/admin`): login con varios usuarios administradores, crear/editar/eliminar
  categorías (grupos musculares) y ejercicios, subir múltiples archivos por ejercicio
  (imágenes, PDF, video, o link de YouTube), crear rutinas y generar el código QR del sitio.
- **Vista pública** (`/`): el cliente entra por QR, navega por categorías (Pecho, Espalda,
  Piernas, etc.), entra al módulo de rutinas y ve los ejercicios de cada grupo muscular.
  **No tiene ningún permiso de edición** — es una vista de solo lectura, las rutas de edición
  están protegidas por login.
- **Experiencia móvil**: la web quedó optimizada para celular y puede instalarse como app web
  (PWA básica) desde el navegador del teléfono.

## 1. Instalación local

Necesitas tener [Node.js](https://nodejs.org) instalado (versión 18 o más reciente).

```bash
cd gym-app
npm install
cp .env.example .env
```

Abre el archivo `.env` y, como mínimo, cambia `SESSION_SECRET` por una frase larga y propia.

## 2. Crear tu primer administrador

```bash
npm run seed-admin
```

Te va a preguntar un usuario y una contraseña por consola. Puedes correr este comando
varias veces para crear más administradores, o hacerlo después desde el panel
(`/admin/administradores`) una vez que hayas iniciado sesión con el primero.

## 3. Levantar el servidor

```bash
npm start
```

Abre en el navegador:
- **Panel admin:** http://localhost:3000/admin/login
- **Vista pública (la que ve el cliente):** http://localhost:3000/

## 4. Cómo se usa

1. Entra a `/admin/login` con el usuario que creaste.
2. En el panel puedes:
   - Crear categorías nuevas (ej. "Pantorrillas") con un emoji como icono.
   - Crear ejercicios: nombre, categoría, descripción (texto), un link de YouTube (opcional)
     y/o subir archivos (puedes seleccionar varios a la vez: fotos, PDF, video).
   - Crear rutinas: seleccionas varios ejercicios existentes y armas un plan visible para el cliente.
   - Crear más administradores en "Administradores".
3. Ve a **"Código QR"** en el panel para generar y descargar el QR que vas a pegar en el gimnasio.
4. Cualquier persona que escanee ese QR cae directo en la vista pública — solo puede mirar,
   no puede editar ni borrar nada (esas rutas exigen haber iniciado sesión).

Las categorías por defecto que ya vienen cargadas son: Pecho, Espalda, Piernas, Hombros,
Brazos, Abdomen, Glúteos y Cardio. Puedes agregar, y eliminar las que no uses (mientras no
tengan ejercicios adentro).

## 5. Subir la web a internet (para que el QR funcione en el gimnasio real)

Recomiendo **Render** (tiene plan gratuito/económico y es simple), pero sirve cualquier
proveedor que corra Node.js (Railway, Fly.io, un VPS, etc.). Pasos generales con Render:

1. Sube esta carpeta a un repositorio de GitHub.
2. En [render.com](https://render.com) → **New → Web Service** → conecta tu repositorio.
3. Configuración:
   - **Build command:** `npm install`
   - **Start command:** `npm start`
4. En **Environment variables**, agrega las mismas variables del `.env`:
   - `SESSION_SECRET` (una frase larga y secreta, distinta a la de ejemplo)
   - `GYM_NAME` (el nombre de tu gimnasio)
   - `BASE_URL` → la URL que Render te va a asignar, ej. `https://mi-gimnasio.onrender.com`
     (puedes dejarlo en blanco en el primer deploy, ver la URL que te asigna Render, y
     después volver a poner esa URL acá y reiniciar el servicio).
5. **⚠️ Muy importante — Disco persistente:** por defecto, los archivos que subas
   (fotos, PDF, videos) y la base de datos (`data/db.json`) **se borran cada vez que Render
   reinicia o redespliega el servicio**, porque el disco normal no es permanente. Para que
   esto no te pase:
   - En Render, ve a tu servicio → **Disks → Add Disk**.
   - Móntalo en la ruta `/app/data` con al menos 1 GB (para que `db.json` no se pierda).
   - Agrega otro disco (o el mismo con más espacio) montado en `/app/public/uploads`
     para que las fotos/PDF/videos subidos no se borren.
   - Esto tiene un costo pequeño mensual en Render (los discos persistentes no están en el
     plan gratuito). Si quieres evitarlo, la alternativa es subir los archivos a un servicio
     externo de almacenamiento (ej. Cloudinary, AWS S3) en lugar de guardarlos en el disco
     del servidor — avísame si prefieres esa opción y te ayudo a adaptarlo.
6. Una vez desplegado, corre `npm run seed-admin` (Render permite abrir una consola
   ("Shell") del servicio desde su panel para ejecutar este comando una vez).
7. Entra a `/admin/qr` en tu sitio ya desplegado, descarga el QR e imprímelo.

## Estructura del proyecto

```
gym-app/
├── server.js              # punto de entrada
├── lib/
│   ├── db.js               # base de datos en archivo JSON (data/db.json)
│   └── upload.js            # configuración de subida de archivos (multer)
├── middleware/auth.js       # protección de rutas /admin
├── routes/
│   ├── public.js            # rutas que ve el cliente (solo lectura)
│   ├── auth.js               # login / logout
│   └── admin.js               # CRUD de categorías, ejercicios, admins, QR
├── views/                   # plantillas EJS (public/ y admin/)
├── public/
│   ├── css/style.css        # estilos
│   └── uploads/              # acá quedan las fotos/PDF/videos subidos
├── data/db.json             # "base de datos" (se crea sola al iniciar)
└── scripts/seed-admin.js    # script para crear el primer administrador
```

## Notas técnicas

- La "base de datos" es un archivo JSON simple (`data/db.json`), pensado para que no
  tengas que instalar ni configurar ningún motor de base de datos. Si más adelante el
  gimnasio crece mucho, se puede migrar a algo como SQLite o PostgreSQL sin rehacer
  todo el proyecto.
- Las contraseñas de los administradores se guardan encriptadas (bcrypt), nunca en texto plano.
- Tamaño máximo por archivo subido: 150 MB (se puede ajustar en `lib/upload.js`).
- Tipos de archivo permitidos: imágenes (jpg, png, webp, gif), PDF, y video (mp4, webm, mov).
