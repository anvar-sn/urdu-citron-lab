import 'dotenv/config';
import type { Pool } from 'pg';
import {
  addAdminByTgId,
  getAllAdmins,
  hydrateShopFromDb,
  isAdminIdentity,
  removeAdminByTgId,
  saveToDbAndDisk,
  SUPER_ADMIN_TG_ID,
} from './shopStore.js';
import { getPlayerStatsByTgId, getRealLeaderboardData, recordReferral } from './playerStore.js';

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
      { command: 'start', description: '🚀 Sun’iy Intellekt Laboratoriyasi — Boshlash' },
      { command: 'top', description: '🏆 Urganch Davlat Universiteti TOP-20 Reyting / Рейтинг' },
      { command: 'stats', description: '📊 Mening natijalarim / Моя статистика' },
      { command: 'help', description: '📘 3D Lab & 1v1 Duel qo‘llanmasi / Помощь' },
      { command: 'id', description: '🆔 Mening Telegram ID raqamim / Мой ID' },
      { command: 'admin', description: '👑 Admin Panel (@anvar_sn)' },
    ],
  });
  await tgCall(token, 'setMyDescription', {
    description:
      '🏛 Urganch Davlat Universiteti (1935) · Sun’iy Intellekt Laboratoriyasi — Release 3.0\n\n' +
      'Talaba dasturchi pasportingiz, 3D Laboratoriya (Unitree Go2, Avtonom Dronlar, Gumanoid va Sapyor-Robot), 1v1 Kod Dueli va Urganch Davlat Universiteti Do‘koni!\n\n' +
      '«Start» tugmasini bosing — tilni tanlang va ilovani oching.',
  });
  await tgCall(token, 'setMyShortDescription', {
    short_description: 'Urganch Davlat Universiteti 1935 · Sun’iy Intellekt Laboratoriyasi — Release 3.0',
  });
  if (webappUrl.startsWith('https://')) {
    await tgCall(token, 'setChatMenuButton', {
      menu_button: {
        type: 'web_app',
        text: '🎮 Urganch Davlat Universiteti LAB',
        web_app: { url: webappUrl },
      },
    });
  }
}

function buildWelcomeText(_firstName: string, lang: BotLang, _webappUrl: string, refBy?: string): string {
  if (lang === 'RU') {
    return (
      `<b>Release 3.0</b> — УрГУ · Лаборатория искусственного интеллекта.\n\n` +
      `Сборка застряла на 99,9 %: ночью в кампус прорвались баги. Выполняй задания на зонах кампуса, собирай биты, прокачай героя до уровня 3.0 — и выкатим релиз вместе. Биты меняй на призы в лавке УрГУ.\n` +
      (refBy ? `\n🤝 Приглашение от <b>${refBy}</b>: +5 Бит при входе.\n` : '') +
      `\nНажми кнопку ниже. Приложение само покажет, с чего начать.`
    );
  }
  return (
    `<b>Release 3.0</b> — Urganch Davlat Universiteti · Sun’iy Intellekt Laboratoriyasi.\n\n` +
    `Yig‘ilish 99,9 % da to‘xtab qoldi: tunda kampusga baglar bostirib kirdi. Zonalarda topshiriqlarni bajar, bitlar yig‘, qahramoningni 3.0 darajaga ko‘tar — va relizni birga ishga tushiramiz. Bitlarni Urganch Davlat Universiteti do‘konida sovg‘alarga almashtir.\n` +
    (refBy ? `\n🤝 <b>${refBy}</b> taklifi: kirishda +5 Bit bonus.\n` : '') +
    `\nPastdagi tugmani bos. Ilova qayerdan boshlashni o‘zi ko‘rsatadi.`
  );
}

function isTelegramAdmin(userId?: number, username?: string): boolean {
  return isAdminIdentity(userId, username);
}

function buildMainKeyboard(lang: BotLang, webappUrl: string, refCode?: string) {
  const qs = new URLSearchParams();
  qs.set('lang', lang);
  qs.set('fromStart', '1');
  if (refCode) qs.set('ref', refCode);
  const launchUrl = webappUrl ? `${webappUrl}${webappUrl.includes('?') ? '&' : '?'}${qs.toString()}` : '';

  if (!launchUrl) return undefined;
  return {
    inline_keyboard: [
      [
        {
          text: lang === 'RU' ? 'Открыть Release 3.0' : 'Release 3.0 ni ochish',
          web_app: { url: launchUrl },
        },
      ],
    ],
  };
}

