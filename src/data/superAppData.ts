import type { Language } from '../game';
import type { ConcreteCodeLang } from './questionEngine';

export type { CodeLang } from './questionEngine';

export type HeroDef = {
  id: string;
  name: { UZ: string; RU: string };
  role: { UZ: string; RU: string };
  weaponTag: { UZ: string; RU: string };
  image: string;
  imageLvl2: string;
  imageLvl3: string;
  accent: string;
  baseAtk: number;
  baseMana: number;
  /** 0 = free starter hero; >0 = unlockable with Bits! */
  priceBits: number;
  perk: { UZ: string; RU: string };
};

export function getHeroTierImage(hero: HeroDef, tier: 1 | 2 | 3): string {
  if (tier >= 3) return hero.imageLvl3;
  if (tier === 2) return hero.imageLvl2;
  return hero.image;
}

export const HEROES: HeroDef[] = [
  {
    id: 'casual',
    name: { UZ: 'Vaybkoder', RU: 'Вайбкодер' },
    role: { UZ: 'Boshlang‘ich Frontend', RU: 'Стартовый фронтенд' },
    weaponTag: { UZ: 'KLAVIATURA', RU: 'КЛАВИАТУРА' },
    image: '/assets/hero-casual.png',
    imageLvl2: '/assets/hero-casual-lvl2.png',
    imageLvl3: '/assets/hero-casual-lvl3.png',
    accent: '#38bdf8',
    baseAtk: 15,
    baseMana: 15,
    priceBits: 0,
    perk: { UZ: 'Bepul boshlang‘ich qahramon', RU: 'Бесплатный стартовый герой' },
  },
  {
    id: 'witch',
    name: { UZ: 'Sehrgar Qiz', RU: 'Маг-Алхимик' },
    role: { UZ: 'Boshlang‘ich Data & AI', RU: 'Стартовый Data & AI' },
    weaponTag: { UZ: 'ZUMRAD TAYOQ', RU: 'ИЗУМРУДНЫЙ ПОСОХ' },
    image: '/assets/hero-witch.png',
    imageLvl2: '/assets/hero-witch-lvl2.png',
    imageLvl3: '/assets/hero-witch-lvl3.png',
    accent: '#4ade80',
    baseAtk: 14,
    baseMana: 18,
    priceBits: 0,
    perk: { UZ: 'Bepul boshlang‘ich qahramon', RU: 'Бесплатный стартовый герой' },
  },
  {
    id: 'mage',
    name: { UZ: 'Kod Sehrgari', RU: 'Маг Кода' },
    role: { UZ: 'Algoritm ustasi', RU: 'Мастер алгоритмов' },
    weaponTag: { UZ: 'SEHRLI TAYOQ', RU: 'МАГИЯ КОДА' },
    image: '/assets/hero-mage.png',
    imageLvl2: '/assets/hero-mage-lvl2.png',
    imageLvl3: '/assets/hero-mage-lvl3.png',
    accent: '#a855f7',
    baseAtk: 17,
    baseMana: 22,
    priceBits: 25,
    perk: { UZ: '+4 MANA • 2× Super zarba tez to‘ladi', RU: '+4 MANA • Быстрый заряд супер-удара' },
  },
  {
    id: 'samurai',
    name: { UZ: 'Samuray', RU: 'Самурай' },
    role: { UZ: 'Aniq sintaksis', RU: 'Точный синтаксис' },
    weaponTag: { UZ: 'KATANA', RU: 'КАТАНА' },
    image: '/assets/hero-samurai.png',
    imageLvl2: '/assets/hero-samurai-lvl2.png',
    imageLvl3: '/assets/hero-samurai-lvl3.png',
    accent: '#c084fc',
    baseAtk: 21,
    baseMana: 16,
    priceBits: 45,
    perk: { UZ: '+6 ATK • Bosslarga kuchli zarba', RU: '+6 ATK • Мощный удар по боссам' },
  },
  {
    id: 'ninja',
    name: { UZ: 'Nindzya', RU: 'Ниндзя' },
    role: { UZ: 'Bag ovchisi', RU: 'Охотник за багами' },
    weaponTag: { UZ: 'QO‘SH XANJAR', RU: 'ПАРНЫЕ КЛИНКИ' },
    image: '/assets/hero-ninja.png',
    imageLvl2: '/assets/hero-ninja-lvl2.png',
    imageLvl3: '/assets/hero-ninja-lvl3.png',
    accent: '#22d3ee',
    baseAtk: 24,
    baseMana: 18,
    priceBits: 70,
    perk: { UZ: '+9 ATK • Kritik kombo ustasi', RU: '+9 ATK • Мастер крит-комбо' },
  },
  {
    id: 'cyber',
    name: { UZ: 'Kiberqo‘riqchi', RU: 'Киберстраж' },
    role: { UZ: 'UrDU Elita Me’mori', RU: 'Элитный архитектор УрГУ' },
    weaponTag: { UZ: 'BLASTER', RU: 'БЛАСТЕР' },
    image: '/assets/hero-cyber.png',
    imageLvl2: '/assets/hero-cyber-lvl2.png',
    imageLvl3: '/assets/hero-cyber-lvl3.png',
    accent: '#38e89e',
    baseAtk: 27,
    baseMana: 25,
    priceBits: 100,
    perk: { UZ: '+12 ATK / +10 MANA • Elita qahramon', RU: '+12 ATK / +10 MANA • Элитный герой' },
  },
];

