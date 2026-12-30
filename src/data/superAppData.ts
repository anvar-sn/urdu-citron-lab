import type { Language } from '../game';
import type { ConcreteCodeLang } from './questionEngine';

export type { CodeLang } from './questionEngine';

export type HeroDef = {
  id: string;
  faction: 'hero' | 'villain';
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
    faction: 'hero',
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
    id: 'casual_girl',
    faction: 'hero',
    name: { UZ: 'Vaybkoder Qiz', RU: 'Вайбкодерша' },
    role: { UZ: 'Boshlang‘ich UI/UX', RU: 'Стартовый UI/UX' },
    weaponTag: { UZ: 'DIZAYN & KOD', RU: 'ДИЗАЙН И КОД' },
    image: '/assets/hero-casual-girl.png',
    imageLvl2: '/assets/hero-casual-girl-lvl2.png',
    imageLvl3: '/assets/hero-casual-girl-lvl3.png',
    accent: '#f472b6',
    baseAtk: 15,
    baseMana: 17,
    priceBits: 0,
    perk: { UZ: 'Bepul boshlang‘ich qahramon', RU: 'Бесплатный стартовый герой' },
  },
  {
    id: 'witch',
    faction: 'hero',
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
    faction: 'hero',
    name: { UZ: 'Kod Sehrgari', RU: 'Маг Кода' },
    role: { UZ: 'Algoritm ustasi', RU: 'Мастер алгоритмов' },
    weaponTag: { UZ: 'SEHRLI TAYOQ', RU: 'МАГИЯ КОДА' },
    image: '/assets/hero-mage.png',
    imageLvl2: '/assets/hero-mage-lvl2.png',
    imageLvl3: '/assets/hero-mage-lvl3.png',
    accent: '#a855f7',
    baseAtk: 17,
    baseMana: 22,
    priceBits: 120,
    perk: { UZ: '+4 MANA • 2× Super zarba tez to‘ladi', RU: '+4 MANA • Быстрый заряд супер-удара' },
  },
  {
    id: 'samurai',
    faction: 'hero',
    name: { UZ: 'Samuray', RU: 'Самурай' },
    role: { UZ: 'Aniq sintaksis', RU: 'Точный синтаксис' },
    weaponTag: { UZ: 'KATANA', RU: 'КАТАНА' },
    image: '/assets/hero-samurai.png',
    imageLvl2: '/assets/hero-samurai-lvl2.png',
    imageLvl3: '/assets/hero-samurai-lvl3.png',
    accent: '#c084fc',
    baseAtk: 21,
    baseMana: 16,
    priceBits: 220,
    perk: { UZ: '+6 ATK • Bosslarga kuchli zarba', RU: '+6 ATK • Мощный удар по боссам' },
  },
  {
    id: 'ninja',
    faction: 'hero',
    name: { UZ: 'Nindzya', RU: 'Ниндзя' },
    role: { UZ: 'Bag ovchisi', RU: 'Охотник за багами' },
    weaponTag: { UZ: 'QO‘SH XANJAR', RU: 'ПАРНЫЕ КЛИНКИ' },
    image: '/assets/hero-ninja.png',
    imageLvl2: '/assets/hero-ninja-lvl2.png',
    imageLvl3: '/assets/hero-ninja-lvl3.png',
    accent: '#22d3ee',
    baseAtk: 24,
    baseMana: 18,
    priceBits: 450,
    perk: { UZ: '+9 ATK • Kritik kombo ustasi', RU: '+9 ATK • Мастер крит-комбо' },
  },
  {
    id: 'cyber',
    faction: 'hero',
    name: { UZ: 'Kiberqo‘riqchi', RU: 'Киберстраж' },
    role: { UZ: 'Urganch Davlat Universiteti Elita Me’mori', RU: 'Элитный архитектор УрГУ' },
    weaponTag: { UZ: 'BLASTER', RU: 'БЛАСТЕР' },
    image: '/assets/hero-cyber.png',
    imageLvl2: '/assets/hero-cyber-lvl2.png',
    imageLvl3: '/assets/hero-cyber-lvl3.png',
    accent: '#38e89e',
    baseAtk: 27,
    baseMana: 25,
    priceBits: 1100,
    perk: { UZ: '+12 ATK / +10 MANA • Elita qahramon', RU: '+12 ATK / +10 MANA • Элитный герой' },
  },
  // 😈 DARK ANIME 3D SHADOW VILLAINS (Full-Body Standing Transparent Sprites + LVL 1/2/3!)
  {
    id: 'villain_reaper',
    faction: 'villain',
    name: { UZ: 'Syntax Reaper', RU: 'Жнец Синтаксиса' },
    role: { UZ: 'Yovuz Assasin', RU: 'Тёмный Ассасин' },
    weaponTag: { UZ: 'ZUMRAD TIG‘LAR', RU: 'ИЗУМРУДНЫЕ КЛИНКИ' },
    image: '/assets/villain-syntax-reaper.png',
    imageLvl2: '/assets/villain-syntax-reaper-lvl2.png',
    imageLvl3: '/assets/villain-syntax-reaper-lvl3.png',
    accent: '#38e89e',
    baseAtk: 25,
    baseMana: 20,
    priceBits: 320,
    perk: { UZ: '😈 +10 ATK • Yashil kiber-xanjar zarbasi', RU: '😈 +10 ATK • Удар изумрудных клинков' },
  },
  {
    id: 'villain_loop',
    faction: 'villain',
    name: { UZ: 'Loop Demon', RU: 'Демон Циклов' },
    role: { UZ: 'Oltin Zanjir Afsungari', RU: 'Повелитель Цепей' },
    weaponTag: { UZ: 'OLTIN ZANJIR', RU: 'ЗОЛОТЫЕ ЦЕПИ' },
    image: '/assets/villain-loop-demon.png',
    imageLvl2: '/assets/villain-loop-demon-lvl2.png',
    imageLvl3: '/assets/villain-loop-demon-lvl3.png',
    accent: '#facc15',
    baseAtk: 26,
    baseMana: 23,
    priceBits: 600,
    perk: { UZ: '😈 +11 ATK / +8 MANA • Cheksiz sikl sehri', RU: '😈 +11 ATK / +8 MANA • Магия вечного цикла' },
  },
  {
    id: 'villain_valkyrie',
    faction: 'villain',
    name: { UZ: 'Null Valkyrie', RU: 'Королева Нуля' },
    role: { UZ: 'Kiber Soya Malikasi', RU: 'Кибер-Императрица' },
    weaponTag: { UZ: 'QO‘SH PLAZMA', RU: 'ПАРНАЯ ПЛАЗМА' },
    image: '/assets/villain-null-valkyrie.png',
    imageLvl2: '/assets/villain-null-valkyrie-lvl2.png',
    imageLvl3: '/assets/villain-null-valkyrie-lvl3.png',
    accent: '#c084fc',
    baseAtk: 28,
    baseMana: 25,
    priceBits: 850,
    perk: { UZ: '😈 +13 ATK / +9 MANA • Qo‘sh plazma kritik', RU: '😈 +13 ATK / +9 MANA • Двойной плазма-крит' },
  },
  {
    id: 'villain_dragon',
    faction: 'villain',
    name: { UZ: 'Kernel Dragonlord', RU: 'Дракон Ядра' },
    role: { UZ: 'Olovli Yadro Sarkardasi', RU: 'Полководец Ядра' },
    weaponTag: { UZ: 'MAGMA ZIRH', RU: 'МАГМА-БРОНЯ' },
    image: '/assets/villain-kernel-dragon.png',
    imageLvl2: '/assets/villain-kernel-dragon-lvl2.png',
    imageLvl3: '/assets/villain-kernel-dragon-lvl3.png',
    accent: '#fb923c',
    baseAtk: 31,
    baseMana: 24,
    priceBits: 1500,
    perk: { UZ: '😈 +15 ATK / +10 MANA • Olovli yadro qalqoni', RU: '😈 +15 ATK / +10 MANA • Огненный щит ядра' },
  },
  {
    id: 'villain_monarch',
    faction: 'villain',
    name: { UZ: 'Shadow Monarch 99.9%', RU: 'Владыка Теней 99.9%' },
    role: { UZ: 'Yakuniy Yovuz Hukmdor', RU: 'Верховный Тёмный Монарх' },
    weaponTag: { UZ: 'SOYA QILICHI', RU: 'КОГТИ ТЕНЕЙ' },
    image: '/assets/villain-shadow-monarch.png',
    imageLvl2: '/assets/villain-shadow-monarch-lvl2.png',
    imageLvl3: '/assets/villain-shadow-monarch-lvl3.png',
    accent: '#f43f5e',
    baseAtk: 34,
    baseMana: 28,
    priceBits: 2500,
    perk: { UZ: '👑 +18 ATK / +14 MANA • Afsonaviy Yovuz Qahramon LVL 3!', RU: '👑 +18 ATK / +14 MANA • Легендарный Тёмный LVL 3!' },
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
    bgImage: '/assets/banner-fighters.jpg?v=4',
    gradient: 'radial-gradient(circle at 18% 55%, rgba(56, 232, 158, 0.32), transparent 46%), radial-gradient(circle at 82% 55%, rgba(168, 85, 247, 0.36), transparent 46%), linear-gradient(180deg, #130f26 0%, #1c193b 62%, #0c1724 100%)',
    floorColor: '#38e89e',
    accentLeft: '#38e89e',
    accentRight: '#c084fc',
  },
  {
    id: 'cyber_city',
    name: { UZ: 'Neon Kiber Shahar', RU: 'Неоновый Киберград' },
    bgImage: '/assets/banner-typing.jpg?v=4',
    gradient: 'radial-gradient(circle at 22% 40%, rgba(56, 189, 248, 0.28), transparent 45%), radial-gradient(circle at 78% 40%, rgba(244, 63, 94, 0.3), transparent 45%), linear-gradient(180deg, #0b1124 0%, #1f1238 64%, #09131d 100%)',
    floorColor: '#38bdf8',
    accentLeft: '#38bdf8',
    accentRight: '#f43f5e',
  },
  {
    id: 'space_station',
    name: { UZ: 'Koinot Stansiyasi', RU: 'Космическая станция' },
    bgImage: '/assets/banner-robot3d.jpg?v=4',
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
    name: 'Syntax Reaper',
    tier: 1,
    subtitle: { UZ: '1-zal • Imlo Qotili (Sintaksis)', RU: '1 зал • Жнец Синтаксиса' },
    hp: 65,
    dmg: 14,
    bitReward: 4,
    atkBonus: 2,
    color: '#4ade80',
    icon: '⚔️',
    image: '/assets/villain-syntax-reaper.png',
  },
  {
    id: 2,
    name: 'Loop Demon',
    tier: 2,
    subtitle: { UZ: '2-zal • Sikl Iblisi (Massivlar)', RU: '2 зал • Демон Циклов' },
    hp: 85,
    dmg: 16,
    bitReward: 5,
    atkBonus: 2,
    color: '#facc15',
    icon: '⛓️',
    image: '/assets/villain-loop-demon.png',
  },
  {
    id: 3,
    name: 'Null Valkyrie',
    tier: 3,
    subtitle: { UZ: '3-zal • Null Malika (SQL & Pointer)', RU: '3 зал • Королева Нуля' },
    hp: 105,
    dmg: 18,
    bitReward: 6,
    atkBonus: 3,
    color: '#c084fc',
    icon: '🔮',
    image: '/assets/villain-null-valkyrie.png',
  },
  {
    id: 4,
    name: 'Kernel Dragonlord',
    tier: 4,
    subtitle: { UZ: '4-zal • Yadro Ajdahosi (Rekursiya)', RU: '4 зал • Дракон Ядра' },
    hp: 130,
    dmg: 20,
    bitReward: 8,
    atkBonus: 3,
    color: '#fb923c',
    icon: '🔥',
    image: '/assets/villain-kernel-dragon.png',
  },
  {
    id: 5,
    name: 'Deadline Monarch 99.9%',
    tier: 5,
    subtitle: { UZ: '5-zal • Soya Hukmdori (Urganch Davlat Universiteti Final)', RU: '5 зал • Владыка Дедлайна 99.9%' },
    hp: 160,
    dmg: 22,
    bitReward: 12,
    atkBonus: 4,
    color: '#f43f5e',
    icon: '👑',
    image: '/assets/villain-shadow-monarch.png',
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
    name: { UZ: 'Syntax Reaper (Imlo Qotili)', RU: 'Жнец Синтаксиса (Опечатка)' },
    desc: {
      UZ: 'Yashil kiber-xanjarli soya assasini. Har bir xato belgini poylab, klaviaturada sekinlashganingda hujum qiladi.',
      RU: 'Теневой ассасин с изумрудными клинками. Ловит каждую опечатку и бьёт при любой задержке.',
    },
    cpm: 90,
    targetChars: 160,
    bitReward: 3,
    image: '/assets/villain-syntax-reaper.png',
  },
  {
    id: 'merge',
    tierBadge: 'NORMAL',
    tierColor: '#c084fc',
    name: { UZ: 'Null Valkyrie (Merj-Konflikt)', RU: 'Королева Нуля (Мердж-конфликт)' },
    desc: {
      UZ: 'Qo‘sh plazma tig‘li kiber-malika. Bir kodning ikki tarmog‘ini to‘qnashtirib, ikki karra tezlikda zarba beradi.',
      RU: 'Кибер-императрица с парными плазма-клинками. Сталкивает ветки кода и атакует вдвое быстрее.',
    },
    cpm: 150,
    targetChars: 230,
    bitReward: 5,
    image: '/assets/villain-null-valkyrie.png',
  },
  {
    id: 'deadline',
    tierBadge: 'BOSS',
    tierColor: '#f44e5a',
    name: { UZ: 'Shadow Monarch 99.9% (Dedlayn)', RU: 'Владыка Теней 99.9% (Дедлайн)' },
    desc: {
      UZ: 'Final yovuz boss. Har doim 23:59 da qorong‘u chaqmoq bilan keladi. Uni faqat benuqson tezlik bilan yengish mumkin!',
      RU: 'Финальный тёмный монарх. Всегда приходит в 23:59. Победить его можно только идеальной скоростью!',
    },
    cpm: 215,
    targetChars: 300,
    bitReward: 8,
    image: '/assets/villain-shadow-monarch.png',
  },
  {
    id: 'endless',
    tierBadge: 'CHEKSIZ ∞',
    tierColor: '#facc15',
    name: { UZ: 'Loop Demon (Cheksiz To‘lqin)', RU: 'Демон Циклов (Бесконечная волна)' },
    desc: {
      UZ: 'Oltin zanjirli sikl iblisi! Har satr +6s, har 4 satr = +2 Bit (kuniga max 8 Bit).',
      RU: 'Повелитель вечных циклов! Каждая строка +6с, каждые 4 строки = +2 Бит (до 8 Бит/день).',
    },
    cpm: 135,
    targetChars: 9999,
    bitReward: 2,
    image: '/assets/villain-loop-demon.png',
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
      'console.log("Urganch Davlat Universiteti 1935:", releaseBuild(99.7));',
    ],
    [
      'async function scanDrone(id) {',
      '  const res = await fetch(`/api/drones/${id}`);',
      '  const data = await res.json();',
      '  return data.battery > 20 ? "READY" : "CHARGE";',
      '}',
    ],
    [
      'const scores = [88, 95, 74, 100, 91];',
      'const top = scores',
      '  .filter(s => s >= 90)',
      '  .sort((a, b) => b - a);',
      'console.log("Top Urganch Davlat Universiteti:", top);',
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
      'print("Urganch Davlat Universiteti CITRON LAB:", deploy_campus([3, 5, 7]))',
    ],
    [
      'def train_epoch(weights, lr=0.01):',
      '    updated = [round(w - lr * 2, 3) for w in weights]',
      '    return updated',
      'print("AI Model:", train_epoch([0.8, 0.5, 0.3]))',
    ],
    [
      'robots = {"Go2": 98, "Drone": 84, "Sapper": 91}',
      'ready = [k for k, v in robots.items() if v > 85]',
      'for r in ready:',
      '    print(f"Online: {r}")',
    ],
  ],
  cpp: [
    [
      'int totalBits = 0;',
      'for (int i = 1; i <= 5; i++) {',
      '  totalBits += i * 2;',
      '}',
      'cout << "Urganch Davlat Universiteti Release: " << totalBits << endl;',
    ],
    [
      'int binarySearch(vector<int>& a, int target) {',
      '  int l = 0, r = a.size() - 1;',
      '  while (l <= r) {',
      '    int m = (l + r) / 2;',
      '    if (a[m] == target) return m;',
      '    if (a[m] < target) l = m + 1; else r = m - 1;',
      '  }',
      '  return -1;',
      '}',
    ],
    [
      'struct Robot {',
      '  string name;',
      '  int battery;',
      '};',
      'Robot go2 = {"Unitree Go2", 99};',
      'cout << go2.name << " -> " << go2.battery << "%";',
    ],
    [
      'vector<int> pts = {12, 25, 18, 40};',
      'int best = 0;',
      'for (int p : pts) {',
      '  if (p > best) best = p;',
      '}',
      'cout << "Max score: " << best << endl;',
    ],
  ],
  java: [
    [
      'List<String> squad = List.of("Mage", "Ninja", "Cyber");',
      'int power = 0;',
      'for (String h : squad) {',
      '  power += h.length() * 10;',
      '}',
      'System.out.println("Urganch Davlat Universiteti Power: " + power);',
    ],
    [
      'Map<String, Integer> lab = new HashMap<>();',
      'lab.put("Go2", 100);',
      'lab.put("Drone", 85);',
      'int total = lab.get("Go2") + lab.get("Drone");',
      'System.out.println("Battery sum: " + total);',
    ],
    [
      'int[] scores = {75, 92, 88, 99};',
      'int max = scores[0];',
      'for (int s : scores) {',
      '  max = Math.max(max, s);',
      '}',
      'System.out.println("Champion: " + max);',
    ],
    [
      'record Student(String name, int bits) {}',
      'var top = new Student("Anvarbek", 240);',
      'if (top.bits() >= 200) {',
      '  System.out.println(top.name() + " -> LVL 3!");',
      '}',
    ],
  ],
  sql: [
    [
      'SELECT student, bits FROM urdu_heroes',
      'WHERE level >= 2 AND campus = "CITRON"',
      'ORDER BY bits DESC',
      'LIMIT 10;',
    ],
    [
      'SELECT faculty, COUNT(*) AS students, AVG(xp) AS avg_xp',
      'FROM urdu_players',
      'GROUP BY faculty',
      'ORDER BY avg_xp DESC;',
    ],
    [
      'SELECT r.name, l.hall_name, r.battery',
      'FROM robots r',
      'JOIN lab_halls l ON r.hall_id = l.id',
      'WHERE r.battery >= 80;',
    ],
    [
      'UPDATE urdu_players',
      'SET bits = bits + 25, lvl = 3.0',
      'WHERE completed_rooms >= 10 AND defeated_bosses >= 3;',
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
    [
      'Suniy Intellekt Laboratoriyasida Unitree Go2 va avtonom dronlar sinovda.',
      'Har bir algoritm va neyron tarmoq tezlik hamda aniqlikni talab qiladi.',
      'Urganch Davlat Universiteti talabalari bugun yangi avlod robotlarini kod bilan boshqarmoqda.',
    ],
    [
      'Kiberxavfsizlik va toza arxitektura har qanday loyihaning mustahkam poydevoridir.',
      'Xatolarni tez topish va bartaraf etish haqiqiy muhandisning belgisidir.',
      'Bugungi sprintda eng yuqori natijani qayd et va reytingda birinchi bol.',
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
    [
      'В Лаборатории искусственного интеллекта УрГУ тестируют роботов Unitree Go2 и дроны.',
      'Каждый точный алгоритм ускоряет обучение нейросети и приближает релиз.',
      'Покажи максимальную скорость набора кода и возглавь рейтинг студентов.',
    ],
  ],
  en: [
    [
      'The Urganch Davlat Universiteti CITRON LAB release build froze at 99.9 percent before midnight.',
      'Every clean line of code strikes the bugs and earns Bits for your hero.',
      'Type with speed and accuracy to trigger a super combo knockout today.',
    ],
    [
      'Autonomous drones and Unitree Go2 robots run on clean Python and C++ code.',
      'Master algorithms, neural networks, and fast typing to level up your hero.',
      'Zero syntax errors and steady rhythm will unlock the ultimate release.',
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
    'student = {"uni": "Urganch Davlat Universiteti", "lvl": 3}',
    'while not at_goal(): turn_right()',
    'print(f"Urganch Davlat Universiteti CITRON LAB: {100}%")',
    'scores = sorted(players, reverse=True)',
    'unique = len(set([1, 2, 2, 3, 4]))',
    'def fact(n): return 1 if n < 2 else n * fact(n - 1)',
    'loss = sum((y - p) ** 2 for y, p in zip(ys, ps))',
    'robot = {"name": "Unitree Go2", "battery": 98}',
    'tokens = [w.lower() for w in text.split()]',
    'acc = round(correct / total * 100, 1)',
  ],
  javascript: [
    'const fixBug = (n) => n * 2 + 1;',
    'for (let i = 0; i < 5; i++) move();',
    'const done = quests.filter(q => q.ok);',
    'if (frontClear()) moveForward();',
    'const user = { uni: "Urganch Davlat Universiteti", lvl: 3 };',
    'await fetch("/api/questions").then(r => r.json());',
    'console.log(`Urganch Davlat Universiteti CITRON: ${xp} XP`);',
    'export const sum = (a, b) => a + b;',
    'const total = arr.reduce((a, b) => a + b, 0);',
    'const top = [...scores].sort((a, b) => b - a);',
    'const unique = [...new Set(items)];',
    'const sleep = (ms) => new Promise(r => setTimeout(r, ms));',
    'const avg = nums.reduce((a, b) => a + b, 0) / nums.length;',
    'const drone = { id: "DRN-1", alt: 12, active: true };',
  ],
  cpp: [
    'for (int i = 0; i < 4; i++) move();',
    'int dmg = baseAtk * combo + 5;',
    'if (!isAcid(x, y)) stepForward();',
    'vector<int> bits = {2, 4, 8, 16};',
    'cout << "Urganch Davlat Universiteti CITRON 100%" << endl;',
    'while (!atGoal()) scanSensor();',
    'int* ptr = &score; *ptr += 10;',
    'return lasersDisabled && delivered;',
    'sort(scores.begin(), scores.end());',
    'auto norm = sqrt(dx * dx + dy * dy);',
    'map<string, int> lab = {{"Go2", 100}};',
    'constexpr double PI = 3.14159265;',
  ],
  java: [
    'System.out.println("Urganch Davlat Universiteti 1935 CITRON");',
    'for (int i = 0; i < n; i++) sum += i;',
    'List<Integer> bits = List.of(2, 4, 8);',
    'String tag = uni.substring(0, 4);',
    'if (hp > 0) hero.attack(boss);',
    'Map<String, Integer> xp = new HashMap<>();',
    'return Math.max(bestWpm, currentWpm);',
    'Set<String> langs = Set.of("Py", "Java");',
    'int avg = list.stream().mapToInt(i -> i).sum();',
    'record Robot(String name, int battery) {}',
    'Optional<String> winner = findTopStudent();',
    'Arrays.sort(scores);',
  ],
  sql: [
    'SELECT name, bits FROM students ORDER BY bits DESC;',
    'SELECT COUNT(*) FROM quests WHERE done = TRUE;',
    'SELECT group_id, AVG(score) FROM exams GROUP BY group_id;',
    'UPDATE heroes SET level = 3 WHERE xp >= 180;',
    'SELECT DISTINCT language FROM submissions LIMIT 5;',
    'SELECT SUM(bits) FROM rewards WHERE user_id = 1;',
    'DELETE FROM campus_bugs WHERE fixed = TRUE;',
    'INSERT INTO winners (student, uni) VALUES ("Anvarbek", "Urganch Davlat Universiteti");',
    'SELECT lab, COUNT(*) FROM robots GROUP BY lab;',
    'SELECT MIN(latency_ms), MAX(latency_ms) FROM telemetry;',
    'SELECT name FROM students WHERE score BETWEEN 85 AND 100;',
    'CREATE INDEX idx_leaderboard_bits ON students(bits DESC);',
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
    title: { UZ: 'Urganch Davlat Universiteti Lab: S-021 sinov xonasi', RU: 'Лаб УрГУ: комната S-021' },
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
    title: { UZ: 'Urganch Davlat Universiteti 1935 Sirli terminal kodi', RU: 'Секретный код УрГУ 1935' },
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

export const SUPER_ADMIN_TG_ID = 6150570776;
export const ADMIN_TG_IDS = [SUPER_ADMIN_TG_ID] as const;
export const ADMIN_TG_USERNAMES = ['anvar_sn'] as const;

export type AdminEntry = {
  tgId: number;
  username?: string;
  label?: string;
  role: 'super' | 'admin';
  addedAt: string;
  addedBy?: string;
};

export const SHOP_PRESET_IMAGES: Array<{ label: string; url: string }> = [
  { label: 'Nishon', url: '/assets/shop/shop-badge.jpg?v=4' },
  { label: 'Pop-soket', url: '/assets/shop/shop-popsocket.jpg?v=4' },
  { label: 'Stiker', url: '/assets/shop/shop-stickers.jpg?v=4' },
  { label: 'Brelok', url: '/assets/shop/shop-keychain.jpg?v=4' },
  { label: 'Gilamcha', url: '/assets/shop/shop-mousepad.jpg?v=4' },
  { label: 'USB 32GB', url: '/assets/shop/shop-usb.jpg?v=4' },
  { label: 'Termos', url: '/assets/shop/shop-thermos.jpg?v=4' },
  { label: '+1 Ball', url: '/assets/shop/shop-lab-bonus.jpg?v=4' },
  { label: 'ESP32', url: '/assets/shop/shop-esp32.jpg?v=4' },
  { label: '+24h', url: '/assets/shop/shop-deadline.jpg?v=4' },
  { label: 'Dron', url: '/assets/shop/shop-drone.jpg?v=4' },
  { label: 'Kuchuk', url: '/assets/shop/shop-dog.jpg?v=4' },
  { label: 'Sertifikat', url: '/assets/shop/shop-certificate.jpg?v=4' },
  { label: 'Aura', url: '/assets/shop/shop-aura.jpg?v=4' },
];

export type ShopItem = {
  id: string;
  category: 'student_perks' | 'merch' | 'skins';
  name: { UZ: string; RU: string };
  desc: { UZ: string; RU: string };
  price: number;
  stock: number;
  icon: string;
  image?: string;
  tag: { UZ: string; RU: string };
  hidden?: boolean;
  isCustom?: boolean;
};

// Balanced Academic-Year University Student Rewards & Merch (Urganch Davlat Universiteti · AI Lab)
export const SHOP_ITEMS: ShopItem[] = [
  {
    id: 'badge-pin',
    category: 'merch',
    name: { UZ: 'Urganch Davlat Universiteti 3.0 Nishon', RU: 'Значок УрГУ 3.0' },
    desc: { UZ: 'Ryukzak yoki kiyim uchun metall emalli Urganch Davlat Universiteti nishoni', RU: 'Металлический значок УрГУ' },
    price: 200,
    stock: 182,
    icon: '🎖',
    image: '/assets/shop/shop-badge.jpg?v=4',
    tag: { UZ: 'Merch • 1-daraja', RU: 'Мерч • Ур. 1' },
  },
  {
    id: 'popsocket',
    category: 'merch',
    name: { UZ: 'Pop-soket Urganch Davlat Universiteti', RU: 'Поп-сокет УрГУ' },
    desc: { UZ: 'Telefon orqasi uchun neon yashil logotipli qulay tutqich', RU: 'Удобный поп-сокет с неоновым логотипом' },
    price: 260,
    stock: 218,
    icon: '📱',
    image: '/assets/shop/shop-popsocket.jpg?v=4',
    tag: { UZ: 'Merch • 1-daraja', RU: 'Мерч • Ур. 1' },
  },
  {
    id: 'stickers',
    category: 'merch',
    name: { UZ: 'Urganch Davlat Universiteti Stiker-pak', RU: 'Стикер-пак УрГУ' },
    desc: { UZ: 'Noutbuk uchun 10 ta dasturchi va Urganch Davlat Universiteti vinil stikerlari', RU: '10 виниловых стикеров для ноутбука' },
    price: 320,
    stock: 153,
    icon: '🎨',
    image: '/assets/shop/shop-stickers.jpg?v=4',
    tag: { UZ: 'Merch • 1-daraja', RU: 'Мерч • Ур. 1' },
  },
  {
    id: 'keychain',
    category: 'merch',
    name: { UZ: 'Metall brelok 3.0', RU: 'Металлический брелок 3.0' },
    desc: { UZ: 'Urganch Davlat Universiteti 1935 o‘yma yozuvli og‘ir metall brelok', RU: 'Металлический брелок с гравировкой УрГУ 1935' },
    price: 400,
    stock: 36,
    icon: '🔑',
    image: '/assets/shop/shop-keychain.jpg?v=4',
    tag: { UZ: 'Merch • 1-daraja', RU: 'Мерч • Ур. 1' },
  },
  {
    id: 'mousepad',
    category: 'merch',
    name: { UZ: 'Sichqoncha uchun gilamcha', RU: 'Коврик для мыши' },
    desc: { UZ: 'Katta formatli Urganch Davlat Universiteti kiber-dizaynli geymer gilamchasi', RU: 'Большой кибер-коврик для мыши' },
    price: 750,
    stock: 18,
    icon: '🖱',
    image: '/assets/shop/shop-mousepad.jpg?v=4',
    tag: { UZ: 'Merch • Pro', RU: 'Мерч • Про' },
  },
  {
    id: 'flashdrive',
    category: 'merch',
    name: { UZ: 'Urganch Davlat Universiteti fleshkasi 32GB', RU: 'Флешка УрГУ 32GB' },
    desc: { UZ: 'Loyihalar va laboratoriya ishlari uchun tezkor USB 3.0 fleshka', RU: 'Быстрая USB 3.0 флешка для проектов' },
    price: 1500,
    stock: 12,
    icon: '💾',
    image: '/assets/shop/shop-usb.jpg?v=4',
    tag: { UZ: 'Merch • Pro', RU: 'Мерч • Про' },
  },
  {
    id: 'thermos',
    category: 'merch',
    name: { UZ: 'Urganch Davlat Universiteti termosi', RU: 'Термос УрГУ' },
    desc: { UZ: 'Issiq kofe va choyni 12 soat saqlovchi qora termos', RU: 'Чёрный термос, держит тепло 12 часов' },
    price: 1800,
    stock: 9,
    icon: '🧋',
    image: '/assets/shop/shop-thermos.jpg?v=4',
    tag: { UZ: 'Merch • Elita', RU: 'Мерч • Элита' },
  },
  {
    id: 'bonus-lab',
    category: 'student_perks',
    name: { UZ: 'Amaliyot / Lab +1 Bonus Ball', RU: '+1 Бонус-балл на лабораторной' },
    desc: { UZ: 'O‘qituvchiga QR chek kodini ko‘rsatib amaliy ishga +1 ball oling', RU: 'Покажите QR-код преподавателю для +1 балла' },
    price: 900,
    stock: 50,
    icon: '🎟',
    image: '/assets/shop/shop-lab-bonus.jpg?v=4',
    tag: { UZ: 'Talaba Imtiyozi', RU: 'Бонус студента' },
  },
  {
    id: 'esp32-bench-pass',
    category: 'student_perks',
    name: { UZ: 'ESP32 / IoT Stend Amaliyot Ruxsati', RU: 'Доступ к стенду ESP32 / IoT' },
    desc: { UZ: 'Real laboratoriyada ESP32, sensor va rele to‘plami bilan 1 kunlik amaliyot', RU: '1 день практики на реальном стенде ESP32, датчиков и реле' },
    price: 1000,
    stock: 25,
    icon: '🔌',
    image: '/assets/shop/shop-esp32.jpg?v=4',
    tag: { UZ: 'Real Lab Ruxsati', RU: 'Доступ в Лаб' },
  },
  {
    id: 'deadline-ext',
    category: 'student_perks',
    name: { UZ: 'Deadline +24 soat Kuponi', RU: 'Купон Deadline +24 часа' },
    desc: { UZ: 'Bitta uy vazifasi muddatini jarimasiz 1 kunga uzaytirish', RU: 'Продление дедлайна одного задания на 24ч' },
    price: 1200,
    stock: 30,
    icon: '⏰',
    image: '/assets/shop/shop-deadline.jpg?v=4',
    tag: { UZ: 'Talaba Imtiyozi', RU: 'Бонус студента' },
  },
  {
    id: 'real-drone-flight',
    category: 'student_perks',
    name: { UZ: 'Real Dron Uchish Seansi (15 daq)', RU: 'Сеанс полёта на реальном Дроне (15 мин)' },
    desc: { UZ: 'Urganch Davlat Universiteti poligonida haqiqiy kvadrokopter dronni boshqarish QR ruxsatnomasi', RU: 'QR-пропуск на управление настоящим квадрокоптером в лаборатории УрГУ' },
    price: 2400,
    stock: 20,
    icon: '🚁',
    image: '/assets/shop/shop-drone.jpg?v=4',
    tag: { UZ: 'Real Lab Ruxsati', RU: 'Доступ в Лаб' },
  },
  {
    id: 'real-humanoid-sapper',
    category: 'student_perks',
    name: { UZ: 'Robot Kuchuk / Sapyor Boshqaruvi', RU: 'Управление Роботом-Псом / Сапёром' },
    desc: { UZ: 'Haqiqiy Kiber Kuchuk yoki Robot Sapyorni sinov maydonida boshqarish kuponi', RU: 'Купон на тест-драйв настоящего Кибер-Пса или Робота Сапёра' },
    price: 3000,
    stock: 15,
    icon: '🐕',
    image: '/assets/shop/shop-dog.jpg?v=4',
    tag: { UZ: 'Real Lab Ruxsati', RU: 'Доступ в Лаб' },
  },
  {
    id: 'urdu-cert',
    category: 'student_perks',
    name: { UZ: 'Urganch Davlat Universiteti Rasmiy Sertifikat', RU: 'Официальный сертификат УрГУ' },
    desc: { UZ: 'Portfolio va dekanat taqdimoti uchun nomdor raqamli sertifikat', RU: 'Именной цифровой сертификат для портфолио' },
    price: 4000,
    stock: 99,
    icon: '📜',
    image: '/assets/shop/shop-certificate.jpg?v=4',
    tag: { UZ: 'Sertifikat', RU: 'Сертификат' },
  },
  {
    id: 'aura',
    category: 'skins',
    name: { UZ: 'Neon Qizil-Zumrad Qahramon Aurasi', RU: 'Неоновая аура героя' },
    desc: { UZ: 'Qahramon kartangiz atrofida yorqin nur effekti', RU: 'Особое свечение карточки героя' },
    price: 500,
    stock: 99,
    icon: '✨',
    image: '/assets/shop/shop-aura.jpg?v=4',
    tag: { UZ: 'Skin', RU: 'Скин' },
  },
];

export const SECRET_PROMO_CODES: Record<string, { bits: number; label: Record<Language, string> }> = {
  URDU1935: { bits: 5, label: { UZ: 'Urganch Davlat Universiteti 1935 bonusi!', RU: 'Бонус УрГУ 1935!' } },
  CITRON2026: { bits: 5, label: { UZ: 'CITRON LAB Ochilish bonusi', RU: 'Бонус открытия CITRON LAB' } },
  BUGFREE: { bits: 4, label: { UZ: '0 ta bag — toza reliz!', RU: '0 багов — чистый релиз!' } },
  RELEASE99: { bits: 6, label: { UZ: '99.9% → 100% Reliz kaliti', RU: 'Ключ релиза 99.9% → 100%' } },
};

// 100% Real Campus Activity Feed — populated only by real students (no mock bots!)
export const INITIAL_CAMPUS_FEED: Array<{
  time: string;
  user: { UZ: string; RU: string };
  text: { UZ: string; RU: string };
  bits: number;
}> = [];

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

// 100% Real Leaderboard — populated only by real registered players via /api/leaderboard!
export const INITIAL_LEADERBOARD: LeaderboardEntry[] = [];
