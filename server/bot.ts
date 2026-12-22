import 'dotenv/config';
import type { Pool } from 'pg';
import {
  addAdminByTgId,
  getAllAdmins,
  isAdminIdentity,
  removeAdminByTgId,
  SUPER_ADMIN_TG_ID,
} from './shopStore.js';

export type TelegramUpdate = {
  update_id: number;
  message?: {
    message_id: number;
    text?: string;
    chat: { id: number };
    from?: {
      id: number;
      first_name?: string;
      last_name?: string;
      username?: string;
      language_code?: string;
    };
  };
  callback_query?: {
    id: string;
    data?: string;
    from: {
      id: number;
      first_name?: string;
      username?: string;
      language_code?: string;
    };
    message?: {
      message_id: number;
      chat: { id: number };
    };
  };
};

type BotLang = 'UZ' | 'RU';
const userLangPref = new Map<number, BotLang>();

async function tgCall(token: string, method: string, body: Record<string, unknown>) {
  const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  return res.json();
}

export async function configureBotMenu(token: string, webappUrl: string) {
  await tgCall(token, 'setMyCommands', {
    commands: [
      { command: 'start', description: '🚀 CITRON LAB — O‘yinni boshlash / Старт' },
      { command: 'top', description: '🏆 UrDU TOP-20 Reyting / Рейтинг' },
      { command: 'stats', description: '📊 Mening natijalarim / Моя статистика' },
      { command: 'help', description: '📘 3D Lab & 1v1 Duel qo‘llanmasi / Помощь' },
      { command: 'id', description: '🆔 Mening Telegram ID raqamim / Мой ID' },
      { command: 'admin', description: '👑 Admin Panel (@anvar_sn)' },
    ],
  });
  if (webappUrl.startsWith('https://')) {
    await tgCall(token, 'setChatMenuButton', {
      menu_button: {
        type: 'web_app',
        text: '🎮 CITRON LAB',
        web_app: { url: webappUrl },
      },
    });
  }
}

function buildWelcomeText(firstName: string, lang: BotLang, webappUrl: string, refBy?: string): string {
  if (lang === 'RU') {
    return (
      `🏛 <b>УРГЕНЧСКИЙ ГОСУДАРСТВЕННЫЙ УНИВЕРСИТЕТ (1935) × CITRON LAB</b>\n\n` +
      `Привет, <b>${firstName}</b>! Сборка Релиза 3.0 застряла на <b>99,9%</b> — ночью на серверы кампуса прорвались баги!\n` +
      (refBy ? `\n🤝 Вы пришли по приглашению <b>${refBy}</b> — при входе получите <b>+5 Бит</b>!\n` : '') +
      `\n🤖 <b>CITRON Lab 3D ∞</b> — 6 этажей лабораторий: Дрон, Сапёр, <b>Робот-Пёс</b>, ESP32 IoT, <code>fly_over()</code>, <code>defuse()</code>, <code>scan()</code>!\n` +
      `⚔️ <b>IT Fighters ∞</b> — 5 тёмных аниме-боссов, Турнир и <b>Онлайн / 1v1 Дуэль</b> (Python / JS / C++ / Java / SQL)!\n` +
      `⌨️ <b>60с Type Fight</b> — битва печати кода против Боссов и Бесконечная волна!\n` +
      `🔥 <b>Герои LVL 0 → LVL 2 → Красный LVL 3</b> и студенческая Лавка УрГУ!\n\n` +
      (webappUrl
        ? `Нажмите кнопку ниже, чтобы запустить платформу:`
        : `⚠️ Укажите <code>WEBAPP_URL</code> в переменных окружения.`)
    );
  }
  return (
    `🏛 <b>URGANCH DAVLAT UNIVERSITETI (1935) × CITRON LAB</b>\n\n` +
    `Salom, <b>${firstName}</b>! Reliz 3.0 yig‘ilishi <b>99,9%</b> da to‘xtab qoldi — tunda kampus serverlariga baglar bostirib kirdi!\n` +
    (refBy ? `\n🤝 Siz <b>${refBy}</b> taklifi bilan kirdingiz — o‘yinga kirgach <b>+5 Bit</b> bonus olasiz!\n` : '') +
    `\n🤖 <b>CITRON Lab 3D ∞</b> — 6 qavatli 3D laboratoriya: Dron, Sapyor, <b>Robot Kuchuk</b>, ESP32 IoT, <code>fly_over()</code>, <code>defuse()</code>, <code>scan()</code>!\n` +
    `⚔️ <b>IT Fighters ∞</b> — 5 ta yovuz anime boss, Turnir va <b>Onlayn / 1v1 Duel</b> (Python / JS / C++ / Java / SQL)!\n` +
    `⌨️ <b>60s Type Fight</b> — Bosslarga qarshi kod terish jangi va Cheksiz to‘lqin!\n` +
    `🔥 <b>Qahramonlar (LVL 0 → LVL 2 → Qizil LVL 3)</b> va UrDU Talabalar Do‘koni!\n\n` +
    (webappUrl
      ? `Quyidagi tugmani bosib platformani ishga tushiring:`
      : `⚠️ <code>WEBAPP_URL</code> hali sozlanmagan (Vercel/env ga HTTPS manzil kiriting).`)
  );
}