export type ArenaTheme = {
  id: 'cyber_city' | 'crystal_cave' | 'space_station';
  name: { UZ: string; RU: string };
  bgImage: string;
  gradient: string;
  floorColor: string;
  accentLeft: string;
  accentRight: string;
};

export const ARENA_THEMES: ArenaTheme[] = [
  {
    id: 'crystal_cave',
    name: { UZ: 'Kristall G‘or', RU: 'Кристальная пещера' },
    bgImage: '/assets/banner-fighters.jpg',
    gradient: 'radial-gradient(circle at 18% 55%, rgba(56, 232, 158, 0.32), transparent 46%), radial-gradient(circle at 82% 55%, rgba(168, 85, 247, 0.36), transparent 46%), linear-gradient(180deg, #130f26 0%, #1c193b 62%, #0c1724 100%)',
    floorColor: '#38e89e',
    accentLeft: '#38e89e',
    accentRight: '#c084fc',
  },
  {
    id: 'cyber_city',
    name: { UZ: 'Neon Kiber Shahar', RU: 'Неоновый Киберград' },
    bgImage: '/assets/banner-typing.jpg',
    gradient: 'radial-gradient(circle at 22% 40%, rgba(56, 189, 248, 0.28), transparent 45%), radial-gradient(circle at 78% 40%, rgba(244, 63, 94, 0.3), transparent 45%), linear-gradient(180deg, #0b1124 0%, #1f1238 64%, #09131d 100%)',
    floorColor: '#38bdf8',
    accentLeft: '#38bdf8',
    accentRight: '#f43f5e',
  },
  {
    id: 'space_station',
    name: { UZ: 'Koinot Stansiyasi', RU: 'Космическая станция' },
    bgImage: '/assets/banner-robot3d.jpg',
    gradient: 'radial-gradient(circle at 50% 25%, rgba(168, 85, 247, 0.35), transparent 55%), radial-gradient(circle at 18% 75%, rgba(45, 212, 191, 0.25), transparent 42%), linear-gradient(180deg, #090b1a 0%, #191338 60%, #0d1626 100%)',
    floorColor: '#c084fc',
    accentLeft: '#a855f7',
    accentRight: '#38e89e',
  },
];

export type BugBoss = {
  id: number;
  name: string;
  tier: 1 | 2 | 3 | 4 | 5;
  subtitle: { UZ: string; RU: string };
  hp: number;
  dmg: number;
  bitReward: number;
  atkBonus: number;
  color: string;
  icon: string;
  image: string;
};

