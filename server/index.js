import express from 'express';
import TelegramBot from 'node-telegram-bot-api';
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const app = express();
app.use(express.json({ limit: '2mb' }));
const PORT = process.env.PORT || 3000;
const BOT_TOKEN = process.env.BOT_TOKEN;
const ADMIN_IDS = new Set((process.env.ADMIN_IDS || '').split(',').map(x => x.trim()).filter(Boolean));
const WEBAPP_URL = process.env.WEBAPP_URL || '';
const DATA_DIR = process.env.DATA_DIR || path.join(root, 'data');
const DB_FILE = path.join(DATA_DIR, 'catalog.json');
let catalog = { anime: [] };
let writeQueue = Promise.resolve();

await fs.mkdir(DATA_DIR, { recursive: true });
try { catalog = JSON.parse(await fs.readFile(DB_FILE, 'utf8')); } catch { await fs.writeFile(DB_FILE, JSON.stringify(catalog, null, 2)); }
const persist = () => {
  writeQueue = writeQueue.then(async () => {
    const tmp = DB_FILE + '.tmp';
    await fs.writeFile(tmp, JSON.stringify(catalog, null, 2));
    await fs.rename(tmp, DB_FILE);
  });
  return writeQueue;
};
const isAdmin = id => ADMIN_IDS.has(String(id));
const safeText = s => String(s || '').trim().slice(0, 180);
const bot = BOT_TOKEN ? new TelegramBot(BOT_TOKEN, { polling: true }) : null;
const sessions = new Map();

if (bot) {
  bot.onText(/^\/start(?:\s+.*)?$/, async msg => {
    const opts = WEBAPP_URL ? { reply_markup: { keyboard: [[{ text: '📺 Yor Forger ilovasini ochish', web_app: { url: WEBAPP_URL } }]], resize_keyboard: true } } : {};
    await bot.sendMessage(msg.chat.id, isAdmin(msg.from.id) ? 'Yor Forger admin paneli. /new — anime yuklash. /ongoing — davom etayotganlar. /done — yakunlash.' : 'Yor Forger anime olamiga xush kelibsiz!', opts);
  });
  bot.onText(/^\/new$/, async msg => {
    if (!isAdmin(msg.from.id)) return bot.sendMessage(msg.chat.id, 'Bu buyruq faqat admin uchun.');
    sessions.set(msg.from.id, { step: 'title' });
    bot.sendMessage(msg.chat.id, 'Anime nomini yuboring:');
  });
  bot.onText(/^\/cancel$/, msg => { sessions.delete(msg.from.id); bot.sendMessage(msg.chat.id, 'Jarayon bekor qilindi.'); });
  bot.onText(/^\/done$/, async msg => {
    if (!isAdmin(msg.from.id)) return;
    const s = sessions.get(msg.from.id);
    if (!s?.animeId) return bot.sendMessage(msg.chat.id, 'Faol yuklash topilmadi. /new buyrug‘ini yuboring.');
    const a = catalog.anime.find(x => x.id === s.animeId);
    if (a) { a.status = 'completed'; a.updatedAt = new Date().toISOString(); await persist(); }
    sessions.delete(msg.from.id);
    bot.sendMessage(msg.chat.id, '✅ ' + (a?.title || 'Anime') + ' yakunlandi. Qismlar: ' + (a?.episodes.length || 0));
  });
  bot.onText(/^\/ongoing$/, async msg => {
    if (!isAdmin(msg.from.id)) return;
    const s = sessions.get(msg.from.id);
    if (!s?.animeId) return bot.sendMessage(msg.chat.id, 'Faol anime yo‘q. /new buyrug‘ini yuboring.');
    const a = catalog.anime.find(x => x.id === s.animeId);
    if (a) { a.status = 'ongoing'; a.updatedAt = new Date().toISOString(); await persist(); }
    sessions.delete(msg.from.id);
    bot.sendMessage(msg.chat.id, '🔴 ' + (a?.title || 'Anime') + ' davom etmoqda sifatida saqlandi. Keyingi qismlar uchun /add ' + (a?.id || 'ID'));
  });
  bot.onText(/^\/add\s+([a-zA-Z0-9_-]+)$/, (msg, match) => {
    if (!isAdmin(msg.from.id)) return;
    const a = catalog.anime.find(x => x.id === match[1]);
    if (!a) return bot.sendMessage(msg.chat.id, 'Anime ID topilmadi.');
    sessions.set(msg.from.id, { step: 'episodes', animeId: a.id });
    bot.sendMessage(msg.chat.id, a.title + ' uchun yangi qismlarni yuboring. Yakunda /done yoki /ongoing.');
  });
  bot.on('message', async msg => {
    if (!msg.from || !isAdmin(msg.from.id) || msg.text?.startsWith('/')) return;
    const s = sessions.get(msg.from.id);
    if (!s) return;
    try {
      if (s.step === 'title' && msg.text) {
        s.title = safeText(msg.text); s.step = 'poster'; sessions.set(msg.from.id, s);
        return bot.sendMessage(msg.chat.id, 'Endi anime posterini rasm sifatida yuboring.');
      }
      if (s.step === 'poster' && msg.photo?.length) {
        const photo = msg.photo[msg.photo.length - 1];
        const anime = { id: crypto.randomUUID().slice(0, 8), title: s.title, posterFileId: photo.file_id, status: 'ongoing', episodes: [], createdAt: new Date().toISOString() };
        catalog.anime.unshift(anime);
        s.animeId = anime.id; s.step = 'episodes'; sessions.set(msg.from.id, s);
        await persist();
        return bot.sendMessage(msg.chat.id, 'Poster saqlandi. Anime ID: ' + anime.id + '. Endi qismlarni video qilib yuboring. Yakunda /done yoki /ongoing.');
      }
      if (s.step === 'episodes' && (msg.video || msg.document?.mime_type?.startsWith('video/'))) {
        const media = msg.video || msg.document;
        const a = catalog.anime.find(x => x.id === s.animeId);
        if (!a) { sessions.delete(msg.from.id); return bot.sendMessage(msg.chat.id, 'Anime topilmadi. /new bilan qayta boshlang.'); }
        a.episodes.push({ id: crypto.randomUUID().slice(0, 10), number: a.episodes.length + 1, fileId: media.file_id, fileUniqueId: media.file_unique_id, duration: media.duration || null, caption: safeText(msg.caption) || (a.episodes.length + 1) + '-qism' });
        await persist();
        return bot.sendMessage(msg.chat.id, '✅ ' + a.episodes.length + '-qism saqlandi. Yana video yuboring yoki /done yoki /ongoing.');
      }
      if (s.step === 'poster') return bot.sendMessage(msg.chat.id, 'Poster rasm bo‘lishi kerak. Iltimos, rasm yuboring.');
      if (s.step === 'episodes') return bot.sendMessage(msg.chat.id, 'Qismni video qilib yuboring yoki /done yoki /ongoing buyrug‘ini bosing.');
    } catch (e) { console.error('Admin upload error:', e); bot.sendMessage(msg.chat.id, 'Saqlashda xatolik. Qayta urinib ko‘ring.'); }
  });
  bot.on('polling_error', e => console.error('Telegram polling:', e.message));
}