function isTelegramAdmin(userId?: number, username?: string): boolean {
  return isAdminIdentity(userId, username);
}

function buildMainKeyboard(lang: BotLang, webappUrl: string, refCode?: string, isAdmin = false) {
  const launchUrl =
    webappUrl && refCode
      ? `${webappUrl}${webappUrl.includes('?') ? '&' : '?'}ref=${encodeURIComponent(refCode)}&intro=1`
      : webappUrl
        ? `${webappUrl}${webappUrl.includes('?') ? '&' : '?'}intro=1`
        : webappUrl;

  const rows: Array<Array<Record<string, unknown>>> = [];
  if (launchUrl) {
    rows.push([
      {
        text: lang === 'RU' ? '🚀 CITRON LAB — Начать (99,9% Интро)' : '🚀 CITRON LAB — Boshlash (99,9% Ovozli Intro)',
        web_app: { url: launchUrl },
      },
    ]);
  }
  if (isAdmin && webappUrl) {
    const adminUrl = `${webappUrl}${webappUrl.includes('?') ? '&' : '?'}tab=shop`;
    rows.push([
      {
        text: lang === 'RU' ? '👑 Админ: Управление Лавкой (∞ Бит)' : '👑 Admin: Do‘konni Boshqarish (∞ Bit)',
        web_app: { url: adminUrl },
      },
    ]);
  }
  rows.push([
    { text: lang === 'RU' ? '📘 Команды и 3D Lab' : '📘 Buyruqlar & 3D Lab', callback_data: 'cb:help' },
    { text: lang === 'RU' ? '🏆 ТОП Рейтинг' : '🏆 TOP Reyting', callback_data: 'cb:top' },
  ]);
  rows.push([
    { text: lang === 'UZ' ? '🇺🇿 O‘zbekcha ✓' : '🇺🇿 O‘zbekcha', callback_data: 'cb:lang:UZ' },
    { text: lang === 'RU' ? '🇷🇺 Русский ✓' : '🇷🇺 Русский', callback_data: 'cb:lang:RU' },
  ]);
  return { inline_keyboard: rows };
}