export const BUG_BOSSES: BugBoss[] = [
  {
    id: 1,
    name: 'Syntax Slime',
    tier: 1,
    subtitle: { UZ: '1-zal • Boshlang‘ich sintaksis', RU: '1 зал • Базовый синтаксис' },
    hp: 65,
    dmg: 14,
    bitReward: 4,
    atkBonus: 2,
    color: '#4ade80',
    icon: '🦠',
    image: '/assets/boss-slime.png',
  },
  {
    id: 2,
    name: 'Loop Gremlin',
    tier: 2,
    subtitle: { UZ: '2-zal • Sikllar va massivlar', RU: '2 зал • Циклы и массивы' },
    hp: 85,
    dmg: 16,
    bitReward: 5,
    atkBonus: 2,
    color: '#facc15',
    icon: '👾',
    image: '/assets/boss-gremlin.png',
  },
  {
    id: 3,
    name: 'Null Phantom',
    tier: 3,
    subtitle: { UZ: '3-zal • Funksiyalar, Pointer & SQL', RU: '3 зал • Функции, указатели и SQL' },
    hp: 105,
    dmg: 18,
    bitReward: 6,
    atkBonus: 3,
    color: '#c084fc',
    icon: '👻',
    image: '/assets/boss-phantom.png',
  },
  {
    id: 4,
    name: 'Memory Dragon',
    tier: 4,
    subtitle: { UZ: '4-zal • Rekursiya va Edge-case', RU: '4 зал • Рекурсия и тонкости' },
    hp: 130,
    dmg: 20,
    bitReward: 8,
    atkBonus: 3,
    color: '#fb923c',
    icon: '🐉',
    image: '/assets/boss-dragon.png',
  },
  {
    id: 5,
    name: 'Release Bug 99.9%',
    tier: 5,
    subtitle: { UZ: '5-zal • Yakuniy UrDU Pro Boss', RU: '5 зал • Финальный босс УрГУ' },
    hp: 160,
    dmg: 22,
    bitReward: 12,
    atkBonus: 4,
    color: '#f44e5a',
    icon: '💀',
    image: '/assets/boss-core99.png',
  },
];

export type TypeBossDef = {
  id: 'typo' | 'merge' | 'deadline' | 'endless';
  tierBadge: string;
  tierColor: string;
  name: { UZ: string; RU: string };
  desc: { UZ: string; RU: string };
  cpm: number;
  targetChars: number;
  bitReward: number;
  image: string;
  isEndless?: boolean;
};

export const TYPE_FIGHT_BOSSES: TypeBossDef[] = [
  {
    id: 'typo',
    tierBadge: 'EASY',
    tierColor: '#4ade80',
    name: { UZ: 'Imlo xatosi', RU: 'Опечатка' },
    desc: {
      UZ: 'Mayda, ammo hamma yerda hozir. Har uchinchi so‘zda yashirinib olib, Backspace bosganingda kuladi.',
      RU: 'Мелкая, но вездесущая. Прячется в каждом третьем слове и смеётся, когда жмёшь Backspace.',
    },
    cpm: 90,
    targetChars: 110,
    bitReward: 3,
    image: '/assets/boss-slime.png',
  },
  {
    id: 'merge',
    tierBadge: 'NORMAL',
    tierColor: '#38bdf8',
    name: { UZ: 'Merj-konflikt', RU: 'Мердж-конфликт' },
    desc: {
      UZ: 'Bitta tanada bitta kodning ikki versiyasi. O‘zi bilan o‘zi bahslashadi, ammo ikki kishining o‘rniga zarba beradi.',
      RU: 'Две версии одного кода в одном теле. Спорит сам с собой, но бьёт за двоих.',
    },
    cpm: 150,
    targetChars: 155,
    bitReward: 5,
    image: '/assets/boss-gremlin.png',
  },
  {
    id: 'deadline',
    tierBadge: 'BOSS',
    tierColor: '#f44e5a',
    name: { UZ: 'Dedlayn', RU: 'Дедлайн' },
    desc: {
      UZ: 'Final boss. Har doim 23:59 da keladi. Uni faqat yuqori tezlik va xatosiz kod bilan yengish mumkin.',
      RU: 'Финальный босс. Всегда приходит в 23:59. Победить его можно только скоростью и точностью.',
    },
    cpm: 215,
    targetChars: 200,
    bitReward: 8,
    image: '/assets/boss-core99.png',
  },
  {
    id: 'endless',
    tierBadge: 'CHEKSIZ ∞',
    tierColor: '#c084fc',
    name: { UZ: 'Cheksiz To‘lqin', RU: 'Бесконечная волна' },
    desc: {
      UZ: 'Hech qachon tugamaydigan kod poygasi! Har satr +6s, har 4 satr = +2 Bit (kuniga max 8 Bit).',
      RU: 'Бесконечная гонка кода! Каждая строка +6с, каждые 4 строки = +2 Бит (до 8 Бит/день).',
    },
    cpm: 135,
    targetChars: 9999,
    bitReward: 2,
    image: '/assets/boss-phantom.png',
    isEndless: true,
  },
];

