import express from 'express';
import TelegramBot from 'node-telegram-bot-api';
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { Readable } from 'node:stream';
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
let catalog = { anime: [], channelId: null };
let writeQueue = Promise.resolve();

await fs.mkdir(DATA_DIR, { recursive: true });
try {
  const loaded = JSON.parse(await fs.readFile(DB_FILE, 'utf8'));
  catalog = { anime: Array.isArray(loaded.anime) ? loaded.anime : [], channelId: loaded.channelId ?? null };
} catch {
  await fs.writeFile(DB_FILE, JSON.stringify(catalog, null, 2));
}
const persist = () => {
  writeQueue = writeQueue.then(async () => {
    const tmp = DB_FILE + '.tmp';
    await fs.writeFile(tmp, JSON.stringify(catalog, null, 2));
    await fs.rename(tmp, DB_FILE);
  });
  return writeQueue;
};
const isAdmin = id => ADMIN_IDS.has(String(id));
const safeText = value => String(value || '').trim().slice(0, 180);
const TELEGRAM_API_BASE_URL = (process.env.TELEGRAM_API_BASE_URL || 'https://api.telegram.org').replace(/\\/$/, '');
const bot = BOT_TOKEN ? new TelegramBot(BOT_TOKEN, { polling: true, baseApiUrl: TELEGRAM_API_BASE_URL }) : null;

// Channel posts do not expose the personal Telegram account that forwarded them.
// Therefore this workflow intentionally permits one active upload at a time.
let activeUpload = null;
let channelBindingAdmin = null;
const statusKeyboard = {
  reply_markup: {
    keyboard: [[{ text: '🔴 Davom etmoqda' }, { text: '✅ Yakunlangan' }], [{ text: '❌ Bekor qilish' }]],
    resize_keyboard: true
  }
};
const adminKeyboard = () => ({
  reply_markup: {
    keyboard: [[{ text: '🎬 Anime yuklash' }], [{ text: '🔗 Kanalni ulash' }]],
    resize_keyboard: true
  }
});
const tellAdmin = (text, extra = {}) => activeUpload?.chatId
  ? bot.sendMessage(activeUpload.chatId, text, extra)
  : Promise.resolve();