function buildHelpText(lang: BotLang): string {
  if (lang === 'RU') {
    return (
      `📘 <b>Руководство CITRON LAB 3D & IT Fighters</b>\n\n` +
      `<b>3D Робот-лаборатория (Task 1–10 + ∞):</b>\n` +
      `• <code>move_forward();</code> — шаг вперёд\n` +
      `• <code>turn_left();</code> / <code>turn_right();</code> — поворот на 90°\n` +
      `• <code>pick_up();</code> — взять Котика / Кофе / Батарею / Кабель\n` +
      `• <code>insert();</code> — доставить в терминал или домик\n` +
      `• <code>repeat(4) { move_forward(); }</code> — циклы\n` +
      `• <code>if (front_clear()) { ... }</code> / <code>while (!at_goal())</code> — сенсоры\n` +
      `• 🔐 <b>Код-Взлом</b> — решите задачу и отключите красные лазеры (+2 Бит)!\n\n` +
      `<b>IT Fighters (2 Игрока на 1 экране):</b>\n` +
      `Игрок 1: клавиши <code>1 2 3 4</code> • Игрок 2: клавиши <code>J K L ;</code> (или касанием на телефоне)!\n\n` +
      `Команды: /start • /top • /stats • /help`
    );
  }
  return (
    `📘 <b>CITRON LAB 3D & IT Fighters Qo‘llanmasi</b>\n\n` +
    `<b>3D Robot Laboratoriya (Task 1–10 + ∞ cheksiz):</b>\n` +
    `• <code>move_forward();</code> — 1 katak oldinga\n` +
    `• <code>turn_left();</code> / <code>turn_right();</code> — 90° burilish\n` +
    `• <code>pick_up();</code> — Mushukcha / Kofe / Batareya / Kabel olish\n` +
    `• <code>insert();</code> — terminal yoki uyaga joylash\n` +
    `• <code>repeat(4) { move_forward(); }</code> — sikllar\n` +
    `• <code>if (front_clear()) { ... }</code> / <code>while (!at_goal())</code> — aqlli sensorlar\n` +
    `• 🔐 <b>Kod-Xak</b> — dasturlash savolini yechib qizil lazerlarni o‘chiring (+2 Bit)!\n\n` +
    `<b>IT Fighters (1 ekranda 2 O‘yinchi):</b>\n` +
    `1-o‘yinchi: <code>1 2 3 4</code> • 2-o‘yinchi: <code>J K L ;</code> (yoki telefonda bir vaqtda bosib)!\n\n` +
    `Buyruqlar: /start • /top • /stats • /help`
  );
}

async function sendTopBoard(token: string, chatId: number, lang: BotLang, pool?: Pool | null) {
  if (pool) {
    try {
      const res = await pool.query(
        `SELECT display_name, total_xp FROM users ORDER BY total_xp DESC, updated_at ASC LIMIT 10`
      );
      if (res.rows.length > 0) {
        const board = res.rows
          .map(
            (r: { display_name: string; total_xp: number }, i: number) =>
              `${i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `${i + 1}.`} <b>${r.display_name}</b> — ${r.total_xp} XP`
          )
          .join('\n');
        await tgCall(token, 'sendMessage', {
          chat_id: chatId,
          text:
            (lang === 'RU' ? `🏆 <b>УрГУ × CITRON LAB — ТОП-10 Рейтинг</b>\n\n` : `🏆 <b>UrDU × CITRON LAB — TOP-10 Reyting</b>\n\n`) +
            board,
          parse_mode: 'HTML',
        });
        return;
      }
    } catch {
      // fallback below
    }
  }
  await tgCall(token, 'sendMessage', {
    chat_id: chatId,
    text:
      lang === 'RU'
        ? `🏆 <b>УрГУ × CITRON LAB — ТОП Рейтинг</b>\n\n🥇 <b>Javohir R.</b> (гр. 221) — 185 XP\n🥈 <b>Madina A.</b> (гр. 214) — 152 XP\n🥉 <b>Bexruz K.</b> (гр. 223) — 128 XP\n\nОткройте игру через /start и займите 1-е место!`
        : `🏆 <b>UrDU × CITRON LAB — TOP Reyting</b>\n\n🥇 <b>Javohir R.</b> (221-guruh) — 185 XP\n🥈 <b>Madina A.</b> (214-guruh) — 152 XP\n🥉 <b>Bexruz K.</b> (223-guruh) — 128 XP\n\n/start orqali o‘yinga kirib 1-o‘rinni egallang!`,
    parse_mode: 'HTML',
  });
}