export type TypingContentKind = 'code' | 'uz' | 'ru' | 'en';

export const TYPING_MULTILINE_BLOCKS: Record<ConcreteCodeLang, string[][]> = {
  javascript: [
    [
      'const heroes = ["vibecoder", "mage", "samurai"];',
      'let bits = 0;',
      'for (const hero of heroes) {',
      '  bits += hero.length;',
      '  console.log(`${hero}: ${bits}`);',
      '}',
    ],
    [
      'function releaseBuild(progress) {',
      '  const bugs = ["syntax", "merge", "deadline"];',
      '  return progress + bugs.length * 0.1;',
      '}',
      'console.log("UrDU 1935:", releaseBuild(99.7));',
    ],
  ],
  python: [
    [
      'heroes = ["vibecoder", "mage", "samurai"]',
      'bits = 0',
      'for hero in heroes:',
      '    bits += len(hero)',
      '    print(f"{hero}: {bits} bits")',
    ],
    [
      'def deploy_campus(tasks):',
      '    done = [t for t in tasks if t > 0]',
      '    return sum(done) * 2',
      'print("UrDU CITRON LAB:", deploy_campus([3, 5, 7]))',
    ],
  ],
  cpp: [
    [
      'int totalBits = 0;',
      'for (int i = 1; i <= 5; i++) {',
      '  totalBits += i * 2;',
      '}',
      'cout << "UrDU Release: " << totalBits << endl;',
    ],
  ],
  java: [
    [
      'List<String> squad = List.of("Mage", "Ninja", "Cyber");',
      'int power = 0;',
      'for (String h : squad) {',
      '  power += h.length() * 10;',
      '}',
      'System.out.println("UrDU Power: " + power);',
    ],
  ],
  sql: [
    [
      'SELECT student, bits FROM urdu_heroes',
      'WHERE level >= 2 AND campus = "CITRON"',
      'ORDER BY bits DESC',
      'LIMIT 10;',
    ],
  ],
};

export const TYPING_TEXT_PASSAGES: Record<'uz' | 'ru' | 'en', string[][]> = {
  uz: [
    [
      'Urganch Davlat Universiteti va CITRON LAB kampusi 99.9 foizda qotib qoldi.',
      'Har bir toza kod satri baglarga kuchli zarba beradi va bitlarni oshiradi.',
      'Qahramoningni uchinchi darajaga olib chiq va bugun relizni yuz foiz yakunla.',
    ],
    [
      'Dasturchi uchun eng katta qurol bu aniq mantiq va tezkor klaviaturadir.',
      'Xatosiz ketma-ket yozilgan sozlar superzarbani faollashtirib bossni yengadi.',
      'Keling, bugun barcha laboratoriyalarni muvaffaqiyatli yakunlaymiz.',
    ],
  ],
  ru: [
    [
      'Сборка кампуса УрГУ и CITRON LAB застряла на 99.9 процентах перед релизом.',
      'Каждая точная строка кода наносит удар по багам и приносит Биты герою.',
      'Прокачай бойца до третьего уровня и выкати чистый релиз без ошибок.',
    ],
    [
      'Главное оружие разработчика это ясная логика и быстрая печать кода.',
      'Безошибочная серия запускает суперудар и отправляет босса в нокаут.',
      'Пройди все залы арены и стань чемпионом факультета сегодня.',
    ],
  ],
  en: [
    [
      'The UrDU CITRON LAB release build froze at 99.9 percent before midnight.',
      'Every clean line of code strikes the bugs and earns Bits for your hero.',
      'Type with speed and accuracy to trigger a super combo knockout today.',
    ],
  ],
};

