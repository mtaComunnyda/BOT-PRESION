const { Client, GatewayIntentBits, REST, Routes, SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder } = require('discord.js');
const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

// ─── CONFIG ───────────────────────────────────────────────────────────────────
const BOT_TOKEN   = process.env.BOT_TOKEN;
const CLIENT_ID   = process.env.CLIENT_ID;
const GUILD_ID    = process.env.GUILD_ID;
const API_SECRET  = process.env.API_SECRET || 'mi_clave_secreta_123';
const PORT        = process.env.PORT || 3000;

// ─── BASE DE DATOS (archivos JSON) ─────────────────────────────────────────────
const DB_PATH    = './db';
const SKINS_FILE = path.join(DB_PATH, 'skins.json');
const ADMIN_FILE = path.join(DB_PATH, 'admins.json');

if (!fs.existsSync(DB_PATH)) fs.mkdirSync(DB_PATH);

function readJSON(file, fallback) {
  try { return JSON.parse(fs.readFileSync(file, 'utf-8')); }
  catch { return fallback; }
}

function writeJSON(file, data) {
  fs.writeFileSync(file, JSON.stringify(data, null, 2));
}

// Datos iniciales
if (!fs.existsSync(SKINS_FILE)) writeJSON(SKINS_FILE, [
  { id: 1, name: 'Shadow Agent', category: 'criminal', rarity: 'legendary', price: 9.99, oldPrice: 14.99, emoji: '🥷', description: 'Traje táctico de operaciones especiales.', isNew: true, createdAt: Date.now() },
  { id: 2, name: 'Officer Blake', category: 'policia',  rarity: 'rare',      price: 4.99, oldPrice: null,  emoji: '👮', description: 'Uniforme policial completo del LSPD.',      isNew: false, createdAt: Date.now() },
]);

if (!fs.existsSync(ADMIN_FILE)) writeJSON(ADMIN_FILE, { admins: [] });

function isAdmin(userId) {
  const db = readJSON(ADMIN_FILE, { admins: [] });
  return db.admins.includes(userId);
}

function nextId() {
  const skins = readJSON(SKINS_FILE, []);
  return skins.length ? Math.max(...skins.map(s => s.id)) + 1 : 1;
}

// ─── EXPRESS API ───────────────────────────────────────────────────────────────
const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// Middleware de autenticación para rutas protegidas
function authMiddleware(req, res, next) {
  const key = req.headers['x-api-key'];
  if (key !== API_SECRET) return res.status(401).json({ error: 'No autorizado' });
  next();
}

// GET /api/skins — público, lo usa la web
app.get('/api/skins', (req, res) => {
  res.json(readJSON(SKINS_FILE, []));
});

// GET /api/admins — público (solo IDs)
app.get('/api/admins', (req, res) => {
  res.json(readJSON(ADMIN_FILE, { admins: [] }));
});

// POST /api/skins — agregar skin (bot)
app.post('/api/skins', authMiddleware, (req, res) => {
  const skins = readJSON(SKINS_FILE, []);
  const skin = { id: nextId(), createdAt: Date.now(), ...req.body };
  skins.push(skin);
  writeJSON(SKINS_FILE, skins);
  res.json({ ok: true, skin });
});

// PUT /api/skins/:id — editar skin (bot)
app.put('/api/skins/:id', authMiddleware, (req, res) => {
  const skins = readJSON(SKINS_FILE, []);
  const idx = skins.findIndex(s => s.id === parseInt(req.params.id));
  if (idx === -1) return res.status(404).json({ error: 'Skin no encontrado' });
  skins[idx] = { ...skins[idx], ...req.body };
  writeJSON(SKINS_FILE, skins);
  res.json({ ok: true, skin: skins[idx] });
});

// DELETE /api/skins/:id — eliminar skin (bot)
app.delete('/api/skins/:id', authMiddleware, (req, res) => {
  const skins = readJSON(SKINS_FILE, []);
  const filtered = skins.filter(s => s.id !== parseInt(req.params.id));
  if (filtered.length === skins.length) return res.status(404).json({ error: 'Skin no encontrado' });
  writeJSON(SKINS_FILE, filtered);
  res.json({ ok: true });
});