export async function handleTelegramUpdate(
  update: TelegramUpdate,
  opts: { token?: string; webappUrl?: string; pool?: Pool | null }
): Promise<void> {
  const token = opts.token || process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return;

  const webappUrl = (opts.webappUrl || process.env.WEBAPP_URL || '').trim();

  // Handle Inline Callback Buttons (UZ/RU toggle, Help, Top)
  if (update.callback_query) {
    const cq = update.callback_query;
    const chatId = cq.message?.chat.id;
    const userId = cq.from.id;
    const data = cq.data || '';
    const firstName = cq.from.first_name || 'Anvarbek';

    await tgCall(token, 'answerCallbackQuery', { callback_query_id: cq.id });
    if (!chatId) return;

    if (data === 'cb:lang:UZ' || data === 'cb:lang:RU') {
      const nextLang: BotLang = data.endsWith('RU') ? 'RU' : 'UZ';
      userLangPref.set(userId, nextLang);
      const cqIsAdmin = isTelegramAdmin(cq.from.id, cq.from.username);
      await tgCall(token, 'sendMessage', {
        chat_id: chatId,
        text: buildWelcomeText(firstName, nextLang, webappUrl),
        parse_mode: 'HTML',
        reply_markup: buildMainKeyboard(nextLang, webappUrl, undefined, cqIsAdmin),
      });
      return;
    }

    const lang: BotLang = userLangPref.get(userId) || (cq.from.language_code === 'ru' ? 'RU' : 'UZ');
    if (data === 'cb:help') {
      await tgCall(token, 'sendMessage', { chat_id: chatId, text: buildHelpText(lang), parse_mode: 'HTML' });
      return;
    }
    if (data === 'cb:top') {
      await sendTopBoard(token, chatId, lang, opts.pool);
      return;
    }
    return;
  }

  const msg = update.message;
  if (!msg?.text) return;

  const chatId = msg.chat.id;
  const userId = msg.from?.id || chatId;
  const lang: BotLang = userLangPref.get(userId) || (msg.from?.language_code === 'ru' ? 'RU' : 'UZ');
  const text = msg.text.trim();
  const parts = text.split(/\s+/);
  const cmd = parts[0].split('@')[0].toLowerCase();
  const arg = parts[1] || '';
  const firstName = msg.from?.first_name || 'Anvarbek';
  const senderIsAdmin = isTelegramAdmin(msg.from?.id, msg.from?.username);

  if (cmd === '/id' || cmd === '/myid') {
    await tgCall(token, 'sendMessage', {
      chat_id: chatId,
      text:
        lang === 'RU'
          ? `🆔 <b>Ваш Telegram ID:</b> <code>${userId}</code>\n` +
            (msg.from?.username ? `👤 Username: @${msg.from.username}\n` : '') +
            `🛡 Статус: <b>${senderIsAdmin ? (userId === SUPER_ADMIN_TG_ID ? '👑 Главный Админ (∞ Бит)' : '👑 Администратор (∞ Бит)') : '🎓 Студент'}</b>\n\n` +
            `Чтобы назначить вас админом, отправьте этот ID главному админу (@anvar_sn).`
          : `🆔 <b>Sizning Telegram ID raqamingiz:</b> <code>${userId}</code>\n` +
            (msg.from?.username ? `👤 Username: @${msg.from.username}\n` : '') +
            `🛡 Holat: <b>${senderIsAdmin ? (userId === SUPER_ADMIN_TG_ID ? '👑 Bosh Admin (∞ Bit)' : '👑 Admin (∞ Bit)') : '🎓 Talaba'}</b>\n\n` +
            `Admin sifatida tayinlanish uchun ushbu ID raqamni bosh adminga (@anvar_sn) yuboring.`,
      parse_mode: 'HTML',
    });
    return;
  }

  if (cmd === '/admin') {
    if (!senderIsAdmin) {
      await tgCall(token, 'sendMessage', {
        chat_id: chatId,
        text:
          lang === 'RU'
            ? `⛔ Эта команда доступна только администраторам.\n🆔 Ваш Telegram ID: <code>${userId}</code>`
            : `⛔ Bu buyruq faqat adminlar uchun ochiq.\n🆔 Sizning Telegram ID: <code>${userId}</code>`,
        parse_mode: 'HTML',
      });
      return;
    }
    const adminUrl = webappUrl ? `${webappUrl}${webappUrl.includes('?') ? '&' : '?'}tab=shop` : '';
    const totalAdmins = getAllAdmins().length;
    await tgCall(token, 'sendMessage', {
      chat_id: chatId,
      text:
        lang === 'RU'
          ? `👑 <b>Добро пожаловать, Администратор!</b>\n` +
            `🆔 ID: <code>${userId}</code>${msg.from?.username ? ` (@${msg.from.username})` : ''}\n` +
            `✅ Баланс: <b>∞ Бит (безлимит)</b> • Админов: <b>${totalAdmins}</b>\n\n` +
            `🛍 В разделе «Лавка» вы можете менять цены, фото, товары и <b>назначать новых админов по Telegram ID</b>!\n\n` +
            `Команды в чате:\n` +
            `• <code>/addadmin 123456789 Имя</code> — назначить админа по ID\n` +
            `• <code>/deladmin 123456789</code> — снять админа\n` +
            `• <code>/admins</code> — список всех админов`
          : `👑 <b>Xush kelibsiz, Admin!</b>\n` +
            `🆔 ID: <code>${userId}</code>${msg.from?.username ? ` (@${msg.from.username})` : ''}\n` +
            `✅ Balans: <b>∞ Bit (cheksiz)</b> • Adminlar: <b>${totalAdmins} ta</b>\n\n` +
            `🛍 «Do‘kon» panelida narx, rasm, mahsulotlar va <b>yangi adminlarni Telegram ID orqali tayinlash</b> mumkin!\n\n` +
            `Tezkor buyruqlar:\n` +
            `• <code>/addadmin 123456789 Ism</code> — ID orqali admin tayinlash\n` +
            `• <code>/deladmin 123456789</code> — admindan olish\n` +
            `• <code>/admins</code> — barcha adminlar ro‘yxati`,
      parse_mode: 'HTML',
      reply_markup: adminUrl
        ? {
            inline_keyboard: [
              [
                {
                  text: lang === 'RU' ? '⚙️ Открыть панель Лавки и Админов (∞ Бит)' : '⚙️ Do‘kon & Adminlar Panelini Ochish (∞ Bit)',
                  web_app: { url: adminUrl },
                },
              ],
            ],
          }
        : undefined,
    });
    return;
  }

  if (cmd === '/admins') {
    if (!senderIsAdmin) {
      await tgCall(token, 'sendMessage', {
        chat_id: chatId,
        text: lang === 'RU' ? '⛔ Доступно только администраторам.' : '⛔ Faqat adminlar uchun.',
      });
      return;
    }
    const list = getAllAdmins()
      .map(
        (a, i) =>
          `${i + 1}. ${a.role === 'super' ? '👑' : '🛡'} <code>${a.tgId}</code>` +
          (a.username ? ` (@${a.username})` : '') +
          (a.label ? ` — ${a.label}` : '')
      )
      .join('\n');
    await tgCall(token, 'sendMessage', {
      chat_id: chatId,
      text: (lang === 'RU' ? `👥 <b>Список админов CITRON LAB:</b>\n\n` : `👥 <b>CITRON LAB Adminlar ro‘yxati:</b>\n\n`) + list,
      parse_mode: 'HTML',
    });
    return;
  }

  if (cmd === '/addadmin') {
    if (!senderIsAdmin) {
      await tgCall(token, 'sendMessage', {
        chat_id: chatId,
        text: lang === 'RU' ? '⛔ Доступно только администраторам.' : '⛔ Faqat adminlar uchun.',
      });
      return;
    }
    const targetId = arg;
    const restLabel = parts.slice(2).join(' ').trim();
    const actor = msg.from?.username ? `@${msg.from.username}` : `ID:${userId}`;
    const res = addAdminByTgId(targetId, undefined, restLabel || undefined, actor);
    await tgCall(token, 'sendMessage', {
      chat_id: chatId,
      text: res.ok
        ? lang === 'RU'
          ? `✅ <b>Админ назначен!</b>\n🆔 Telegram ID: <code>${res.entry?.tgId}</code>\nТеперь у него есть <b>∞ Бит</b> и управление Лавкой.`
          : `✅ <b>Yangi admin tayinlandi!</b>\n🆔 Telegram ID: <code>${res.entry?.tgId}</code>\nEndi unga avtomatik <b>∞ Bit</b> va Do‘kon boshqaruvi ochildi.`
        : `⚠️ ${res.error}\nMisol: <code>/addadmin 123456789 O‘qituvchi</code>`,
      parse_mode: 'HTML',
    });
    return;
  }

  if (cmd === '/deladmin') {
    if (!senderIsAdmin) {
      await tgCall(token, 'sendMessage', {
        chat_id: chatId,
        text: lang === 'RU' ? '⛔ Доступно только администраторам.' : '⛔ Faqat adminlar uchun.',
      });
      return;
    }
    const actor = msg.from?.username ? `@${msg.from.username}` : `ID:${userId}`;
    const res = removeAdminByTgId(arg, actor);
    await tgCall(token, 'sendMessage', {
      chat_id: chatId,
      text: res.ok
        ? lang === 'RU'
          ? `🗑 Админ <code>${arg}</code> удалён.`
          : `🗑 ID <code>${arg}</code> adminlar ro‘yxatidan olib tashlandi.`
        : `⚠️ ${res.error}`,
      parse_mode: 'HTML',
    });
    return;
  }

  if (cmd === '/start') {
    const refCode = arg.startsWith('ref_') ? arg.slice(4) : arg ? arg : undefined;
    await tgCall(token, 'sendMessage', {
      chat_id: chatId,
      text: buildWelcomeText(firstName, lang, webappUrl, refCode),
      parse_mode: 'HTML',
      reply_markup: buildMainKeyboard(lang, webappUrl, refCode, senderIsAdmin),
    });
    return;
  }

  if (cmd === '/help') {
    await tgCall(token, 'sendMessage', {
      chat_id: chatId,
      text: buildHelpText(lang),
      parse_mode: 'HTML',
    });
    return;
  }

  if (cmd === '/stats') {
    if (opts.pool && msg.from?.id) {
      try {
        const res = await opts.pool.query(
          `SELECT u.display_name, u.total_xp, COUNT(p.level_id) FILTER (WHERE p.completed) AS done
           FROM users u
           LEFT JOIN progress p ON p.user_id = u.id
           WHERE u.telegram_id = $1
           GROUP BY u.id`,
          [msg.from.id]
        );
        if (res.rows[0]) {
          const row = res.rows[0];
          await tgCall(token, 'sendMessage', {
            chat_id: chatId,
            text:
              lang === 'RU'
                ? `📊 <b>${row.display_name} — Прогресс CITRON LAB</b>\n\n✅ Пройдено 3D-комнат: <b>${row.done}</b>\n⚡ Всего XP: <b>${row.total_xp} XP</b>`
                : `📊 <b>${row.display_name} — CITRON LAB Natijasi</b>\n\n✅ Bajarilgan 3D xonalar: <b>${row.done} ta</b>\n⚡ Jami XP: <b>${row.total_xp} XP</b>`,
            parse_mode: 'HTML',
          });
          return;
        }
      } catch {
        // fallback below
      }
    }
    await tgCall(token, 'sendMessage', {
      chat_id: chatId,
      text:
        lang === 'RU'
          ? `📊 Чтобы увидеть статистику, откройте CITRON LAB через /start и пройдите первую задачу!`
          : `📊 Natijalaringizni ko‘rish uchun avval /start orqali CITRON LAB o‘yinini ochib birinchi vazifani bajaring!`,
    });
    return;
  }

  if (cmd === '/top') {
    await sendTopBoard(token, chatId, lang, opts.pool);
  }
}

