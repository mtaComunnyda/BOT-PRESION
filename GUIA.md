# 📖 GUÍA DE INSTALACIÓN — MTA Skins Store + Bot Discord

---

## PASO 1 — Crear el Bot de Discord

1. Ve a https://discord.com/developers/applications
2. Clic en **"New Application"** → ponle un nombre (ej: "MTA Store Bot")
3. Ve a la pestaña **"Bot"** → clic en **"Add Bot"**
4. En **"Token"** clic en **"Reset Token"** → copia ese token (es tu BOT_TOKEN)
5. Activa los 3 toggles en "Privileged Gateway Intents"
6. Ve a **"OAuth2"** → copia el **"Application ID"** (es tu CLIENT_ID)
7. Ve a **"OAuth2" → "URL Generator"**:
   - Marca: `bot` y `applications.commands`
   - En Bot Permissions marca: `Administrator`
   - Copia la URL generada y ábrela para invitar el bot a tu servidor

---

## PASO 2 — Obtener el Guild ID (ID de tu servidor)

1. Abre Discord
2. Ve a Configuración → Avanzado → Activa **"Modo desarrollador"**
3. Clic derecho en tu servidor → **"Copiar ID del servidor"**
   (ese es tu GUILD_ID)

---

## PASO 3 — Subir a GitHub

1. Crea una cuenta en https://github.com (si no tienes)
2. Crea un repositorio nuevo (público o privado)
3. Sube todos estos archivos al repositorio

---

## PASO 4 — Desplegar en Railway (GRATIS)

1. Ve a https://railway.app y crea cuenta con GitHub
2. Clic en **"New Project"** → **"Deploy from GitHub repo"**
3. Selecciona tu repositorio
4. Railway detecta el proyecto automáticamente
5. Ve a **"Variables"** y agrega estas variables de entorno:

   | Variable   | Valor                        |
   |------------|------------------------------|
   | BOT_TOKEN  | (el token de tu bot)         |
   | CLIENT_ID  | (el ID de tu aplicación)     |
   | GUILD_ID   | (el ID de tu servidor)       |
   | API_SECRET | (pon cualquier texto secreto)|

6. Railway despliega automáticamente
7. Ve a **"Settings"** → **"Domains"** → genera un dominio público
   (ej: `mta-store.railway.app`)

---

## PASO 5 — Conectar la Web con el Backend

1. Abre el archivo `public/index.html`
2. Busca esta línea:
   ```
   const API_URL = 'https://TU-PROYECTO.railway.app';
   ```
3. Cambia `TU-PROYECTO.railway.app` por tu dominio real de Railway
4. Guarda y re-sube a GitHub (Railway actualiza automáticamente)

---

## PASO 6 — Usar los Comandos en Discord

Una vez el bot esté online verás ✅ en tu servidor.

### Comandos disponibles:

```
/admin add @usuario      → Da permisos de admin a alguien
/admin remove @usuario   → Quita permisos de admin
/admin list              → Ver lista de admins

/skin-add                → Agrega un skin nuevo a la tienda
/skin-edit id:5          → Edita el skin con ID 5
/skin-delete id:5        → Elimina el skin con ID 5
/skin-list               → Ve todos los skins con sus IDs
```

### Ejemplo de uso:
```
/admin add @TuAmigo
→ TuAmigo ahora puede usar /skin-add, /skin-edit, etc.

/skin-add nombre:Ninja precio:8.99 categoria:criminal rareza:epic descripcion:Traje ninja oscuro emoji:🥷
→ El skin aparece en la web al instante

/skin-edit id:3 precio:5.99
→ Cambia el precio del skin #3

/skin-delete id:3
→ Elimina el skin #3 de la tienda
```

---

## ⚠️ NOTAS IMPORTANTES

- **Solo usuarios con rol "Administrator" en Discord** pueden usar `/admin`
- Los admins que agregues pueden usar los comandos de skins
- Los cambios se reflejan en la web **al instante** (sin recargar)
- La web recarga los skins automáticamente cada 30 segundos
- Railway tiene plan gratuito con 500 horas/mes (suficiente para empezar)

---

## 🆘 PROBLEMAS COMUNES

**El bot no responde:**
- Verifica que BOT_TOKEN sea correcto en Railway
- Verifica que el bot esté en tu servidor

**Los comandos no aparecen:**
- Espera 1 minuto después del primer inicio
- Verifica que GUILD_ID sea correcto

**La web no carga skins:**
- Verifica que API_URL tenga la URL correcta de Railway
- Asegúrate que el deploy en Railway esté activo (verde)
