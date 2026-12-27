# YOR FORGER

Telegram Mini App uchun anime katalogi va Telegram admin-boti.

## Ishga tushirish
1. Node.js 20+ o‘rnating.
2. `npm install`
3. `.env.example` faylidan `.env` yarating.
4. `BOT_TOKEN`, `ADMIN_IDS`, `WEBAPP_URL` qiymatlarini kiriting.
5. `npm run build && npm start`

## Telegram admin buyruqlari
- `/new` — yangi anime yaratish; bot nom va poster so‘raydi.
- Poster yuborilgach videolarni ketma-ket yuboring.
- `/done` — anime yakunlangan deb belgilanadi.
- `/ongoing` — anime davom etmoqda deb belgilanadi.
- `/add ANIME_ID` — mavjud animega yangi qismlar qo‘shish.
- `/cancel` — joriy yuklashni bekor qilish.

Bot faqat `ADMIN_IDS` ro‘yxatidagi Telegram foydalanuvchilaridan admin buyruqlarini qabul qiladi. Anime va video Telegram file_id qiymatlari JSON katalogida saqlanadi. Hostingda `DATA_DIR` ni doimiy diskka ulang.

## Railway environment
`BOT_TOKEN`, `ADMIN_IDS`, `WEBAPP_URL`, `DATA_DIR=/data` ni sozlang va /data uchun persistent volume ulang. Domen HTTPS bo‘lishi kerak. Bot tokenini GitHub'ga yoki chatga joylamang.

## API
- `GET /api/health`
- `GET /api/anime`
- `GET /api/anime/:id`
- `GET /api/anime/:id/episodes/:episodeId/video`
- `GET /api/admin/check` (Telegram Mini App initData tekshiruvi)