function verifyTelegramInitData(initData) {
  if (!BOT_TOKEN || !initData) return false;
  const params = new URLSearchParams(initData);
  const hash = params.get('hash');
  if (!hash) return false;
  params.delete('hash');
  const check = [...params.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => k + '=' + v).join('\n');
  const secret = crypto.createHmac('sha256', 'WebAppData').update(BOT_TOKEN).digest();
  const calculated = crypto.createHmac('sha256', secret).update(check).digest('hex');
  const left = Buffer.from(hash, 'hex'), right = Buffer.from(calculated, 'hex');
  return left.length === right.length && crypto.timingSafeEqual(left, right);
}
app.get('/api/health', (_req, res) => res.json({ ok: true, botConfigured: Boolean(bot), catalogCount: catalog.anime.length }));
app.get('/api/anime', (_req, res) => res.json(catalog.anime.map(({ episodes, posterFileId, ...a }) => ({ ...a, episodeCount: episodes.length }))));
app.get('/api/anime/:id', (req, res) => {
  const a = catalog.anime.find(x => x.id === req.params.id);
  if (!a) return res.status(404).json({ error: 'Anime topilmadi' });
  res.json({ ...a, episodes: a.episodes.map(({ fileId, ...ep }) => ep) });
});
app.get('/api/anime/:id/episodes/:episodeId/video', async (req, res) => {
  if (!bot) return res.status(503).json({ error: 'Bot sozlanmagan' });
  const a = catalog.anime.find(x => x.id === req.params.id);
  const ep = a?.episodes.find(x => x.id === req.params.episodeId);
  if (!ep) return res.status(404).json({ error: 'Qism topilmadi' });
  try {
    const fileUrl = await bot.getFileLink(ep.fileId);
    const upstream = await fetch(fileUrl);
    if (!upstream.ok) return res.status(502).json({ error: 'Telegram faylini olish imkonsiz' });
    res.setHeader('Content-Type', upstream.headers.get('content-type') || 'video/mp4');
    if (upstream.headers.get('content-length')) res.setHeader('Content-Length', upstream.headers.get('content-length'));
    res.setHeader('Cache-Control', 'private, max-age=3600');
    upstream.body.pipeTo(new WritableStream({ write(chunk) { res.write(Buffer.from(chunk)); }, close() { res.end(); }, abort() { res.end(); } })).catch(() => res.end());
  } catch { res.status(502).json({ error: 'Telegram faylini olish imkonsiz' }); }
});
app.get('/api/admin/check', (req, res) => {
  const initData = req.header('x-telegram-init-data') || '';
  if (!verifyTelegramInitData(initData)) return res.status(401).json({ admin: false });
  const user = JSON.parse(new URLSearchParams(initData).get('user') || '{}');
  res.json({ admin: isAdmin(user.id) });
});
app.get('/api/poster/:id', async (req, res) => {
  if (!bot) return res.status(503).end();
  const a = catalog.anime.find(x => x.id === req.params.id);
  if (!a?.posterFileId) return res.status(404).end();
  try {
    const upstream = await fetch(await bot.getFileLink(a.posterFileId));
    if (!upstream.ok) return res.status(502).end();
    res.setHeader('Content-Type', upstream.headers.get('content-type') || 'image/jpeg');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    const buffer = Buffer.from(await upstream.arrayBuffer());
    res.end(buffer);
  } catch { res.status(502).end(); }
});
app.use(express.static(path.join(root, 'dist')));
app.get('*', (_req, res) => res.sendFile(path.join(root, 'dist', 'index.html')));
app.listen(PORT, () => console.log('Yor Forger server listening on ' + PORT));