// 40+ Real Code Typing Snippets across all 5 University Languages!
export const TYPING_SNIPPETS: Record<ConcreteCodeLang, string[]> = {
  python: [
    'def fix_bug(code): return code.strip()',
    'for step in range(4): move_forward()',
    'bits = [x * 2 for x in range(1, 6)]',
    'if not front_acid(): move_forward()',
    'student = {"uni": "UrDU", "lvl": 3}',
    'while not at_goal(): turn_right()',
    'print(f"UrDU CITRON LAB: {100}%")',
    'scores = sorted(players, reverse=True)',
    'unique = len(set([1, 2, 2, 3, 4]))',
    'def fact(n): return 1 if n < 2 else n * fact(n - 1)',
  ],
  javascript: [
    'const fixBug = (n) => n * 2 + 1;',
    'for (let i = 0; i < 5; i++) move();',
    'const done = quests.filter(q => q.ok);',
    'if (frontClear()) moveForward();',
    'const user = { uni: "UrDU", lvl: 3 };',
    'await fetch("/api/questions").then(r => r.json());',
    'console.log(`UrDU CITRON: ${xp} XP`);',
    'export const sum = (a, b) => a + b;',
    'const total = arr.reduce((a, b) => a + b, 0);',
    'const top = [...scores].sort((a, b) => b - a);',
  ],
  cpp: [
    'for (int i = 0; i < 4; i++) move();',
    'int dmg = baseAtk * combo + 5;',
    'if (!isAcid(x, y)) stepForward();',
    'vector<int> bits = {2, 4, 8, 16};',
    'cout << "UrDU CITRON 100%" << endl;',
    'while (!atGoal()) scanSensor();',
    'int* ptr = &score; *ptr += 10;',
    'return lasersDisabled && delivered;',
  ],
  java: [
    'System.out.println("UrDU 1935 CITRON");',
    'for (int i = 0; i < n; i++) sum += i;',
    'List<Integer> bits = List.of(2, 4, 8);',
    'String tag = uni.substring(0, 4);',
    'if (hp > 0) hero.attack(boss);',
    'Map<String, Integer> xp = new HashMap<>();',
    'return Math.max(bestWpm, currentWpm);',
    'Set<String> langs = Set.of("Py", "Java");',
  ],
  sql: [
    'SELECT name, bits FROM students ORDER BY bits DESC;',
    'SELECT COUNT(*) FROM quests WHERE done = TRUE;',
    'SELECT group_id, AVG(score) FROM exams GROUP BY group_id;',
    'UPDATE heroes SET level = 3 WHERE xp >= 180;',
    'SELECT DISTINCT language FROM submissions LIMIT 5;',
    'SELECT SUM(bits) FROM rewards WHERE user_id = 1;',
    'DELETE FROM campus_bugs WHERE fixed = TRUE;',
    'INSERT INTO winners (student, uni) VALUES ("Anvarbek", "UrDU");',
  ],
};

export type CampusQuest = {
  id: string;
  category: 'challenges' | 'zones' | 'secrets';
  floor: 1 | 2;
  title: { UZ: string; RU: string };
  subtitle: { UZ: string; RU: string };
  bits: number;
  statLabel: string;
  autoCheckKey?: 'any_3d' | 'server_3d' | 'laser_3d' | 'fighter_win' | 'fighter_3' | 'typing_1' | 'hero_buy' | 'lvl2';
  promoCode?: string;
};