// POST /api/admins/:userId — agregar admin (bot)
app.post('/api/admins/:userId', authMiddleware, (req, res) => {
  const db = readJSON(ADMIN_FILE, { admins: [] });
  if (!db.admins.includes(req.params.userId)) db.admins.push(req.params.userId);
  writeJSON(ADMIN_FILE, db);
  res.json({ ok: true });
});

// DELETE /api/admins/:userId — quitar admin (bot)
app.delete('/api/admins/:userId', authMiddleware, (req, res) => {
  const db = readJSON(ADMIN_FILE, { admins: [] });
  db.admins = db.admins.filter(id => id !== req.params.userId);
  writeJSON(ADMIN_FILE, db);
  res.json({ ok: true });
});

app.listen(PORT, () => console.log(`✅ API corriendo en puerto ${PORT}`));

// ─── DISCORD BOT ───────────────────────────────────────────────────────────────
const client = new Client({ intents: [GatewayIntentBits.Guilds] });

// Comandos slash
const commands = [
  new SlashCommandBuilder()
    .setName('admin')
    .setDescription('Gestionar admins de la tienda')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addSubcommand(sub => sub
      .setName('add')
      .setDescription('Dar permisos de admin')
      .addUserOption(opt => opt.setName('usuario').setDescription('Usuario a promover').setRequired(true)))
    .addSubcommand(sub => sub
      .setName('remove')
      .setDescription('Quitar permisos de admin')
      .addUserOption(opt => opt.setName('usuario').setDescription('Usuario a degradar').setRequired(true)))
    .addSubcommand(sub => sub
      .setName('list')
      .setDescription('Ver lista de admins')),

  new SlashCommandBuilder()
    .setName('skin-add')
    .setDescription('Agregar un skin nuevo a la tienda')
    .addStringOption(opt => opt.setName('nombre').setDescription('Nombre del skin').setRequired(true))
    .addNumberOption(opt => opt.setName('precio').setDescription('Precio en USD').setRequired(true))
    .addStringOption(opt => opt.setName('categoria').setDescription('Categoría').setRequired(true)
      .addChoices(
        { name: 'Criminal', value: 'criminal' },
        { name: 'Policía',  value: 'policia' },
        { name: 'Militar',  value: 'militar' },
        { name: 'Civil',    value: 'civil' }
      ))
    .addStringOption(opt => opt.setName('rareza').setDescription('Rareza del skin').setRequired(true)
      .addChoices(
        { name: 'Legendario', value: 'legendary' },
        { name: 'Épico',      value: 'epic' },
        { name: 'Raro',       value: 'rare' },
        { name: 'Común',      value: 'common' }
      ))
    .addStringOption(opt => opt.setName('descripcion').setDescription('Descripción del skin').setRequired(true))
    .addStringOption(opt => opt.setName('emoji').setDescription('Emoji representativo (ej: 🥷)').setRequired(false))
    .addNumberOption(opt => opt.setName('precio-anterior').setDescription('Precio tachado (opcional)').setRequired(false)),

  new SlashCommandBuilder()
    .setName('skin-edit')
    .setDescription('Editar un skin existente')
    .addIntegerOption(opt => opt.setName('id').setDescription('ID del skin a editar').setRequired(true))
    .addStringOption(opt => opt.setName('nombre').setDescription('Nuevo nombre'))
    .addNumberOption(opt => opt.setName('precio').setDescription('Nuevo precio'))
    .addStringOption(opt => opt.setName('descripcion').setDescription('Nueva descripción'))
    .addNumberOption(opt => opt.setName('precio-anterior').setDescription('Nuevo precio anterior'))
    .addBooleanOption(opt => opt.setName('nuevo').setDescription('Marcar como nuevo')),

  new SlashCommandBuilder()
    .setName('skin-delete')
    .setDescription('Eliminar un skin de la tienda')
    .addIntegerOption(opt => opt.setName('id').setDescription('ID del skin a eliminar').setRequired(true)),

  new SlashCommandBuilder()
    .setName('skin-list')
    .setDescription('Ver todos los skins de la tienda'),
].map(cmd => cmd.toJSON());