if (bot) {
  bot.onText(/^\/start(?:\s+.*)?$/, async msg => {
    const webButton = WEBAPP_URL ? [{ text: '📺 Yor Forger ilovasini ochish', web_app: { url: WEBAPP_URL } }] : [];
    const keyboard = isAdmin(msg.from.id)
      ? [...webButton.map(x => [x]), ...adminKeyboard().reply_markup.keyboard]
      : webButton.map(x => [x]);
    await bot.sendMessage(msg.chat.id,
      isAdmin(msg.from.id)
        ? 'Yor Forger boshqaruviga xush kelibsiz. Anime yuklash uchun tugmani bosing. Avval kanalni bir marta ulang.'
        : 'Yor Forger anime olamiga xush kelibsiz!',
      { reply_markup: { keyboard, resize_keyboard: true } });
  });

  const beginUpload = async msg => {
    if (!isAdmin(msg.from.id)) return bot.sendMessage(msg.chat.id, 'Bu amal faqat admin uchun.');
    if (!catalog.channelId) return bot.sendMessage(msg.chat.id, 'Avval «Kanalni ulash» tugmasini bosing.');
    if (activeUpload) return bot.sendMessage(msg.chat.id, 'Hozir boshqa anime yuklanmoqda. Avval uni yakunlang yoki bekor qiling.');
    activeUpload = { adminId: String(msg.from.id), chatId: msg.chat.id, step: 'title', animeId: null };
    await bot.sendMessage(msg.chat.id, 'Anime nomini ulangan kanalga yuboring yoki boshqa kanaldan shu kanalga forward qiling. Bot nomni qabul qilgach xabar beradi.', adminKeyboard());
  };

  bot.onText(/^\/new$/, beginUpload);
  bot.onText(/^\/setchannel$/, async msg => {
    if (!isAdmin(msg.from.id)) return bot.sendMessage(msg.chat.id, 'Bu amal faqat admin uchun.');
    channelBindingAdmin = { adminId: String(msg.from.id), chatId: msg.chat.id };
    await bot.sendMessage(msg.chat.id, 'Endi bot administrator bo‘lgan kerakli kanalingizga /bind xabarini yuboring. Kanal ulanganidan keyin tasdiq shu chatga keladi.');
  });

  bot.onText(/^\/add\s+([a-zA-Z0-9_-]+)$/, async (msg, match) => {
    if (!isAdmin(msg.from.id)) return;
    if (!catalog.channelId) return bot.sendMessage(msg.chat.id, 'Avval kanalni ulang: «Kanalni ulash».');
    if (activeUpload) return bot.sendMessage(msg.chat.id, 'Boshqa yuklash jarayoni faol. Avval uni yakunlang yoki bekor qiling.');
    const anime = catalog.anime.find(x => x.id === match[1]);
    if (!anime) return bot.sendMessage(msg.chat.id, 'Anime ID topilmadi.');
    activeUpload = { adminId: String(msg.from.id), chatId: msg.chat.id, step: 'episodes', animeId: anime.id };
    await bot.sendMessage(msg.chat.id, anime.title + ' uchun yangi qismlarni ulangan kanalga forward qiling. Tugagach «Davom etmoqda» yoki «Yakunlangan» tugmasini bosing.');
  });

  const finishUpload = async (msg, status) => {
    if (!isAdmin(msg.from.id)) return;
    if (!activeUpload || activeUpload.adminId !== String(msg.from.id)) return bot.sendMessage(msg.chat.id, 'Faol yuklash topilmadi.');
    const anime = catalog.anime.find(x => x.id === activeUpload.animeId);
    if (!anime) return bot.sendMessage(msg.chat.id, 'Hali anime ma’lumotlari yaratilmagan. Avval nom va poster yuboring.');
    anime.status = status;
    anime.updatedAt = new Date().toISOString();
    await persist();
    const count = anime.episodes.length;
    activeUpload = null;
    await bot.sendMessage(msg.chat.id, (status === 'ongoing' ? '🔴 Davom etmoqda' : '✅ Yakunlangan') + ': ' + anime.title + '. Jami qismlar: ' + count + '. Anime katalogga saqlandi.', adminKeyboard());
  };

  bot.on('message', async msg => {
    if (!msg.from || !isAdmin(msg.from.id) || msg.chat.type !== 'private') return;
    const text = safeText(msg.text);
    if (text === '🎬 Anime yuklash') return beginUpload(msg);
    if (text === '🔗 Kanalni ulash') {
      channelBindingAdmin = { adminId: String(msg.from.id), chatId: msg.chat.id };
      return bot.sendMessage(msg.chat.id, 'Bot administrator bo‘lgan kanalingizga /bind xabarini yuboring.');
    }
    if (text === '❌ Bekor qilish' || text === '/cancel') {
      if (activeUpload?.adminId === String(msg.from.id)) activeUpload = null;
      return bot.sendMessage(msg.chat.id, 'Yuklash bekor qilindi.', adminKeyboard());
    }
    if (text === '🔴 Davom etmoqda') return finishUpload(msg, 'ongoing');
    if (text === '✅ Yakunlangan') return finishUpload(msg, 'completed');
    if (text === '/done') return finishUpload(msg, 'completed');
    if (text === '/ongoing') return finishUpload(msg, 'ongoing');
  });

  bot.on('channel_post', async msg => {
    try {
      const channelId = String(msg.chat.id);
      const text = safeText(msg.text || msg.caption);

      if (channelBindingAdmin && text === '/bind') {
        catalog.channelId = channelId;
        await persist();
        const chatId = channelBindingAdmin.chatId;
        channelBindingAdmin = null;
        await bot.sendMessage(chatId, '✅ Kanal muvaffaqiyatli ulandi. Endi «Anime yuklash» tugmasini bosib materiallarni shu kanalga yuborishingiz mumkin.', adminKeyboard());
        return;
      }

      if (!catalog.channelId || channelId !== String(catalog.channelId)) return;
      if (!activeUpload) return;
      if (activeUpload.step === 'title') {
        if (!msg.text || msg.photo || msg.video || msg.document) {
          await tellAdmin('Anime nomi matn ko‘rinishida kelishi kerak. Kanalga nomni oddiy xabar qilib yuboring.');
          return;
        }
        activeUpload.title = text;
        activeUpload.step = 'poster';
        await tellAdmin('✅ «' + text + '» nomi qabul qilindi. Endi poster rasmini kanalga yuboring yoki forward qiling.');
        return;
      }

      if (activeUpload.step === 'poster') {
        if (!msg.photo?.length) {
          await tellAdmin('Poster rasm bo‘lishi kerak. Rasmni kanalga yuboring yoki forward qiling.');
          return;
        }
        const photo = msg.photo[msg.photo.length - 1];
        const anime = {
          id: crypto.randomUUID().slice(0, 8),
          title: activeUpload.title,
          posterFileId: photo.file_id,
          status: 'ongoing',
          episodes: [],
          createdAt: new Date().toISOString()
        };
        catalog.anime.unshift(anime);
        activeUpload.animeId = anime.id;
        activeUpload.step = 'episodes';
        await persist();
        await tellAdmin('✅ Poster qabul qilindi. «' + anime.title + '» yaratildi (ID: ' + anime.id + '). Endi qismlarni bittalab kanalga yuboring yoki forward qiling. Har biri saqlangach tasdiq olasiz.');
        return;
      }

      if (activeUpload.step === 'episodes') {
        const media = msg.video || (msg.document?.mime_type?.startsWith('video/') ? msg.document : null);
        if (!media) {
          await tellAdmin('Qism video yoki video fayl bo‘lishi kerak. Videoni kanalga yuboring yoki forward qiling.');
          return;
        }
        const anime = catalog.anime.find(x => x.id === activeUpload.animeId);
        if (!anime) {
          activeUpload = null;
          return;
        }
        const number = anime.episodes.length + 1;
        anime.episodes.push({
          id: crypto.randomUUID().slice(0, 10),
          number,
          fileId: media.file_id,
          fileUniqueId: media.file_unique_id,
          duration: media.duration || null,
          caption: safeText(msg.caption) || number + '-qism',
          sourceChannelId: channelId,
          sourceMessageId: msg.message_id
        });
        await persist();
        await tellAdmin('✅ ' + number + '-qism qabul qilindi: ' + anime.title + '. Yana video yuboring yoki yuklash tugasa holatini tanlang.', statusKeyboard);
      }
    } catch (error) {
      console.error('Channel upload error:', error);
      await tellAdmin('Saqlashda xatolik yuz berdi. Shu materialni qayta yuborib ko‘ring.');
    }
  });

  bot.on('polling_error', error => console.error('Telegram polling:', error.message));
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

app.get('/api/health', (_req, res) => res.json({
  ok: true,
  botConfigured: Boolean(bot),
  catalogCount: catalog.anime.length,
  channelConnected: Boolean(catalog.channelId)
}));
app.get('/api/anime', (_req, res) => res.json(catalog.anime.map(({ episodes, posterFileId, ...anime }) => ({ ...anime, episodeCount: episodes.length }))));
app.get('/api/anime/:id', (req, res) => {
  const anime = catalog.anime.find(x => x.id === req.params.id);
  if (!anime) return res.status(404).json({ error: 'Anime topilmadi' });
  res.json({ ...anime, episodes: anime.episodes.map(({ fileId, ...episode }) => episode) });
});
app.get('/api/anime/:id/episodes/:episodeId/video', async (req, res) => {
  if (!bot) return res.status(503).json({ error: 'Bot sozlanmagan' });
  const anime = catalog.anime.find(x => x.id === req.params.id);
  const episode = anime?.episodes.find(x => x.id === req.params.episodeId);
  if (!episode) return res.status(404).json({ error: 'Qism topilmadi' });
  try {
    const fileUrl = await bot.getFileLink(episode.fileId);
    const upstream = await fetch(fileUrl);
    if (!upstream.ok || !upstream.body) return res.status(502).json({ error: 'Telegram faylini olish imkonsiz' });
    res.setHeader('Content-Type', upstream.headers.get('content-type') || 'video/mp4');
    if (upstream.headers.get('content-length')) res.setHeader('Content-Length', upstream.headers.get('content-length'));
    res.setHeader('Cache-Control', 'private, max-age=3600');
    Readable.fromWeb(upstream.body).on('error', () => res.destroy()).pipe(res);
  } catch (error) {
    console.error('Video stream error:', error);
    if (!res.headersSent) {
      const detail = error?.response?.body?.description || error?.message || '';
      const tooLarge = /file is too big|file_too_big/i.test(detail);
      res.status(502).json({ error: tooLarge
        ? 'Video hajmi Telegram standart API chegarasidan katta. Katta videolar uchun Local Bot API serverini ulang.'
        : 'Telegram faylini olish imkonsiz' });
    }
    else res.destroy();
  }
});
app.get('/api/admin/check', (req, res) => {
  const initData = req.header('x-telegram-init-data') || '';
  if (!verifyTelegramInitData(initData)) return res.status(401).json({ admin: false });
  const user = JSON.parse(new URLSearchParams(initData).get('user') || '{}');
  res.json({ admin: isAdmin(user.id) });
});
app.get('/api/poster/:id', async (req, res) => {
  if (!bot) return res.status(503).end();
  const anime = catalog.anime.find(x => x.id === req.params.id);
  if (!anime?.posterFileId) return res.status(404).end();
  try {
    const upstream = await fetch(await bot.getFileLink(anime.posterFileId));
    if (!upstream.ok) return res.status(502).end();
    res.setHeader('Content-Type', upstream.headers.get('content-type') || 'image/jpeg');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.end(Buffer.from(await upstream.arrayBuffer()));
  } catch { res.status(502).end(); }
});
app.use(express.static(path.join(root, 'dist')));
app.get('*', (_req, res) => res.sendFile(path.join(root, 'dist', 'index.html')));
app.listen(PORT, () => console.log('Yor Forger server listening on ' + PORT));