export const CAMPUS_QUESTS: CampusQuest[] = [
  {
    id: 'q-first-3d',
    category: 'challenges',
    floor: 1,
    title: { UZ: 'UrDU Lab: S-021 sinov xonasi', RU: 'Лаб УрГУ: комната S-021' },
    subtitle: { UZ: '3D Laboratoriyada 1-xonani yakunlang', RU: 'Пройдите комнату S-021 в 3D Лаборатории' },
    bits: 4,
    statLabel: '+2 MANA',
    autoCheckKey: 'any_3d',
  },
  {
    id: 'q-server-3d',
    category: 'zones',
    floor: 1,
    title: { UZ: 'Server xonasi: zaxira disk (S-024)', RU: 'Серверная: резервный диск (S-024)' },
    subtitle: { UZ: 'pick_up() va insert() bilan kartridjni joylang', RU: 'Доставьте картридж через pick_up() и insert()' },
    bits: 5,
    statLabel: '+3 MANA',
    autoCheckKey: 'server_3d',
  },
  {
    id: 'q-laser-3d',
    category: 'challenges',
    floor: 2,
    title: { UZ: 'Sikl va Lazer ustasi (S-026)', RU: 'Мастер циклов и лазера (S-026)' },
    subtitle: { UZ: 'repeat() sikli bilan lazer eshikli xonadan o‘ting', RU: 'Пройдите комнату с лазером через repeat()' },
    bits: 6,
    statLabel: '+4 MANA',
    autoCheckKey: 'laser_3d',
  },
  {
    id: 'q-fighter',
    category: 'challenges',
    floor: 2,
    title: { UZ: 'IT Fighters: birinchi bagni yengish', RU: 'IT Fighters: первый баг повержен' },
    subtitle: { UZ: 'Arena jangida kamida 1 ta bossni yenging', RU: 'Победите минимум 1 босса на арене' },
    bits: 5,
    statLabel: '+2 ATK',
    autoCheckKey: 'fighter_win',
  },
  {
    id: 'q-fighter-3',
    category: 'challenges',
    floor: 2,
    title: { UZ: 'Bag Ovchisi: 3 ta zalni tozalash', RU: 'Охотник за багами: 3 зала' },
    subtitle: { UZ: 'IT Fighters’da 3 ta turli bossni mag‘lub eting', RU: 'Победите 3 разных боссов в IT Fighters' },
    bits: 8,
    statLabel: '+4 ATK',
    autoCheckKey: 'fighter_3',
  },
  {
    id: 'q-typing',
    category: 'zones',
    floor: 2,
    title: { UZ: 'Tezkor klaviatura: Sprint', RU: 'Быстрый набор: Спринт' },
    subtitle: { UZ: '60 soniyada kod terishda kamida 1 bossni yenging', RU: 'Победите минимум 1 босса в наборе кода' },
    bits: 4,
    statLabel: '+2 MANA',
    autoCheckKey: 'typing_1',
  },
  {
    id: 'q-buy-hero',
    category: 'zones',
    floor: 1,
    title: { UZ: 'Yangi jangchi yollash', RU: 'Нанять нового бойца' },
    subtitle: { UZ: 'Do‘kondan yoki heroes/ dan tangalarga yangi qahramon oling', RU: 'Купите нового героя за Биты' },
    bits: 5,
    statLabel: '+3 ATK',
    autoCheckKey: 'hero_buy',
  },
  {
    id: 'q-secret-qr',
    category: 'secrets',
    floor: 1,
    title: { UZ: 'UrDU 1935 Sirli terminal kodi', RU: 'Секретный код УрГУ 1935' },
    subtitle: { UZ: '~/secret.sh da maxfiy kampus kodini kiriting', RU: 'Активируйте секретный код в ~/secret.sh' },
    bits: 5,
    statLabel: '+1 ★',
    promoCode: 'URDU1935',
  },
];

// Transparent Anti-Cheat Daily Bit Caps (Prevents Infinite Farming!)
export const DAILY_BIT_CAPS = {
  labInfinite: 18,
  labHack: 6,
  onlineDuel: 18,
  local2p: 3,
  arenaEndless: 10,
  tournament: 10,
  typingEndless: 8,
} as const;

export type ShopItem = {
  id: string;
  category: 'student_perks' | 'merch' | 'skins';
  name: { UZ: string; RU: string };
  desc: { UZ: string; RU: string };
  price: number;
  stock: number;
  icon: string;
  tag: { UZ: string; RU: string };
};

