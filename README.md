# YOR FORGER

Telegram Mini App uchun anime katalogi va Telegram admin-boti. Anime nomi, poster va video qismlar bitta ulangan Telegram kanalidan qabul qilinadi; boshqaruv va tasdiqlar adminning shaxsiy bot chatida bo‘ladi.

## Ishga tushirish
1. Node.js 20+ o‘rnating.
2. `npm install`
3. `.env.example` faylidan `.env` yarating.
4. `BOT_TOKEN`, `ADMIN_IDS`, `WEBAPP_URL` qiymatlarini kiriting.
5. `npm run build && npm start`

## Telegram kanal orqali anime yuklash

### Bir martalik sozlash
1. Botni materiallar keladigan Telegram kanaliga administrator qilib qo‘shing.
2. Bot bilan shaxsiy chatda `/start` bosing.
3. **🔗 Kanalni ulash** tugmasini bosing.
4. Bot ko‘rsatmasidan so‘ng o‘sha kanalda oddiy post sifatida `/bind` yuboring.
5. Bot shaxsiy chatda kanal ulanganini tasdiqlaydi. Kanal ID katalog faylida saqlanadi.

### Har bir anime uchun
1. Shaxsiy bot chatida **🎬 Anime yuklash** tugmasini bosing.
2. Anime nomini ulangan kanalga oddiy matn qilib yuboring yoki boshqa kanaldan ulangan kanalga forward qiling.
3. Poster rasmini shu kanalga yuboring yoki forward qiling.
4. Har bir epizodni video yoki video fayl ko‘rinishida shu kanalga bittalab yuboring/forward qiling.
5. Har bir qism qabul qilinganda bot shaxsiy chatga tasdiq va qism raqamini yuboradi.
6. Yuklash tugagach shaxsiy bot chatida **🔴 Davom etmoqda** yoki **✅ Yakunlangan** tugmasini tanlang.

Mavjud animega qismlar qo‘shish: `/add ANIME_ID`. Jarayonni bekor qilish: **❌ Bekor qilish** yoki `/cancel`.

**Muhim cheklov:** Telegram kanal postlari orqali bot odatda postni qaysi shaxsiy admin forward qilganini aniqlay olmaydi. Shu sababli bir vaqtda faqat bitta anime yuklash jarayoni faol bo‘ladi. Bir necha admin bir vaqtda kanalga material yubormasligi kerak. Bot faqat ulangan kanal postlarini qabul qiladi.

## Railway environment
Quyidagi o‘zgaruvchilarni sozlang:
- `BOT_TOKEN` — BotFather bergan token (faqat Railway Variables ichida saqlang).
- `ADMIN_IDS` — admin Telegram ID raqamlari, vergul bilan ajratiladi.
- `WEBAPP_URL` — Telegram Mini App uchun HTTPS domen.
- `DATA_DIR=/data` — katalog JSON fayli uchun Railway persistent volume yo‘li.

`/data` uchun persistent volume ulang. Bot tokenini GitHub'ga yoki chatga joylamang. Bitta bot tokeni bilan bir vaqtda faqat bitta polling server ishlasin.

## API
- `GET /api/health` — server va kanal sozlamasi holati.
- `GET /api/anime` — anime katalogi.
- `GET /api/anime/:id` — anime va epizodlar.
- `GET /api/anime/:id/episodes/:episodeId/video` — Telegramdagi videoni oqimda uzatish.
- `GET /api/poster/:id` — anime posteri.
- `GET /api/admin/check` — Telegram Mini App initData tekshiruvi.

## Ma’lumotlarni saqlash
Anime, poster file_id, epizodlar va ulangan kanal ID qiymatlari `catalog.json` faylida saqlanadi. Railway qayta ishga tushganda ma’lumotlar yo‘qolmasligi uchun persistent volume shart.