async function sendStartIntroVideoCard(
  token: string,
  chatId: number,
  firstName: string,
  lang: BotLang,
  webappUrl: string,
  refCode?: string
) {
  const caption = buildWelcomeText(firstName, lang, webappUrl, refCode);
  const markup = buildMainKeyboard(lang, webappUrl, refCode);

  if (webappUrl.startsWith('https://')) {
    const videoUrl = `${webappUrl.replace(/\/$/, '')}/assets/video/intro-${lang === 'RU' ? 'ru' : 'uz'}.mp4?v=hd8`;
    try {
      const vidRes = (await tgCall(token, 'sendVideo', {
        chat_id: chatId,
        video: videoUrl,
        width: 720,
        height: 1280,
        duration: lang === 'RU' ? 52 : 48,
        supports_streaming: true,
        caption,
        parse_mode: 'HTML',
        reply_markup: markup,
      })) as { ok?: boolean };
      if (vidRes?.ok) return;
    } catch {
      // fallback below
    }
  }

  await tgCall(token, 'sendMessage', {
    chat_id: chatId,
    text: caption,
    parse_mode: 'HTML',
    reply_markup: markup,
  });
}

function buildHelpText(lang: BotLang): string {
  if (lang === 'RU') {
    return (
      `📘 <b>Руководство Лаборатории искусственного интеллекта</b>\n\n` +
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
    `📘 <b>Sun’iy Intellekt Laboratoriyasi Qo‘llanmasi</b>\n\n` +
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

async function sendTopBoard(token: string, chatId: number, lang: BotLang, _pool?: Pool | null) {
  const realData = await getRealLeaderboardData(10);
  if (realData.leaderboard.length > 0) {
    const board = realData.leaderboard
      .map(
        (r, i) =>
          `${i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `${i + 1}.`} <b>${r.name}</b> — ${r.xp} XP · 🪙 ${r.bits}`
      )
      .join('\n');
    await tgCall(token, 'sendMessage', {
      chat_id: chatId,
      text:
        (lang === 'RU'
          ? `🏆 <b>УрГУ · Лаборатория искусственного интеллекта — Реальный ТОП-${realData.leaderboard.length}</b>\n\n`
          : `🏆 <b>Urganch Davlat Universiteti · Sun’iy Intellekt Laboratoriyasi — Real TOP-${realData.leaderboard.length} Reyting</b>\n\n`) +
        board,
      parse_mode: 'HTML',
    });
    return;
  }
  await tgCall(token, 'sendMessage', {
    chat_id: chatId,
    text:
      lang === 'RU'
        ? `🏆 <b>УрГУ · Лаборатория искусственного интеллекта — Реальный Рейтинг</b>\n\nПока никто не завершил первое задание. Откройте игру через /start и станьте #1!`
        : `🏆 <b>Urganch Davlat Universiteti · Sun’iy Intellekt Laboratoriyasi — Real Reyting</b>\n\nHozircha hali hech kim ro‘yxatdan o‘tib o‘yin boshlamagan. /start orqali kirib birinchi #1 o‘rinni egallang!`,
    parse_mode: 'HTML',
  });
}

export async function handleTelegramUpdate(
  update: TelegramUpdate,
  opts: { token?: string; webappUrl?: string; pool?: Pool | null }
): Promise<void> {
  const token = opts.token || process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return;

  await hydrateShopFromDb().catch(() => {});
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

    if (data.startsWith('cb:startlang:') || data === 'cb:lang:UZ' || data === 'cb:lang:RU') {
      const segs = data.split(':');
      const nextLang: BotLang = segs[2] === 'RU' ? 'RU' : 'UZ';
      const refCode = segs[3] || undefined;
      userLangPref.set(userId, nextLang);

      // Remove the tiny language picker message so the chat stays ultra-clean (just like School 21!)
      if (cq.message?.message_id) {
        await tgCall(token, 'deleteMessage', { chat_id: chatId, message_id: cq.message.message_id }).catch(() => {});
      }

      await sendStartIntroVideoCard(token, chatId, firstName, nextLang, webappUrl, refCode);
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
      text: (lang === 'RU' ? `👥 <b>Список админов Лаборатории искусственного интеллекта:</b>\n\n` : `👥 <b>Sun’iy Intellekt Laboratoriyasi Adminlar ro‘yxati:</b>\n\n`) + list,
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
    if (res.ok && res.config) {
      await saveToDbAndDisk(res.config);
    }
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
    if (res.ok && res.config) {
      await saveToDbAndDisk(res.config);
    }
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
    const rawRef = arg.startsWith('ref_') ? arg.slice(4) : arg ? arg : '';
    const refSafe = rawRef.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 24);
    const uzCb = refSafe ? `cb:startlang:UZ:${refSafe}` : 'cb:startlang:UZ';
    const ruCb = refSafe ? `cb:startlang:RU:${refSafe}` : 'cb:startlang:RU';

    // Real anti-cheat referral: award +10 Bit to inviter ONLY when a brand-new friend presses /start ref_<inviterId>
    const inviterId = /^\d+$/.test(refSafe) ? Number(refSafe) : 0;
    if (inviterId > 0 && userId > 0 && inviterId !== userId) {
      const refRes = await recordReferral(inviterId, userId);
      if (refRes.awarded) {
        const friendLabel = msg.from?.first_name || msg.from?.username || 'Yangi do‘st';
        await tgCall(token, 'sendMessage', {
          chat_id: inviterId,
          text:
            `🎉 <b>${refRes.totalRefs}-do‘stingiz</b> (${friendLabel}) taklifingiz orqali botga kirdi!\n` +
            `💰 Sizga <b>+${refRes.bonusBits} Bit</b> avtomatik qo‘shildi!\n` +
            `🤝 Jami taklif qilingan do‘stlar: <b>${refRes.totalRefs} ta</b>`,
          parse_mode: 'HTML',
        }).catch(() => {});
      }
    }

    // Step 1: Ultra-clean UZ / RU language selector -> Step 2 sends ONLY the voiced intro video + single open button!
    await tgCall(token, 'sendMessage', {
      chat_id: chatId,
      text: `🏛 <b>Release 3.0 · Urganch Davlat Universiteti</b>\n\nTilni tanlang / Выберите язык:`,
      parse_mode: 'HTML',
      reply_markup: {
        inline_keyboard: [
          [
            { text: '🇺🇿 O‘zbekcha', callback_data: uzCb },
            { text: '🇷🇺 Русский', callback_data: ruCb },
          ],
        ],
      },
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
    if (msg.from?.id) {
      const st = await getPlayerStatsByTgId(msg.from.id);
      if (st) {
        await tgCall(token, 'sendMessage', {
          chat_id: chatId,
          text:
            lang === 'RU'
              ? `📊 <b>${st.displayName} — Прогресс УрГУ · Лаборатория искусственного интеллекта</b>\n\n⚡ Всего XP: <b>${st.xp} XP</b> (LVL ${st.lvl.toFixed(1)})\n🪙 Баланс: <b>${senderIsAdmin ? '∞ Бит (Админ)' : `${st.bits} Бит`}</b>\n🤖 3D-комнат: <b>${st.completedRooms}</b> • ⚔️ Боссы: <b>${st.defeatedBosses}/5</b>`
              : `📊 <b>${st.displayName} — Urganch Davlat Universiteti · Sun’iy Intellekt Laboratoriyasi</b>\n\n⚡ Jami XP: <b>${st.xp} XP</b> (LVL ${st.lvl.toFixed(1)})\n🪙 Balans: <b>${senderIsAdmin ? '∞ Bit (Admin)' : `${st.bits} Bit`}</b>\n🤖 3D xonalar: <b>${st.completedRooms} ta</b> • ⚔️ Bosslar: <b>${st.defeatedBosses}/5</b>`,
          parse_mode: 'HTML',
        });
        return;
      }
    }
    await tgCall(token, 'sendMessage', {
      chat_id: chatId,
      text:
        lang === 'RU'
          ? `📊 Чтобы увидеть статистику, откройте платформу через /start и пройдите регистрацию!`
          : `📊 Natijalaringizni ko‘rish uchun avval /start orqali ilovani ochib ro‘yxatdan o‘ting!`,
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
  console.log('🤖 Urganch Davlat Universiteti · Sun’iy Intellekt Lab Telegram Bot (UZ/RU polling) ishga tushdi...');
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