// Balanced University Student Rewards & Merch (UrDU × CITRON LAB)
export const SHOP_ITEMS: ShopItem[] = [
  {
    id: 'badge-pin',
    category: 'merch',
    name: { UZ: 'UrDU 3.0 Nishon', RU: 'Значок УрГУ 3.0' },
    desc: { UZ: 'Ryukzak yoki kiyim uchun metall emalli UrDU × CITRON nishoni', RU: 'Металлический значок УрГУ × CITRON' },
    price: 10,
    stock: 182,
    icon: '🎖',
    tag: { UZ: 'Merch • 1-daraja', RU: 'Мерч • Ур. 1' },
  },
  {
    id: 'popsocket',
    category: 'merch',
    name: { UZ: 'Pop-soket CITRON', RU: 'Поп-сокет CITRON' },
    desc: { UZ: 'Telefon orqasi uchun neon yashil logotipli qulay tutqich', RU: 'Удобный поп-сокет с неоновым логотипом' },
    price: 12,
    stock: 218,
    icon: '📱',
    tag: { UZ: 'Merch • 1-daraja', RU: 'Мерч • Ур. 1' },
  },
  {
    id: 'stickers',
    category: 'merch',
    name: { UZ: 'UrDU × CITRON Stiker-pak', RU: 'Стикер-пак УрГУ × CITRON' },
    desc: { UZ: 'Noutbuk uchun 10 ta dasturchi va UrDU vinil stikerlari', RU: '10 виниловых стикеров для ноутбука' },
    price: 15,
    stock: 153,
    icon: '🎨',
    tag: { UZ: 'Merch • 1-daraja', RU: 'Мерч • Ур. 1' },
  },
  {
    id: 'keychain',
    category: 'merch',
    name: { UZ: 'Metall brelok 3.0', RU: 'Металлический брелок 3.0' },
    desc: { UZ: 'UrDU 1935 o‘yma yozuvli og‘ir metall brelok', RU: 'Металлический брелок с гравировкой УрГУ 1935' },
    price: 18,
    stock: 36,
    icon: '🔑',
    tag: { UZ: 'Merch • 1-daraja', RU: 'Мерч • Ур. 1' },
  },
  {
    id: 'mousepad',
    category: 'merch',
    name: { UZ: 'Sichqoncha uchun gilamcha', RU: 'Коврик для мыши' },
    desc: { UZ: 'Katta formatli UrDU kiber-dizaynli geymer gilamchasi', RU: 'Большой кибер-коврик для мыши' },
    price: 35,
    stock: 18,
    icon: '🖱',
    tag: { UZ: 'Merch • Pro', RU: 'Мерч • Про' },
  },
  {
    id: 'flashdrive',
    category: 'merch',
    name: { UZ: 'UrDU CITRON fleshkasi 32GB', RU: 'Флешка УрГУ CITRON 32GB' },
    desc: { UZ: 'Loyihalar va laboratoriya ishlari uchun tezkor USB 3.0 fleshka', RU: 'Быстрая USB 3.0 флешка для проектов' },
    price: 45,
    stock: 12,
    icon: '💾',
    tag: { UZ: 'Merch • Pro', RU: 'Мерч • Про' },
  },
  {
    id: 'thermos',
    category: 'merch',
    name: { UZ: 'UrDU CITRON termosi', RU: 'Термос УрГУ CITRON' },
    desc: { UZ: 'Issiq kofe va choyni 12 soat saqlovchi qora termos', RU: 'Чёрный термос, держит тепло 12 часов' },
    price: 55,
    stock: 9,
    icon: '🧋',
    tag: { UZ: 'Merch • Elita', RU: 'Мерч • Элита' },
  },
  {
    id: 'bonus-lab',
    category: 'student_perks',
    name: { UZ: 'Amaliyot / Lab +1 Bonus Ball', RU: '+1 Бонус-балл на лабораторной' },
    desc: { UZ: 'O‘qituvchiga QR chek kodini ko‘rsatib amaliy ishga +1 ball oling', RU: 'Покажите QR-код преподавателю для +1 балла' },
    price: 40,
    stock: 50,
    icon: '🎟',
    tag: { UZ: 'Talaba Imtiyozi', RU: 'Бонус студента' },
  },
  {
    id: 'deadline-ext',
    category: 'student_perks',
    name: { UZ: 'Deadline +24 soat Kuponi', RU: 'Купон Deadline +24 часа' },
    desc: { UZ: 'Bitta uy vazifasi muddatini jarimasiz 1 kunga uzaytirish', RU: 'Продление дедлайна одного задания на 24ч' },
    price: 55,
    stock: 30,
    icon: '⏰',
    tag: { UZ: 'Talaba Imtiyozi', RU: 'Бонус студента' },
  },
  {
    id: 'urdu-cert',
    category: 'student_perks',
    name: { UZ: 'UrDU × CITRON Rasmiy Sertifikat', RU: 'Официальный сертификат УрГУ × CITRON' },
    desc: { UZ: 'Portfolio va dekanat taqdimoti uchun nomdor raqamli sertifikat', RU: 'Именной цифровой сертификат для портфолио' },
    price: 80,
    stock: 99,
    icon: '📜',
    tag: { UZ: 'Sertifikat', RU: 'Сертификат' },
  },
  {
    id: 'aura',
    category: 'skins',
    name: { UZ: 'Neon Qizil-Zumrad Qahramon Aurasi', RU: 'Неоновая аура героя' },
    desc: { UZ: 'Qahramon kartangiz atrofida yorqin nur effekti', RU: 'Особое свечение карточки героя' },
    price: 25,
    stock: 99,
    icon: '✨',
    tag: { UZ: 'Skin', RU: 'Скин' },
  },
];