// Registrar comandos al iniciar
client.once('ready', async () => {
  console.log(`🤖 Bot conectado como ${client.user.tag}`);
  try {
    const rest = new REST({ version: '10' }).setToken(BOT_TOKEN);
    await rest.put(Routes.applicationGuildCommands(CLIENT_ID, GUILD_ID), { body: commands });
    console.log('✅ Comandos slash registrados');
  } catch (err) {
    console.error('❌ Error registrando comandos:', err);
  }
});

// Manejar comandos
client.on('interactionCreate', async interaction => {
  if (!interaction.isChatInputCommand()) return;

  const { commandName, user } = interaction;

  // ── /admin ──
  if (commandName === 'admin') {
    // Solo dueños del servidor (Administrator) pueden usar /admin
    if (!interaction.member.permissions.has(PermissionFlagsBits.Administrator)) {
      return interaction.reply({ content: '❌ Solo administradores del servidor pueden usar este comando.', ephemeral: true });
    }

    const sub = interaction.options.getSubcommand();

    if (sub === 'add') {
      const target = interaction.options.getUser('usuario');
      await fetch(`http://localhost:${PORT}/api/admins/${target.id}`, { method: 'POST', headers: { 'x-api-key': API_SECRET } });
      const embed = new EmbedBuilder()
        .setColor('#F5C400')
        .setTitle('✅ Admin agregado')
        .setDescription(`**${target.username}** ahora tiene permisos de admin en la tienda.`)
        .setThumbnail(target.displayAvatarURL())
        .setFooter({ text: `ID: ${target.id}` });
      return interaction.reply({ embeds: [embed] });
    }

    if (sub === 'remove') {
      const target = interaction.options.getUser('usuario');
      await fetch(`http://localhost:${PORT}/api/admins/${target.id}`, { method: 'DELETE', headers: { 'x-api-key': API_SECRET } });
      const embed = new EmbedBuilder()
        .setColor('#ef4444')
        .setTitle('🚫 Admin removido')
        .setDescription(`**${target.username}** ya no tiene permisos de admin.`)
        .setThumbnail(target.displayAvatarURL());
      return interaction.reply({ embeds: [embed] });
    }

    if (sub === 'list') {
      const db = readJSON(ADMIN_FILE, { admins: [] });
      const list = db.admins.length ? db.admins.map(id => `<@${id}>`).join('\n') : 'No hay admins registrados.';
      const embed = new EmbedBuilder()
        .setColor('#F5C400')
        .setTitle('👑 Admins de la Tienda')
        .setDescription(list);
      return interaction.reply({ embeds: [embed], ephemeral: true });
    }
  }

  // Verificar que el usuario sea admin para los comandos de skins
  if (['skin-add', 'skin-edit', 'skin-delete', 'skin-list'].includes(commandName)) {
    if (!isAdmin(user.id) && !interaction.member.permissions.has(PermissionFlagsBits.Administrator)) {
      return interaction.reply({ content: '❌ No tienes permisos de admin en la tienda. Pídele a un administrador que use `/admin add @ti`.', ephemeral: true });
    }
  }

  // ── /skin-add ──
  if (commandName === 'skin-add') {
    await interaction.deferReply();
    const body = {
      name:        interaction.options.getString('nombre'),
      price:       interaction.options.getNumber('precio'),
      category:    interaction.options.getString('categoria'),
      rarity:      interaction.options.getString('rareza'),
      description: interaction.options.getString('descripcion'),
      emoji:       interaction.options.getString('emoji') || '🎮',
      oldPrice:    interaction.options.getNumber('precio-anterior') || null,
      isNew:       true,
    };

    const res  = await fetch(`http://localhost:${PORT}/api/skins`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-api-key': API_SECRET }, body: JSON.stringify(body) });
    const data = await res.json();

    const rarityColors = { legendary: '#F59E0B', epic: '#A78BFA', rare: '#60A5FA', common: '#9CA3AF' };
    const embed = new EmbedBuilder()
      .setColor(rarityColors[body.rarity] || '#F5C400')
      .setTitle(`${body.emoji} Skin agregado: ${body.name}`)
      .addFields(
        { name: 'ID',         value: `#${data.skin.id}`,  inline: true },
        { name: 'Categoría',  value: body.category,        inline: true },
        { name: 'Rareza',     value: body.rarity,          inline: true },
        { name: 'Precio',     value: `$${body.price} USD`, inline: true },
        { name: 'Descripción', value: body.description },
      )
      .setFooter({ text: `Agregado por ${user.username}` })
      .setTimestamp();
    return interaction.editReply({ embeds: [embed] });
  }

  // ── /skin-edit ──
  if (commandName === 'skin-edit') {
    await interaction.deferReply();
    const id   = interaction.options.getInteger('id');
    const body = {};
    if (interaction.options.getString('nombre'))       body.name        = interaction.options.getString('nombre');
    if (interaction.options.getNumber('precio'))       body.price       = interaction.options.getNumber('precio');
    if (interaction.options.getString('descripcion'))  body.description = interaction.options.getString('descripcion');
    if (interaction.options.getNumber('precio-anterior') !== null) body.oldPrice = interaction.options.getNumber('precio-anterior');
    if (interaction.options.getBoolean('nuevo') !== null)          body.isNew    = interaction.options.getBoolean('nuevo');

    const res  = await fetch(`http://localhost:${PORT}/api/skins/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json', 'x-api-key': API_SECRET }, body: JSON.stringify(body) });
    if (!res.ok) return interaction.editReply('❌ Skin no encontrado. Usa `/skin-list` para ver los IDs.');

    const data  = await res.json();
    const embed = new EmbedBuilder()
      .setColor('#F5C400')
      .setTitle(`✏️ Skin editado: ${data.skin.name}`)
      .setDescription(`Los cambios se aplicaron en la tienda al instante.`)
      .addFields(Object.entries(body).map(([k, v]) => ({ name: k, value: String(v), inline: true })))
      .setFooter({ text: `Editado por ${user.username}` })
      .setTimestamp();
    return interaction.editReply({ embeds: [embed] });
  }

  // ── /skin-delete ──
  if (commandName === 'skin-delete') {
    await interaction.deferReply();
    const id  = interaction.options.getInteger('id');
    const res = await fetch(`http://localhost:${PORT}/api/skins/${id}`, { method: 'DELETE', headers: { 'x-api-key': API_SECRET } });
    if (!res.ok) return interaction.editReply('❌ Skin no encontrado. Usa `/skin-list` para ver los IDs.');

    const embed = new EmbedBuilder()
      .setColor('#ef4444')
      .setTitle('🗑️ Skin eliminado')
      .setDescription(`El skin con ID **#${id}** fue eliminado de la tienda.`)
      .setFooter({ text: `Eliminado por ${user.username}` })
      .setTimestamp();
    return interaction.editReply({ embeds: [embed] });
  }

  // ── /skin-list ──
  if (commandName === 'skin-list') {
    const skins = readJSON(SKINS_FILE, []);
    if (!skins.length) return interaction.reply({ content: 'No hay skins en la tienda.', ephemeral: true });

    const embed = new EmbedBuilder()
      .setColor('#F5C400')
      .setTitle('🛒 Lista de Skins')
      .setDescription(skins.map(s => `**#${s.id}** ${s.emoji} **${s.name}** — $${s.price} USD | ${s.category} | ${s.rarity}`).join('\n'))
      .setFooter({ text: `Total: ${skins.length} skins` });
    return interaction.reply({ embeds: [embed], ephemeral: true });
  }
});

client.login(BOT_TOKEN);