// Standalone long-polling mode when executed directly (`npm run bot`)
const isDirectRun = process.argv[1] && process.argv[1].replace(/\\/g, '/').endsWith('server/bot.ts');
if (isDirectRun) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const webappUrl = (process.env.WEBAPP_URL || '').trim();
  if (!token) {
    console.error('❌ TELEGRAM_BOT_TOKEN .env faylda ko‘rsatilmagan.');
    process.exit(1);
  }
  console.log('🤖 UrDU × CITRON LAB Telegram Bot (UZ/RU polling) ishga tushdi...');
  configureBotMenu(token, webappUrl).catch(() => {});
  let offset = 0;
  const poll = async () => {
    try {
      const res = await fetch(`https://api.telegram.org/bot${token}/getUpdates?timeout=25&offset=${offset}`);
      const data = (await res.json()) as { ok?: boolean; result?: TelegramUpdate[] };
      if (data.ok && Array.isArray(data.result)) {
        for (const upd of data.result) {
          offset = Math.max(offset, upd.update_id + 1);
          await handleTelegramUpdate(upd, { token, webappUrl });
        }
      }
    } catch (err) {
      console.error('Bot polling error:', err);
      await new Promise(r => setTimeout(r, 3000));
    }
    setImmediate(poll);
  };
  void poll();
}
