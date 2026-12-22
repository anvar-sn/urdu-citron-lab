# CITRON LAB — 3D Izometrik Robot Dasturlash O‘yini & Telegram Mini App

**CITRON LAB** — Three.js 3D izometrik laboratoriya muhitida robotni kod buyruqlari (`move_forward()`, `turn_left()`, `turn_right()`, `pick_up()`, `insert()`) orqali boshqarish o‘yini va Telegram Mini App.

## Imkoniyatlar
- **OS Desktop Menyu**: `Anvarbek / Amaliyotchi • CITRON LAB`, jonli 3 soatlik taymer, `Vazifalar`, `Bonus`, `Rasmlar`, `Qo'llanma`, `Sozlamalar`, `Yakunlash`, UUID `copy ID` va `Progress (0/10 • 0/100XP)` paneli.
- **10 ta 3D Sinov Xonasi (`S-021` — `S-030`)**: barcha bosqichlar BFS algoritmi bilan matematik tekshirilgan; `BEWARE ACID` posteri, yonib turuvchi kislota kataklari, 6 ta LED server stoykalari, stol ustidagi sariq kartridjlar va terminal kiosklari.
- **Interaktiv Kod Muharriri**: qator raqamlari, tanlangan satrda qizil `×` o‘chirish tugmasi, `3XP / 2XP / 1XP` optimal kod chiziqlari va bloklangan `???` buyruq tugmalari.
- **Kurator va Mushukcha Xabarlari**: yuqoridagi jonli bildirishnomalar va chat oynasi.
- **G‘alaba Oynasi (`Task X : completed`)**: 10 ta yashil XP kvadrati va batafsil ball jadvali.
- **Express Backend + PostgreSQL + Telegram Bot**: Telegram `initData` HMAC-SHA256 tekshiruvi, server-tomonlama anti-cheat tekshiruv va `/start` WebApp tugmasi.

## Lokal Ishga Tushirish
```bash
npm install
npm run dev
```
Brauzerda oching: `http://localhost:5173`

Backend va Telegram Bot uchun `.env.example` dan `.env` yarating:
```bash
npm run dev:server
npm run bot
```