export const SECRET_PROMO_CODES: Record<string, { bits: number; label: Record<Language, string> }> = {
  URDU1935: { bits: 5, label: { UZ: 'Urganch Davlat Universiteti 1935 bonusi!', RU: 'Бонус УрГУ 1935!' } },
  CITRON2026: { bits: 5, label: { UZ: 'CITRON LAB Ochilish bonusi', RU: 'Бонус открытия CITRON LAB' } },
  BUGFREE: { bits: 4, label: { UZ: '0 ta bag — toza reliz!', RU: '0 багов — чистый релиз!' } },
  RELEASE99: { bits: 6, label: { UZ: '99.9% → 100% Reliz kaliti', RU: 'Ключ релиза 99.9% → 100%' } },
};

export const INITIAL_CAMPUS_FEED: Array<{
  time: string;
  user: { UZ: string; RU: string };
  text: { UZ: string; RU: string };
  bits: number;
}> = [
  { time: '18:27', user: { UZ: 'Javohir (221-guruh)', RU: 'Джавохир (гр. 221)' }, text: { UZ: 'S-026 Lazer xonasini repeat() bilan 10XP ga yechdi', RU: 'Прошёл S-026 через repeat() на 10XP' }, bits: 3 },
  { time: '18:04', user: { UZ: 'Madina (214-guruh)', RU: 'Мадина (гр. 214)' }, text: { UZ: 'IT Fighters: Python’da 3-bossni yengdi', RU: 'IT Fighters: победила 3-го босса на Python' }, bits: 6 },
  { time: '17:54', user: { UZ: 'Bexruz (223-guruh)', RU: 'Бехруз (гр. 223)' }, text: { UZ: 'Kod Samurayi qahramonini sotib oldi!', RU: 'Купил героя Код Самурай!' }, bits: 2 },
  { time: '17:41', user: { UZ: 'Dilshod (205-guruh)', RU: 'Дильшод (гр. 205)' }, text: { UZ: '60 soniyada C++ da 54 WPM ko‘rsatdi', RU: 'Набрал 54 WPM на C++ за 60 сек' }, bits: 6 },
  { time: '17:39', user: { UZ: 'Sevara (231-guruh)', RU: 'Севара (гр. 231)' }, text: { UZ: 'Do‘kondan +1 Bonus Ball kuponini oldi', RU: 'Обменяла Биты на +1 бонус-балл' }, bits: 1 },
];

export type LeaderboardEntry = {
  id: string;
  name: string;
  group: { UZ: string; RU: string };
  heroId: string;
  xp: number;
  bits: number;
  lvl: number;
  isMe?: boolean;
};

export const INITIAL_LEADERBOARD: LeaderboardEntry[] = [
  { id: 'lb-1', name: 'Javohir R.', group: { UZ: '221-guruh • KI', RU: 'гр. 221 • КН' }, heroId: 'cyber', xp: 185, bits: 64, lvl: 3.0 },
  { id: 'lb-2', name: 'Madina A.', group: { UZ: '214-guruh • AI', RU: 'гр. 214 • ИИ' }, heroId: 'mage', xp: 152, bits: 48, lvl: 2.5 },
  { id: 'lb-3', name: 'Bexruz K.', group: { UZ: '223-guruh • DI', RU: 'гр. 223 • ПИ' }, heroId: 'samurai', xp: 128, bits: 41, lvl: 2.1 },
  { id: 'lb-4', name: 'Dilshod S.', group: { UZ: '205-guruh • KI', RU: 'гр. 205 • КН' }, heroId: 'ninja', xp: 96, bits: 33, lvl: 1.6 },
  { id: 'lb-5', name: 'Sevara T.', group: { UZ: '231-guruh • IT', RU: 'гр. 231 • ИТ' }, heroId: 'witch', xp: 74, bits: 25, lvl: 1.2 },
  { id: 'lb-6', name: 'Sardor B.', group: { UZ: '212-guruh • KI', RU: 'гр. 212 • КН' }, heroId: 'casual', xp: 52, bits: 19, lvl: 0.9 },
  { id: 'lb-7', name: 'Aziza M.', group: { UZ: '225-guruh • DI', RU: 'гр. 225 • ПИ' }, heroId: 'witch', xp: 38, bits: 14, lvl: 0.6 },
];
