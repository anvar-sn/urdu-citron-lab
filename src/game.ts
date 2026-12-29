export type Direction = 0 | 1 | 2 | 3; // 0: North (-y), 1: East (+x), 2: South (+y), 3: West (-x)
export type CommandName =
  | 'move_forward'
  | 'turn_left'
  | 'turn_right'
  | 'pick_up'
  | 'insert'
  | 'fly_over'
  | 'defuse'
  | 'scan'
  | 'relay_on';
export type FeatureName = CommandName | 'repeat' | 'if_cond';
export type ConditionName = 'front_clear' | 'front_wall' | 'front_acid' | 'mine_ahead' | '!at_goal';
export type ObstacleKind = 'crate' | 'crate_amber' | 'server' | 'desk';
export type Language = 'UZ' | 'RU';
export type RobotModelKind = 'rover' | 'drone' | 'sapper' | 'dog';

export type RobotModelMeta = {
  id: RobotModelKind;
  icon: string;
  code: string;
  accent: string;
  specialCmd: CommandName | null;
  name: { UZ: string; RU: string };
  ability: { UZ: string; RU: string };
};

export const ROBOT_MODELS: RobotModelMeta[] = [
  {
    id: 'rover',
    icon: '🤖',
    code: 'CITRON-MINI',
    accent: '#38e89e',
    specialCmd: 'relay_on',
    name: { UZ: 'Rover Bot', RU: 'Ровер Бот' },
    ability: { UZ: 'relay_on() — IoT rele va lazerlarni yoqish/o‘chirish', RU: 'relay_on() — управление IoT-реле и лазером' },
  },
  {
    id: 'drone',
    icon: '🚁',
    code: 'CITRON-DRONE',
    accent: '#38bdf8',
    specialCmd: 'fly_over',
    name: { UZ: 'Kvadrokopter Dron', RU: 'Квадрокоптер Дрон' },
    ability: { UZ: 'fly_over() — kislota, mina va quti ustidan uchib o‘tadi!', RU: 'fly_over() — перелетает кислоту, мины и ящики!' },
  },
  {
    id: 'sapper',
    icon: '🚜',
    code: 'SAPYOR-X1',
    accent: '#f59e0b',
    specialCmd: 'defuse',
    name: { UZ: 'Robot Sapyor', RU: 'Робот Сапёр' },
    ability: { UZ: 'defuse() — xavfli mina va qisqa tutashuvni zararsizlantiradi!', RU: 'defuse() — обезвреживает мины и короткие замыкания!' },
  },
  {
    id: 'dog',
    icon: '🐕',
    code: 'UrDU-DOG-X',
    accent: '#60a5fa',
    specialCmd: 'scan',
    name: { UZ: 'Robot Kuchuk', RU: 'Робот-Пёс' },
    ability: { UZ: 'scan() — kiber-radar bilan lazer va xavflarni o‘chiradi!', RU: 'scan() — кибер-радар отключает лазеры и датчики!' },
  },
];

export type HallBiome =
  | 'drone_arena'
  | 'sapper_zone'
  | 'humanoid_ai'
  | 'iot_hardware'
  | 'server_software'
  | 'urdu_observatory';

export type HallBiomeMeta = {
  id: HallBiome;
  floorNum: number;
  icon: string;
  prefix: string;
  accentHex: string;
  banner: string;
  defaultRobot: RobotModelKind;
  name: { UZ: string; RU: string };
  tagline: { UZ: string; RU: string };
};

export const HALL_BIOME_LIST: HallBiomeMeta[] = [
  {
    id: 'drone_arena',
    floorNum: 1,
    icon: '🚁',
    prefix: 'DRN',
    accentHex: '#38bdf8',
    banner: 'DRONE FLIGHT ZONE',
    defaultRobot: 'drone',
    name: { UZ: '1-Qavat • Dron Poligoni', RU: '1 Этаж • Полигон Дронов' },
    tagline: { UZ: 'Kvadrokopter va fly_over() parvoz sinovlari', RU: 'Квадрокоптер и полёты fly_over()' },
  },
  {
    id: 'sapper_zone',
    floorNum: 2,
    icon: '🚜',
    prefix: 'SAP',
    accentHex: '#f59e0b',
    banner: 'EOD SAPPER RANGE',
    defaultRobot: 'sapper',
    name: { UZ: '2-Qavat • Robot Sapyor Zali', RU: '2 Этаж • Полигон Сапёра' },
    tagline: { UZ: 'Xavfli minalar va defuse() zararsizlantirish', RU: 'Опасные мины и обезвреживание defuse()' },
  },
  {
    id: 'humanoid_ai',
    floorNum: 3,
    icon: '🐕',
    prefix: 'DOG',
    accentHex: '#60a5fa',
    banner: 'CYBER DOG LAB',
    defaultRobot: 'dog',
    name: { UZ: '3-Qavat • Robot Kuchuk Zali', RU: '3 Этаж • Зал Робота-Пса' },
    tagline: { UZ: 'Kiber kuchuk scan(), radar va Mushukcha zonasi', RU: 'Кибер-пёс scan(), радар и зона Котика' },
  },
  {
    id: 'iot_hardware',
    floorNum: 4,
    icon: '🔌',
    prefix: 'IOT',
    accentHex: '#fbbf24',
    banner: 'ESP32 • IoT BENCH',
    defaultRobot: 'rover',
    name: { UZ: '4-Qavat • IoT & ESP32 Hardware', RU: '4 Этаж • IoT и ESP32 Стенды' },
    tagline: { UZ: 'ESP32 plata, rele (relay_on) va sensorlar', RU: 'Платы ESP32, реле (relay_on) и датчики' },
  },
  {
    id: 'server_software',
    floorNum: 5,
    icon: '💾',
    prefix: 'SRV',
    accentHex: '#818cf8',
    banner: 'SOFTWARE & SERVER',
    defaultRobot: 'rover',
    name: { UZ: '5-Qavat • Software & Server Zali', RU: '5 Этаж • Софт и Дата-центр' },
    tagline: { UZ: 'LED serverlar, optik kabel va RAID tizimi', RU: 'LED-стойки серверов, кабели и RAID' },
  },
  {
    id: 'urdu_observatory',
    floorNum: 6,
    icon: '🌌',
    prefix: 'OBS',
    accentHex: '#f472b6',
    banner: 'Urganch Davlat Universiteti 1935 • 3.0',
    defaultRobot: 'dog',
    name: { UZ: '6-Qavat • Urganch Davlat Universiteti 1935 Observatoriya', RU: '6 Этаж • Обсерватория УрГУ' },
    tagline: { UZ: 'Barcha robotlar va yakuniy Reliz 3.0 yadrosi', RU: 'Все роботы и финальное Ядро Релиза 3.0' },
  },
];

export const HALL_BIOMES: Record<HallBiome, HallBiomeMeta> = {
  drone_arena: HALL_BIOME_LIST[0],
  sapper_zone: HALL_BIOME_LIST[1],
  humanoid_ai: HALL_BIOME_LIST[2],
  iot_hardware: HALL_BIOME_LIST[3],
  server_software: HALL_BIOME_LIST[4],
  urdu_observatory: HALL_BIOME_LIST[5],
};

export function getLevelBiome(level: Level): HallBiome {
  if (level.biome) return level.biome;
  const fixedMap: Record<number, HallBiome> = {
    1: 'drone_arena',
    2: 'iot_hardware',
    3: 'humanoid_ai',
    4: 'server_software',
    5: 'humanoid_ai',
    6: 'sapper_zone',
    7: 'sapper_zone',
    8: 'iot_hardware',
    9: 'server_software',
    10: 'urdu_observatory',
  };
  return fixedMap[level.id] || HALL_BIOME_LIST[(level.id - 1) % HALL_BIOME_LIST.length].id;
}

export type GameCommand = {
  name: CommandName;
  line: number;
};

export type Obstacle = {
  x: number;
  y: number;
  kind: ObstacleKind;
};

export type ItemKind = 'cartridge' | 'cat' | 'battery' | 'coffee' | 'cable' | 'esp32';

export type LevelItem = {
  x: number;
  y: number;
  kind: ItemKind;
};

export type StoryMessage = {
  id: string;
  sender: 'Kurator' | 'Mushukcha';
  text: { UZ: string; RU: string };
};

export type Level = {
  id: number;
  roomCode: string;
  biome?: HallBiome;
  title: { UZ: string; RU: string };
  subtitle: { UZ: string; RU: string };
  difficulty: { UZ: string; RU: string };
  objective: { UZ: string; RU: string };
  hint: { UZ: string; RU: string };
  width: number;
  height: number;
  robot: { x: number; y: number; direction: Direction };
  obstacles: Obstacle[];
  acids: Array<[number, number]>;
  mines?: Array<[number, number]>;
  switches?: Array<[number, number]>;
  lasers?: Array<[number, number]>;
  items: LevelItem[];
  terminal: {
    x: number;
    y: number;
    type: 'pad' | 'kiosk' | 'cat_bed';
    accepts?: ItemKind;
  };
  /** 2-stage chain mission: after insert(), robot must also return to its starting home dock! */
  returnHome?: boolean;
  recommendedRobot?: RobotModelKind;
  emergencySec?: number;
  allowed: FeatureName[];
  /** Base completion XP (7) + efficiency bonus (3/2/1) = 10 XP max */
  baseXp: number;
  par3: number;
  par2: number;
  par1: number;
  maxAttempts: number;
  bitReward: number;
  messages: StoryMessage[];
};

export type GameState = {
  x: number;
  y: number;
  direction: Direction;
  items: LevelItem[];
  carried: ItemKind | null;
  delivered: boolean;
  lasersDisabled: boolean;
  disarmedMines: string[];
  relayActive: boolean;
  scannedPulse: number;
  lastFlying: boolean;
  completed: boolean;
  failedReason: 'wall' | 'bounds' | 'acid' | 'laser' | 'mine' | 'action' | null;
};

export type ProgramStmt =
  | { kind: 'cmd'; name: CommandName; line: number }
  | { kind: 'repeat'; count: number; body: ProgramStmt[]; line: number }
  | { kind: 'if'; cond: ConditionName; body: ProgramStmt[]; line: number }
  | { kind: 'while'; cond: ConditionName; body: ProgramStmt[]; line: number };

export type SimulationStep = {
  line: number;
  command: CommandName;
  state: GameState;
};

export type SimulationResult = {
  trace: SimulationStep[];
  codeLineCount: number;
  usedLoop: boolean;
  usedCondition: boolean;
  completed: boolean;
  error: string | null;
  errorLine: number | null;
  failedState: GameState | null;
};

export const commandNames: CommandName[] = [
  'move_forward',
  'turn_left',
  'turn_right',
  'pick_up',
  'insert',
  'fly_over',
  'defuse',
  'scan',
  'relay_on',
];

export const DIR_DX: Record<Direction, number> = { 0: 0, 1: 1, 2: 0, 3: -1 };
export const DIR_DY: Record<Direction, number> = { 0: -1, 1: 0, 2: 1, 3: 0 };

export const levels: Level[] = [
  // TASK 1 — Exact match to Screenshot #4 (S-021, 5x4 lab, 8-line optimal)
  {
    id: 1,
    roomCode: 'S-021',
    title: { UZ: 'Birinchi qadam', RU: 'Первый шаг' },
    subtitle: { UZ: 'Kislotadan ehtiyot bo‘ling', RU: 'Остерегайтесь кислоты' },
    difficulty: { UZ: 'Oson', RU: 'Легко' },
    objective: {
      UZ: 'Robotni yorqin havorang ramkali katakka olib boring. Yashil kislota kataklariga tushmang!',
      RU: 'Доведите робота до подсвеченной клетки. Не наступайте на зелёную кислоту!',
    },
    hint: {
      UZ: 'Avval oldinga yuring, so‘ng chapga burilib qutini aylanib o‘ting va nishonga yeting (8 satr = 10XP).',
      RU: 'Сделайте шаг вперёд, поверните налево, обойдите ящик и встаньте на цель (8 строк = 10XP).',
    },
    width: 5,
    height: 4,
    robot: { x: 0, y: 0, direction: 2 },
    obstacles: [
      { x: 2, y: 2, kind: 'crate' },
      { x: 3, y: 0, kind: 'crate' },
      { x: 4, y: 0, kind: 'crate_amber' },
    ],
    acids: [
      [0, 3],
      [1, 3],
      [4, 3],
    ],
    items: [],
    terminal: { x: 4, y: 2, type: 'pad' },
    allowed: ['move_forward', 'turn_left', 'turn_right'],
    baseXp: 7,
    par3: 8,
    par2: 9,
    par1: 10,
    maxAttempts: 99,
    bitReward: 2,
    messages: [
      {
        id: 't1-kurator',
        sender: 'Kurator',
        text: {
          UZ: 'Xush kelibsiz! CITRON LAB S-021 sinov xonasidasiz. Robotga aniq buyruqlar yozing va havorang nishon katagiga yetkazing.',
          RU: 'Добро пожаловать в CITRON LAB S-021! Напишите команды для робота и доведите его до подсвеченной клетки.',
        },
      },
      {
        id: 't1-cat',
        sender: 'Mushukcha',
        text: {
          UZ: 'Miyov! Yashil kislotaga yaqinlashma! 8 satrda yechsang maksimal 10XP va Bit olasan!',
          RU: 'Мяу! Не наступай на зелёную кислоту! Уложишься в 8 строк — получишь 10XP и Биты!',
        },
      },
    ],
  },

  // TASK 2 — Acid corridor with turns
  {
    id: 2,
    roomCode: 'S-022',
    title: { UZ: 'Kislota yo‘lagi', RU: 'Кислотный коридор' },
    subtitle: { UZ: 'Tor yo‘lakdan xavfsiz o‘tish', RU: 'Безопасный проход по коридору' },
    difficulty: { UZ: 'Oson', RU: 'Легко' },
    objective: {
      UZ: 'Kislota sizib chiqqan pol bo‘ylab to‘siqlarni aylanib, nishon katagiga boring.',
      RU: 'Обойдите утечку кислоты и ящики, чтобы добраться до целевой клетки.',
    },
    hint: {
      UZ: 'Yuqoriga oxirigacha chiqib o‘ngga buriling, so‘ng pastga qarab nishonga yeting.',
      RU: 'Пройдите вверх до конца, поверните направо и спуститесь к цели.',
    },
    width: 6,
    height: 5,
    robot: { x: 0, y: 4, direction: 0 },
    obstacles: [
      { x: 1, y: 2, kind: 'crate' },
      { x: 1, y: 3, kind: 'crate_amber' },
      { x: 3, y: 1, kind: 'crate' },
      { x: 3, y: 2, kind: 'crate' },
    ],
    acids: [
      [1, 4],
      [2, 4],
      [2, 2],
      [4, 3],
    ],
    items: [],
    terminal: { x: 5, y: 1, type: 'pad' },
    allowed: ['move_forward', 'turn_left', 'turn_right'],
    baseXp: 7,
    par3: 12,
    par2: 14,
    par1: 16,
    maxAttempts: 50,
    bitReward: 2,
    messages: [
      {
        id: 't2-kurator',
        sender: 'Kurator',
        text: {
          UZ: 'S-022 xonasida sovutish quvuridan kislota sizib chiqqan. Xavfsiz marshrut tuzing va terminal katagiga o‘ting.',
          RU: 'В комнате S-022 произошла утечка кислоты. Проложите безопасный маршрут к цели.',
        },
      },
      {
        id: 't2-cat',
        sender: 'Mushukcha',
        text: {
          UZ: 'Miyov! Xonani yaxshiroq ko‘rish uchun chap va o‘ngdagi < > tugmalar bilan kamerani aylantirib ko‘r!',
          RU: 'Мяу! Чтобы лучше видеть комнату, покрути камеру кнопками < > по бокам!',
        },
      },
    ],
  },

  // TASK 3 — Shortest path optimization
  {
    id: 3,
    roomCode: 'S-023',
    title: { UZ: 'Qisqa marshrut', RU: 'Короткий маршрут' },
    subtitle: { UZ: 'Optimal qatorlar sonini toping', RU: 'Найдите оптимальный путь' },
    difficulty: { UZ: 'Oson', RU: 'Легко' },
    objective: {
      UZ: 'Ikki yo‘ldan eng qisqasini tanlang va maksimal 10XP oling.',
      RU: 'Выберите кратчайший из двух путей и получите максимум 10XP.',
    },
    hint: {
      UZ: 'Markazdagi qutilar orasidagi ochiq katak orqali yurish atigi 8 satr talab qiladi.',
      RU: 'Проход через центр между ящиками занимает всего 8 строк.',
    },
    width: 6,
    height: 5,
    robot: { x: 0, y: 2, direction: 1 },
    obstacles: [
      { x: 2, y: 0, kind: 'crate' },
      { x: 2, y: 1, kind: 'crate' },
      { x: 2, y: 3, kind: 'crate_amber' },
      { x: 4, y: 1, kind: 'crate' },
      { x: 4, y: 2, kind: 'crate' },
    ],
    acids: [
      [1, 0],
      [3, 4],
      [4, 4],
    ],
    items: [],
    terminal: { x: 5, y: 3, type: 'pad' },
    allowed: ['move_forward', 'turn_left', 'turn_right'],
    baseXp: 7,
    par3: 8,
    par2: 10,
    par1: 12,
    maxAttempts: 40,
    bitReward: 2,
    messages: [
      {
        id: 't3-kurator',
        sender: 'Kurator',
        text: {
          UZ: 'Yaxshi ketayapsiz! Endi kodning ixchamligi muhim — 3XP chizig‘idan oshmasdan yechishga harakat qiling.',
          RU: 'Отличный темп! Теперь важна краткость кода — уложитесь в линию 3XP.',
        },
      },
      {
        id: 't3-cat',
        sender: 'Mushukcha',
        text: {
          UZ: 'Qizil × tugmasi bilan xato satrni bir zumda o‘chirib tashlashing mumkin!',
          RU: 'Красная кнопка × мгновенно удаляет лишнюю строку кода!',
        },
      },
    ],
  },

  // TASK 4 — Exact recreation of Screenshots #1 & #2 (Server Room with 6 LED server racks)
  {
    id: 4,
    roomCode: 'S-024',
    title: { UZ: 'Server xonasi', RU: 'Серверная комната' },
    subtitle: { UZ: 'pick_up() va insert() ochildi', RU: 'Открыты pick_up() и insert()' },
    difficulty: { UZ: 'O‘rta', RU: 'Средне' },
    objective: {
      UZ: 'Stol ustidan sariq ma’lumot kartridjini pick_up() bilan oling va o‘ng burchakdagi terminalga insert() qiling.',
      RU: 'Возьмите оранжевый картридж со стола командой pick_up() и вставьте его в терминал командой insert().',
    },
    hint: {
      UZ: 'Stolga qarab pick_up() bering, orqaga burilib o‘ng chetdan terminalga yaqinlashing va insert() bering.',
      RU: 'Возьмите диск со стола, развернитесь, пройдите к терминалу справа и вызовите insert().',
    },
    width: 6,
    height: 5,
    robot: { x: 5, y: 3, direction: 3 },
    obstacles: [
      { x: 0, y: 3, kind: 'desk' },
      { x: 0, y: 4, kind: 'crate' },
      { x: 1, y: 0, kind: 'server' },
      { x: 2, y: 0, kind: 'server' },
      { x: 3, y: 0, kind: 'server' },
      { x: 1, y: 2, kind: 'server' },
      { x: 2, y: 2, kind: 'server' },
      { x: 3, y: 2, kind: 'server' },
      { x: 4, y: 2, kind: 'crate_amber' },
    ],
    acids: [[4, 0]],
    items: [{ x: 0, y: 3, kind: 'cartridge' }],
    terminal: { x: 5, y: 0, type: 'kiosk', accepts: 'cartridge' },
    allowed: ['move_forward', 'turn_left', 'turn_right', 'pick_up', 'insert'],
    baseXp: 7,
    par3: 15,
    par2: 17,
    par1: 19,
    maxAttempts: 20,
    bitReward: 3,
    messages: [
      {
        id: 't4-kurator',
        sender: 'Kurator',
        text: {
          UZ: 'Yangi buyruqlar faollashdi: pick_up() va insert()! Server xonasidagi zaxira diskni stoldan olib, boshqaruv terminaliga joylang.',
          RU: 'Новые команды разблокированы: pick_up() и insert()! Возьмите диск со стола и вставьте в терминал.',
        },
      },
      {
        id: 't4-cat',
        sender: 'Mushukcha',
        text: {
          UZ: 'Miyov! Diskni olish uchun stolga qarab turishing, joylash uchun esa terminalga qarab turishing kerak.',
          RU: 'Мяу! Чтобы взять диск — смотри на стол, а чтобы вставить — повернись к терминалу!',
        },
      },
    ],
  },

  // TASK 5 — 3D MUSHUKCHA CAT RESCUE!
  {
    id: 5,
    roomCode: 'S-025',
    title: { UZ: 'Mushukchani qutqarish 🐱', RU: 'Спасение Котика 🐱' },
    subtitle: { UZ: 'Mushukchani xavfsiz uyasiga olib boring', RU: 'Донесите Котика до безопасного домика' },
    difficulty: { UZ: 'O‘rta', RU: 'Средне' },
    objective: {
      UZ: 'Mushukcha kislotali xonada qolib ketdi! Uni stoldan pick_up() bilan ko‘tarib oling va janubiy-sharqdagi yashil yumshoq uyasiga insert() bilan qo‘ying!',
      RU: 'Котик застрял в комнате с кислотой! Возьмите его командой pick_up() и перенесите в безопасный домик командой insert()!',
    },
    hint: {
      UZ: 'Yuqoriga chiqib Mushukchani pick_up() bilan oling, so‘ng yuqori yo‘lakdan o‘ng chetga o‘tib uyaga insert() bering.',
      RU: 'Поднимитесь к Котику, вызовите pick_up(), затем обойдите серверы по верху и вызовите insert() у домика.',
    },
    width: 6,
    height: 5,
    robot: { x: 0, y: 4, direction: 0 },
    obstacles: [
      { x: 0, y: 0, kind: 'desk' },
      { x: 2, y: 1, kind: 'server' },
      { x: 2, y: 2, kind: 'server' },
      { x: 3, y: 2, kind: 'server' },
      { x: 3, y: 3, kind: 'crate' },
      { x: 4, y: 1, kind: 'crate_amber' },
    ],
    acids: [
      [1, 3],
      [2, 4],
      [4, 2],
    ],
    items: [{ x: 0, y: 0, kind: 'cat' }],
    terminal: { x: 5, y: 4, type: 'cat_bed', accepts: 'cat' },
    allowed: ['move_forward', 'turn_left', 'turn_right', 'pick_up', 'insert'],
    baseXp: 7,
    par3: 18,
    par2: 20,
    par1: 23,
    maxAttempts: 20,
    bitReward: 3,
    messages: [
      {
        id: 't5-kurator',
        sender: 'Kurator',
        text: {
          UZ: 'Shoshilinch! Laboratoriya mushukchasi S-025 burchagidagi stol ustida qolib ketdi. Uni pick_up() bilan olib, kislotadan o‘tkazib yumshoq uyasiga yetkazing!',
          RU: 'Срочно! Лабораторный Котик застрял на столе в S-025. Возьмите его командой pick_up() и отнесите в безопасный домик!',
        },
      },
      {
        id: 't5-cat',
        sender: 'Mushukcha',
        text: {
          UZ: 'Miyov! 🐱 Bu yerda hamma joy yashil kislota! Meni tezroq ko‘tarib uyamga olib bor, senga bonus Bit beraman!',
          RU: 'Мяу! 🐱 Кругом зелёная кислота! Забери меня скорее в домик, и я дам бонусные Биты!',
        },
      },
    ],
  },

  // TASK 6 — UNLOCKS repeat(N) + LASER BARRIER & FLOOR SWITCH!
  {
    id: 6,
    roomCode: 'S-026',
    title: { UZ: 'Sikl va Lazer eshik', RU: 'Цикл и Лазерный шлюз' },
    subtitle: { UZ: 'repeat(N) { ... } ochildi!', RU: 'Открыт цикл repeat(N) { ... }!' },
    difficulty: { UZ: 'O‘rta', RU: 'Средне' },
    objective: {
      UZ: 'Binafsha pol tugmasini bosib qizil lazerni o‘chiring, kartridjni oling va terminalga joylang. 3XP uchun repeat() siklidan foydalaning!',
      RU: 'Нажмите фиолетовую кнопку на полу, чтобы отключить лазер, возьмите картридж и вставьте в терминал. Для 3XP используйте repeat()!',
    },
    hint: {
      UZ: 'Masalan: repeat(4) { move_forward(); } — bitta qatorda 4 qadam! Avval (0,1) tugmasini bosing, so‘ng lazer ochiladi.',
      RU: 'Пример: repeat(4) { move_forward(); }! Сначала встаньте на кнопку (0,1), чтобы выключить красный лазер.',
    },
    width: 6,
    height: 6,
    robot: { x: 0, y: 5, direction: 0 },
    obstacles: [
      { x: 2, y: 0, kind: 'server' },
      { x: 2, y: 1, kind: 'server' },
      { x: 2, y: 3, kind: 'server' },
      { x: 2, y: 4, kind: 'server' },
      { x: 2, y: 5, kind: 'crate' },
      { x: 5, y: 0, kind: 'desk' },
      { x: 4, y: 3, kind: 'crate_amber' },
    ],
    acids: [
      [1, 1],
      [3, 1],
      [3, 4],
    ],
    switches: [[0, 2]],
    lasers: [[2, 2]],
    items: [{ x: 5, y: 0, kind: 'cartridge' }],
    terminal: { x: 0, y: 0, type: 'kiosk', accepts: 'cartridge' },
    allowed: ['move_forward', 'turn_left', 'turn_right', 'pick_up', 'insert', 'repeat'],
    baseXp: 7,
    par3: 15,
    par2: 19,
    par1: 24,
    maxAttempts: 20,
    bitReward: 4,
    messages: [
      {
        id: 't6-kurator',
        sender: 'Kurator',
        text: {
          UZ: 'Yangi kuch: repeat(N) { ... } sikli ochildi! Qizil lazer eshikni o‘chirish uchun binafsha pol tugmasidan o‘ting va uzun qadamlarni repeat() bilan qisqartiring!',
          RU: 'Открыт цикл repeat(N) { ... }! Пройдите через фиолетовую кнопку, чтобы отключить лазер, и сократите код циклом!',
        },
      },
      {
        id: 't6-cat',
        sender: 'Mushukcha',
        text: {
          UZ: 'Miyov! 5 marta move_forward() yozish o‘rniga repeat(5) { move_forward(); } deb yoz — haqiqiy dasturchidek!',
          RU: 'Мяу! Вместо 5 строк move_forward() пиши repeat(5) { move_forward(); } — как настоящий кодер!',
        },
      },
    ],
  },

  // TASK 7 — Laser Switch + Zig-Zag Acid Maze with repeat()
  {
    id: 7,
    roomCode: 'S-027',
    title: { UZ: 'Zich lazer labirinti', RU: 'Лазерный лабиринт' },
    subtitle: { UZ: 'repeat() + lazer boshqaruvi', RU: 'repeat() + отключение лазера' },
    difficulty: { UZ: 'Qiyin', RU: 'Сложно' },
    objective: {
      UZ: 'Pol tugmasini bosib lazerni o‘chiring, zig-zag yo‘ldan kartridjni olib terminalga topshiring.',
      RU: 'Отключите лазер кнопкой на полу, заберите картридж и доставьте к терминалу.',
    },
    hint: {
      UZ: 'Yuqoridan o‘ngga yurib tugmani bosing, pastga tushib diskni oling va terminalga qayting. repeat() sizga 3XP beradi!',
      RU: 'Нажмите кнопку по пути, заберите диск внизу справа и поднимитесь к терминалу с помощью repeat()!',
    },
    width: 7,
    height: 5,
    robot: { x: 0, y: 0, direction: 1 },
    obstacles: [
      { x: 1, y: 1, kind: 'crate' },
      { x: 1, y: 2, kind: 'crate' },
      { x: 3, y: 0, kind: 'server' },
      { x: 3, y: 1, kind: 'server' },
      { x: 3, y: 3, kind: 'crate_amber' },
      { x: 5, y: 1, kind: 'server' },
      { x: 5, y: 2, kind: 'server' },
      { x: 6, y: 4, kind: 'desk' },
    ],
    acids: [
      [0, 3],
      [2, 3],
      [4, 0],
      [4, 4],
    ],
    switches: [[2, 2]],
    lasers: [[6, 2]],
    items: [{ x: 6, y: 4, kind: 'cartridge' }],
    terminal: { x: 6, y: 0, type: 'kiosk', accepts: 'cartridge' },
    allowed: ['move_forward', 'turn_left', 'turn_right', 'pick_up', 'insert', 'repeat'],
    baseXp: 7,
    par3: 15,
    par2: 18,
    par1: 21,
    maxAttempts: 15,
    bitReward: 4,
    messages: [
      {
        id: 't7-kurator',
        sender: 'Kurator',
        text: {
          UZ: 'S-027 da terminal oldi qizil lazer bilan to‘silgan. Markazdagi tugmani bosib uni o‘chiring.',
          RU: 'В S-027 путь к терминалу перекрыт лазером. Нажмите кнопку в центре, чтобы открыть проход.',
        },
      },
      {
        id: 't7-cat',
        sender: 'Mushukcha',
        text: {
          UZ: 'repeat(2) { move_forward(); } dan foydalansang kod ancha ixcham va toza bo‘ladi!',
          RU: 'Используй repeat(2) { move_forward(); }, чтобы код был коротким и чистым!',
        },
      },
    ],
  },

  // TASK 8 — UNLOCKS if (front_clear()) / if (front_acid()) / while (!at_goal())!
  {
    id: 8,
    roomCode: 'S-028',
    title: { UZ: 'Aqlli sensorlar', RU: 'Умные сенсоры' },
    subtitle: { UZ: 'if() va while() ochildi!', RU: 'Открыты if() и while()!' },
    difficulty: { UZ: 'Qiyin', RU: 'Сложно' },
    objective: {
      UZ: 'Ikki kislota xandaqi va lazer to‘sig‘idan o‘tib kartridjni terminalga yetkazing. Sensorlar (if / while) va repeat() dan foydalaning!',
      RU: 'Пройдите два кислотных рва и лазер, используя сенсоры if() / while() и циклы repeat()!',
    },
    hint: {
      UZ: 'Endi if (front_clear()) { move_forward(); } yoki if (front_acid()) { turn_right(); } kabi shartli kod yozishingiz mumkin!',
      RU: 'Теперь можно писать условия if (front_clear()) { move_forward(); } и if (front_acid()) { turn_right(); }!',
    },
    width: 7,
    height: 6,
    robot: { x: 0, y: 5, direction: 0 },
    obstacles: [
      { x: 0, y: 0, kind: 'desk' },
      { x: 2, y: 0, kind: 'server' },
      { x: 2, y: 3, kind: 'crate' },
      { x: 4, y: 1, kind: 'server' },
      { x: 4, y: 2, kind: 'server' },
      { x: 5, y: 3, kind: 'crate_amber' },
    ],
    acids: [
      [2, 1],
      [2, 4],
      [2, 5],
      [4, 0],
      [4, 3],
      [4, 5],
    ],
    switches: [[1, 2]],
    lasers: [[4, 4]],
    items: [{ x: 0, y: 0, kind: 'battery' }],
    terminal: { x: 6, y: 0, type: 'kiosk', accepts: 'battery' },
    allowed: ['move_forward', 'turn_left', 'turn_right', 'pick_up', 'insert', 'repeat', 'if_cond'],
    baseXp: 7,
    par3: 15,
    par2: 19,
    par1: 24,
    maxAttempts: 15,
    bitReward: 5,
    messages: [
      {
        id: 't8-kurator',
        sender: 'Kurator',
        text: {
          UZ: 'Barcha dasturlash bloklari ochildi: if (front_clear()), if (front_acid()), if (front_wall()) va while (!at_goal())! Endi robot oldini ko‘rib o‘zi qaror qabul qiladi.',
          RU: 'Все конструкции открыты: if (front_clear()), if (front_acid()), if (front_wall()) и while (!at_goal())!',
        },
      },
      {
        id: 't8-cat',
        sender: 'Mushukcha',
        text: {
          UZ: 'Miyov!! Endi senda to‘liq algoritmik kuch bor — qisqa va aqlli kod yozib 3XP ol!',
          RU: 'Мяу!! Теперь у тебя полная алгоритмическая мощь — напиши умный код на 3XP!',
        },
      },
    ],
  },

  // TASK 9 — Backup Datacenter (Lasers + Repeat + Sensors)
  {
    id: 9,
    roomCode: 'S-029',
    title: { UZ: 'Zaxira data-markaz', RU: 'Резервный дата-центр' },
    subtitle: { UZ: 'Katta server zali algoritmi', RU: 'Алгоритм большого дата-центра' },
    difficulty: { UZ: 'Qiyin', RU: 'Сложно' },
    objective: {
      UZ: 'Markaziy stoldan kartridjni oling, lazerni o‘chirib o‘ng burchakdagi terminalga o‘rnating.',
      RU: 'Заберите диск с центрального стола, отключите лазер и вставьте в терминал.',
    },
    hint: {
      UZ: 'repeat(3) { move_forward(); } bilan tez pastga tushing, markazdagi tugma va diskni oling, so‘ng o‘ng chetdan ko‘tariling.',
      RU: 'Спуститесь циклом repeat(3), возьмите диск в центре и поднимитесь по правому коридору.',
    },
    width: 7,
    height: 6,
    robot: { x: 0, y: 0, direction: 2 },
    obstacles: [
      { x: 1, y: 1, kind: 'server' },
      { x: 1, y: 2, kind: 'server' },
      { x: 1, y: 4, kind: 'crate' },
      { x: 3, y: 1, kind: 'server' },
      { x: 3, y: 2, kind: 'desk' },
      { x: 3, y: 4, kind: 'server' },
      { x: 5, y: 1, kind: 'server' },
      { x: 5, y: 2, kind: 'server' },
      { x: 5, y: 3, kind: 'crate_amber' },
    ],
    acids: [
      [2, 0],
      [2, 5],
      [4, 0],
      [4, 1],
      [4, 2],
    ],
    switches: [[3, 3]],
    lasers: [[6, 2]],
    items: [{ x: 3, y: 2, kind: 'cartridge' }],
    terminal: { x: 6, y: 0, type: 'kiosk', accepts: 'cartridge' },
    allowed: ['move_forward', 'turn_left', 'turn_right', 'pick_up', 'insert', 'repeat', 'if_cond'],
    baseXp: 7,
    par3: 14,
    par2: 18,
    par1: 22,
    maxAttempts: 12,
    bitReward: 5,
    messages: [
      {
        id: 't9-kurator',
        sender: 'Kurator',
        text: {
          UZ: 'Oxirgi bosqichdan bir qadam oldindasiz! Zaxira data-markaz lazerlarini o‘chirib tizimni tiklang.',
          RU: 'Один шаг до финала! Отключите лазеры резервного дата-центра и восстановите систему.',
        },
      },
      {
        id: 't9-cat',
        sender: 'Mushukcha',
        text: {
          UZ: 'Tugma xuddi disk stoli yonida! Diskni olish uchun turganingda lazerni ham o‘chirasan!',
          RU: 'Кнопка прямо возле стола с диском — подбирая диск, ты сразу откроешь лазер!',
        },
      },
    ],
  },

  // TASK 10 — Final Boss: CITRON Yadro 99.9%
  {
    id: 10,
    roomCode: 'S-030',
    title: { UZ: 'CITRON Yadro 99.9%', RU: 'Ядро CITRON 99.9%' },
    subtitle: { UZ: 'Yakuniy muhandislik sinovi', RU: 'Финальный инженерный релиз' },
    difficulty: { UZ: 'Ekspert', RU: 'Эксперт' },
    objective: {
      UZ: 'Yakuniy reliz 99.9% da qotib qoldi! Lazer to‘sig‘ini o‘chiring, kartridjni oling va asosiy CITRON Yadro terminalini ishga tushiring!',
      RU: 'Сборка застряла на 99.9%! Отключите лазер, заберите картридж и запустите главный терминал Ядра CITRON!',
    },
    hint: {
      UZ: 'repeat(5) { move_forward(); } bilan chap burchakdagi diskni oling, tugmani bosib yuqoriga ko‘tariling va relizni chiqaring!',
      RU: 'Дойдите циклом repeat(5) до диска слева, затем поднимитесь к Ядру и завершите сборку!',
    },
    width: 7,
    height: 6,
    robot: { x: 6, y: 5, direction: 3 },
    obstacles: [
      { x: 0, y: 5, kind: 'desk' },
      { x: 1, y: 1, kind: 'server' },
      { x: 1, y: 3, kind: 'crate' },
      { x: 6, y: 2, kind: 'crate' },
      { x: 3, y: 1, kind: 'server' },
      { x: 3, y: 2, kind: 'server' },
      { x: 4, y: 4, kind: 'crate_amber' },
      { x: 5, y: 1, kind: 'server' },
      { x: 5, y: 2, kind: 'server' },
      { x: 5, y: 3, kind: 'server' },
    ],
    acids: [
      [0, 2],
      [0, 1],
      [1, 2],
      [4, 2],
      [4, 1],
      [6, 3],
    ],
    switches: [[2, 5]],
    lasers: [[2, 1]],
    items: [{ x: 0, y: 5, kind: 'cartridge' }],
    terminal: { x: 4, y: 0, type: 'kiosk', accepts: 'cartridge' },
    allowed: ['move_forward', 'turn_left', 'turn_right', 'pick_up', 'insert', 'repeat', 'if_cond'],
    baseXp: 7,
    par3: 12,
    par2: 15,
    par1: 18,
    maxAttempts: 10,
    bitReward: 6,
    messages: [
      {
        id: 't10-kurator',
        sender: 'Kurator',
        text: {
          UZ: 'Yakuniy sinov — CITRON Yadro 99.9%! Bu vazifani bajarsangiz, reliz 100% ga chiqadi va siz «CITRON LAB Ustasi» unvoniga erishasiz!',
          RU: 'Финальный релиз 99.9% — Ядро CITRON! Пройдите это испытание и станьте мастером CITRON LAB!',
        },
      },
      {
        id: 't10-cat',
        sender: 'Mushukcha',
        text: {
          UZ: 'Miyov!! Senga ishonaman! repeat(5) sikli bilan 11 satrdan kam kod yozib afsonaga aylan!',
          RU: 'Мяу!! Я в тебя верю! Используй repeat(5) и уложись в 11 строк!',
        },
      },
    ],
  },
];

export function initialState(level: Level): GameState {
  const startOnSwitch = Boolean(level.switches?.some(([sx, sy]) => sx === level.robot.x && sy === level.robot.y));
  return {
    x: level.robot.x,
    y: level.robot.y,
    direction: level.robot.direction,
    items: level.items.map(item => ({ ...item })),
    carried: null,
    delivered: false,
    lasersDisabled: startOnSwitch,
    disarmedMines: [],
    relayActive: false,
    scannedPulse: 0,
    lastFlying: false,
    completed: false,
    failedReason: null,
  };
}

export function calculateLevelXp(
  level: Level,
  codeLineCount: number
): { total: number; base: number; bonus: number; tier: 0 | 1 | 2 | 3 } {
  let bonus: 0 | 1 | 2 | 3 = 0;
  if (codeLineCount <= level.par3) bonus = 3;
  else if (codeLineCount <= level.par2) bonus = 2;
  else if (codeLineCount <= level.par1) bonus = 1;
  return {
    base: level.baseXp,
    bonus,
    tier: bonus,
    total: level.baseXp + bonus,
  };
}

// ============================================================================
// REAL CODING LANGUAGE PARSER (Commands + repeat(N) + if() + while())
// ============================================================================

type RawToken = { text: string; line: number };

function tokenizeSource(source: string): RawToken[] {
  const lines = source.split(/\r?\n/);
  const tokens: RawToken[] = [];
  lines.forEach((raw, idx) => {
    const clean = raw.replace(/\/\/.*$/, '').trim();
    if (!clean) return;
    // Allow inline single-line blocks like: repeat(4) { move_forward(); }
    const inlineMatch = clean.match(/^((?:repeat|if|while)\s*\([^)]*\)\s*\{)(.+)\}$/);
    if (inlineMatch) {
      tokens.push({ text: inlineMatch[1].trim(), line: idx + 1 });
      const innerParts = inlineMatch[2]
        .split(';')
        .map(s => s.trim())
        .filter(Boolean);
      innerParts.forEach(p => tokens.push({ text: `${p};`, line: idx + 1 }));
      tokens.push({ text: '}', line: idx + 1 });
      return;
    }
    tokens.push({ text: clean, line: idx + 1 });
  });
  return tokens;
}

export function countMeaningfulLines(source: string): number {
  return source
    .split(/\r?\n/)
    .map(l => l.replace(/\/\/.*$/, '').trim())
    .filter(l => l.length > 0 && l !== '}').length;
}

function parseCondition(raw: string, line: number, lang: Language): ConditionName {
  const c = raw.replace(/\s+/g, '').replace(/\(\)$/, '');
  if (c === 'front_clear' || c === 'is_clear') return 'front_clear';
  if (c === 'front_wall' || c === 'is_wall' || c === 'front_blocked' || c === 'is_blocked') return 'front_wall';
  if (c === 'front_acid' || c === 'is_acid') return 'front_acid';
  if (c === 'mine_ahead' || c === 'front_mine' || c === 'is_mine') return 'mine_ahead';
  if (c === '!at_goal' || c === 'not_at_goal') return '!at_goal';
  throw new Error(
    lang === 'UZ'
      ? `${line}-satr: noma’lum shart “${raw}”. Masalan: front_clear(), front_wall(), front_acid(), mine_ahead(), !at_goal()`
      : `Строка ${line}: неизвестное условие «${raw}». Доступно: front_clear(), front_wall(), front_acid(), mine_ahead(), !at_goal()`
  );
}

export function parseStructuredProgram(
  source: string,
  allowed: FeatureName[],
  lang: Language = 'UZ'
): { ast: ProgramStmt[]; codeLineCount: number; usedLoop: boolean; usedCondition: boolean } {
  if (source.length > 16_000) {
    throw new Error(lang === 'UZ' ? 'Kod 16 000 belgidan oshmasligi kerak.' : 'Код не должен превышать 16 000 символов.');
  }

  const tokens = tokenizeSource(source);
  if (tokens.length === 0) {
    throw new Error(lang === 'UZ' ? 'Avval buyruqlar ketma-ketligini yozing.' : 'Сначала введите команды для робота.');
  }

  let usedLoop = false;
  let usedCondition = false;
  let cursor = 0;

  const parseBlock = (insideBlock: boolean): ProgramStmt[] => {
    const out: ProgramStmt[] = [];
    while (cursor < tokens.length) {
      const tok = tokens[cursor];

      if (tok.text === '}') {
        if (!insideBlock) {
          throw new Error(
            lang === 'UZ' ? `${tok.line}-satr: ortiqcha yopuvchi “}” qavs.` : `Строка ${tok.line}: лишняя скобка «}».`
          );
        }
        cursor++;
        return out;
      }

      // repeat(N) {
      const repMatch = tok.text.match(/^repeat\s*\(\s*(\d+)\s*\)\s*\{$/);
      if (repMatch) {
        if (!allowed.includes('repeat')) {
          throw new Error(
            lang === 'UZ'
              ? `${tok.line}-satr: repeat() sikli Task 6 dan boshlab ochiladi.`
              : `Строка ${tok.line}: цикл repeat() открывается с Task 6.`
          );
        }
        const count = Number(repMatch[1]);
        if (!Number.isInteger(count) || count < 1 || count > 30) {
          throw new Error(
            lang === 'UZ'
              ? `${tok.line}-satr: repeat() soni 1 dan 30 gacha bo‘lishi kerak.`
              : `Строка ${tok.line}: число в repeat() должно быть от 1 до 30.`
          );
        }
        usedLoop = true;
        cursor++;
        const body = parseBlock(true);
        out.push({ kind: 'repeat', count, body, line: tok.line });
        continue;
      }

      // if (cond) {
      const ifMatch = tok.text.match(/^if\s*\(([^)]+)\)\s*\{$/);
      if (ifMatch) {
        if (!allowed.includes('if_cond')) {
          throw new Error(
            lang === 'UZ'
              ? `${tok.line}-satr: if() shart operatori Task 8 dan boshlab ochiladi.`
              : `Строка ${tok.line}: условие if() открывается с Task 8.`
          );
        }
        const cond = parseCondition(ifMatch[1].trim(), tok.line, lang);
        usedCondition = true;
        cursor++;
        const body = parseBlock(true);
        out.push({ kind: 'if', cond, body, line: tok.line });
        continue;
      }

      // while (cond) {
      const whileMatch = tok.text.match(/^while\s*\(([^)]+)\)\s*\{$/);
      if (whileMatch) {
        if (!allowed.includes('if_cond')) {
          throw new Error(
            lang === 'UZ'
              ? `${tok.line}-satr: while() sikli Task 8 dan boshlab ochiladi.`
              : `Строка ${tok.line}: цикл while() открывается с Task 8.`
          );
        }
        const cond = parseCondition(whileMatch[1].trim(), tok.line, lang);
        usedLoop = true;
        usedCondition = true;
        cursor++;
        const body = parseBlock(true);
        out.push({ kind: 'while', cond, body, line: tok.line });
        continue;
      }

      // Basic command: move_forward();
      const cmdMatch = tok.text.match(/^([a-z_]+)\(\)\s*;?$/);
      if (!cmdMatch) {
        throw new Error(
          lang === 'UZ'
            ? `${tok.line}-satr: sintaksis xato (“${tok.text}”). Masalan: move_forward(); yoki repeat(3) {`
            : `Строка ${tok.line}: синтаксическая ошибка («${tok.text}»). Например: move_forward();`
        );
      }
      const name = cmdMatch[1] as CommandName;
      if (!commandNames.includes(name)) {
        throw new Error(
          lang === 'UZ'
            ? `${tok.line}-satr: “${cmdMatch[1]}” noma’lum buyruq.`
            : `Строка ${tok.line}: неизвестная команда «${cmdMatch[1]}».`
        );
      }
      if (!allowed.includes(name)) {
        throw new Error(
          lang === 'UZ'
            ? `${tok.line}-satr: ${name}() bu bosqichda ochilmagan.`
            : `Строка ${tok.line}: команда ${name}() пока закрыта на этом уровне.`
        );
      }
      out.push({ kind: 'cmd', name, line: tok.line });
      cursor++;
    }

    if (insideBlock) {
      throw new Error(
        lang === 'UZ' ? 'Blok yopilmagan: oxiriga “}” qavs qo‘ying.' : 'Незакрытый блок: добавьте закрывающую скобку «}».'
      );
    }
    return out;
  };

  const ast = parseBlock(false);
  return { ast, codeLineCount: countMeaningfulLines(source), usedLoop, usedCondition };
}

// Legacy helper kept for BFS tests & simple flat command lists
export function parseProgram(source: string, allowed: FeatureName[], lang: Language = 'UZ'): GameCommand[] {
  const { ast } = parseStructuredProgram(source, allowed, lang);
  const flat: GameCommand[] = [];
  const walk = (stmts: ProgramStmt[]) => {
    for (const s of stmts) {
      if (s.kind === 'cmd') flat.push({ name: s.name, line: s.line });
      else if (s.kind === 'repeat') {
        for (let i = 0; i < s.count; i++) walk(s.body);
      }
    }
  };
  walk(ast);
  return flat;
}

function evalCondition(cond: ConditionName, state: GameState, level: Level): boolean {
  if (cond === '!at_goal') return !state.completed;
  const nx = state.x + DIR_DX[state.direction];
  const ny = state.y + DIR_DY[state.direction];
  const outOfBounds = nx < 0 || nx >= level.width || ny < 0 || ny >= level.height;
  const hitObs = level.obstacles.some(o => o.x === nx && o.y === ny);
  const hitKiosk =
    (level.terminal.type === 'kiosk' || level.terminal.type === 'cat_bed') &&
    level.terminal.x === nx &&
    level.terminal.y === ny;
  const hitLaser = !state.lasersDisabled && Boolean(level.lasers?.some(([lx, ly]) => lx === nx && ly === ny));
  const hitAcid = level.acids.some(([ax, ay]) => ax === nx && ay === ny);
  const hitMine = Boolean(
    level.mines?.some(([mx, my]) => mx === nx && my === ny && !state.disarmedMines.includes(`${mx},${my}`))
  );

  if (cond === 'mine_ahead') return hitMine;
  if (cond === 'front_acid') return hitAcid;
  if (cond === 'front_wall') return outOfBounds || hitObs || hitKiosk || hitLaser;
  return !outOfBounds && !hitObs && !hitKiosk && !hitLaser && !hitAcid && !hitMine;
}

export function executeCommand(
  state: GameState,
  command: GameCommand,
  level: Level,
  lang: Language = 'UZ'
): GameState {
  const next: GameState = {
    ...state,
    items: state.items.map(item => ({ ...item })),
    disarmedMines: [...state.disarmedMines],
    lastFlying: false,
    failedReason: null,
  };

  const hasArmedMine = (mx: number, my: number) =>
    Boolean(level.mines?.some(([x, y]) => x === mx && y === my && !next.disarmedMines.includes(`${x},${y}`)));

  if (command.name === 'turn_left') {
    next.direction = ((next.direction + 3) % 4) as Direction;
  } else if (command.name === 'turn_right') {
    next.direction = ((next.direction + 1) % 4) as Direction;
  } else if (command.name === 'move_forward') {
    const x = next.x + DIR_DX[next.direction];
    const y = next.y + DIR_DY[next.direction];
    if (x < 0 || x >= level.width || y < 0 || y >= level.height) {
      throw new Error(
        lang === 'UZ'
          ? `${command.line}-satr: robot xona devoriga urildi!`
          : `Строка ${command.line}: робот упёрся в стену комнаты!`
      );
    }
    if (level.obstacles.some(obs => obs.x === x && obs.y === y)) {
      throw new Error(
        lang === 'UZ'
          ? `${command.line}-satr: oldinda to‘siq (quti yoki server) bor!`
          : `Строка ${command.line}: впереди препятствие!`
      );
    }
    if (!next.lasersDisabled && level.lasers?.some(([lx, ly]) => lx === x && ly === y)) {
      throw new Error(
        lang === 'UZ'
          ? `${command.line}-satr: LAZER TO‘SIG‘I! Pol tugmasini bosing, scan() yoki relay_on() bering!`
          : `Строка ${command.line}: ЛАЗЕР! Нажмите кнопку, вызовите scan() или relay_on()!`
      );
    }
    if ((level.terminal.type === 'kiosk' || level.terminal.type === 'cat_bed') && level.terminal.x === x && level.terminal.y === y) {
      throw new Error(
        lang === 'UZ'
          ? `${command.line}-satr: bu katak ichiga kirib bo‘lmaydi, unga qarab insert() bering!`
          : `Строка ${command.line}: нельзя зайти на эту клетку, встаньте рядом и вызовите insert()!`
      );
    }
    next.x = x;
    next.y = y;
    if (level.switches?.some(([sx, sy]) => sx === x && sy === y)) {
      next.lasersDisabled = true;
    }
    if (hasArmedMine(x, y)) {
      next.failedReason = 'mine';
      throw new Error(
        lang === 'UZ'
          ? `${command.line}-satr: MINA / QISQA TUTASHUV! Sapyor bilan defuse() qiling yoki Dron bilan fly_over() bering!`
          : `Строка ${command.line}: МИНА! Обезвредьте командой defuse() или перелетите через fly_over()!`
      );
    }
    if (level.acids.some(([ax, ay]) => ax === x && ay === y)) {
      next.failedReason = 'acid';
      throw new Error(
        lang === 'UZ'
          ? `${command.line}-satr: KISLOTA! Robot kislota katagiga tushib ishdan chiqdi!`
          : `Строка ${command.line}: КИСЛОТА! Робот наступил на кислотную плитку!`
      );
    }
  } else if (command.name === 'fly_over') {
    // Quadcopter Drone aerial leap: flies 2 tiles forward RIGHT OVER acid, mines, crates or lasers!
    const lx = next.x + DIR_DX[next.direction] * 2;
    const ly = next.y + DIR_DY[next.direction] * 2;
    if (lx < 0 || lx >= level.width || ly < 0 || ly >= level.height) {
      throw new Error(
        lang === 'UZ'
          ? `${command.line}-satr: fly_over() qo‘nish joyi xonadan tashqarida!`
          : `Строка ${command.line}: точка посадки fly_over() за пределами комнаты!`
      );
    }
    if (
      level.obstacles.some(obs => obs.x === lx && obs.y === ly) ||
      ((level.terminal.type === 'kiosk' || level.terminal.type === 'cat_bed') && level.terminal.x === lx && level.terminal.y === ly)
    ) {
      throw new Error(
        lang === 'UZ'
          ? `${command.line}-satr: fly_over() qo‘nish katagida to‘siq bor!`
          : `Строка ${command.line}: на клетке посадки fly_over() препятствие!`
      );
    }
    if (!next.lasersDisabled && level.lasers?.some(([x, y]) => x === lx && y === ly)) {
      throw new Error(
        lang === 'UZ'
          ? `${command.line}-satr: fly_over() qo‘nish nuqtasida lazer bor!`
          : `Строка ${command.line}: на клетке посадки лазер!`
      );
    }
    next.x = lx;
    next.y = ly;
    next.lastFlying = true;
    if (level.switches?.some(([sx, sy]) => sx === lx && sy === ly)) {
      next.lasersDisabled = true;
    }
    if (hasArmedMine(lx, ly)) {
      next.failedReason = 'mine';
      throw new Error(
        lang === 'UZ'
          ? `${command.line}-satr: MINA! Qo‘nish nuqtasida mina bor!`
          : `Строка ${command.line}: МИНА на клетке посадки!`
      );
    }
    if (level.acids.some(([ax, ay]) => ax === lx && ay === ly)) {
      next.failedReason = 'acid';
      throw new Error(
        lang === 'UZ'
          ? `${command.line}-satr: KISLOTA! Dron kislota ustiga qo‘ndi!`
          : `Строка ${command.line}: КИСЛОТА! Дрон приземлился в кислоту!`
      );
    }
  } else if (command.name === 'defuse') {
    // Sapper EOD Robot: disarms a mine or cuts a laser right in front!
    const tx = next.x + DIR_DX[next.direction];
    const ty = next.y + DIR_DY[next.direction];
    const mineKey = `${tx},${ty}`;
    if (hasArmedMine(tx, ty)) {
      next.disarmedMines.push(mineKey);
    } else if (!next.lasersDisabled && level.lasers?.some(([x, y]) => x === tx && y === ty)) {
      next.lasersDisabled = true;
    } else {
      throw new Error(
        lang === 'UZ'
          ? `${command.line}-satr: oldinda zararsizlantiriladigan mina yoki lazer yo‘q.`
          : `Строка ${command.line}: впереди нет мины или лазера для обезвреживания.`
      );
    }
  } else if (command.name === 'scan') {
    // Humanoid LiDAR Scan: disables laser security grid & disarms any adjacent mine!
    next.scannedPulse += 1;
    next.lasersDisabled = true;
    for (const [mx, my] of level.mines || []) {
      if (Math.abs(mx - next.x) + Math.abs(my - next.y) <= 1) {
        const k = `${mx},${my}`;
        if (!next.disarmedMines.includes(k)) next.disarmedMines.push(k);
      }
    }
  } else if (command.name === 'relay_on') {
    // IoT Hardware Relay command: toggles campus relay -> disables laser gates remotely!
    next.relayActive = true;
    next.lasersDisabled = true;
  } else if (command.name === 'pick_up') {
    if (next.carried) {
      throw new Error(
        lang === 'UZ'
          ? `${command.line}-satr: robot qo‘lida allaqachon kartridj bor.`
          : `Строка ${command.line}: робот уже несёт картридж.`
      );
    }
    const tx = next.x + DIR_DX[next.direction];
    const ty = next.y + DIR_DY[next.direction];
    const at = next.items.findIndex(item => item.x === tx && item.y === ty);
    if (at < 0) {
      throw new Error(
        lang === 'UZ'
          ? `${command.line}-satr: oldingizda olinadigan kartridj yo‘q.`
          : `Строка ${command.line}: перед роботом нет картриджа.`
      );
    }
    next.carried = next.items[at].kind;
    next.items.splice(at, 1);
  } else if (command.name === 'insert') {
    const tx = next.x + DIR_DX[next.direction];
    const ty = next.y + DIR_DY[next.direction];
    const facingTerminal = tx === level.terminal.x && ty === level.terminal.y;
    if (!facingTerminal) {
      throw new Error(
        lang === 'UZ'
          ? `${command.line}-satr: robot terminalga yuzlanib turishi kerak.`
          : `Строка ${command.line}: робот должен стоять лицом к терминалу.`
      );
    }
    if (!next.carried) {
      throw new Error(
        lang === 'UZ'
          ? `${command.line}-satr: joylash uchun avval kartridjni pick_up() bilan oling.`
          : `Строка ${command.line}: сначала подберите картридж командой pick_up().`
      );
    }
    next.carried = null;
    next.delivered = true;
  }

  next.completed =
    level.items.length === 0
      ? next.x === level.terminal.x && next.y === level.terminal.y
      : level.returnHome
        ? next.delivered && next.x === level.robot.x && next.y === level.robot.y
        : next.delivered;

  return next;
}

export function simulateProgram(source: string, level: Level, lang: Language = 'UZ'): SimulationResult {
  const { ast, codeLineCount, usedLoop, usedCondition } = parseStructuredProgram(source, level.allowed, lang);
  const trace: SimulationStep[] = [];
  let state = initialState(level);
  const MAX_STEPS = 160;
  let error: string | null = null;
  let errorLine: number | null = null;
  let failedState: GameState | null = null;

  const execBlock = (stmts: ProgramStmt[]) => {
    for (const stmt of stmts) {
      if (error || state.completed) return;
      if (stmt.kind === 'cmd') {
        if (trace.length >= MAX_STEPS) {
          error =
            lang === 'UZ'
              ? `${stmt.line}-satr: cheksiz sikl (160 qadamdan oshib ketdi)!`
              : `Строка ${stmt.line}: бесконечный цикл (превышено 160 шагов)!`;
          errorLine = stmt.line;
          failedState = { ...state, failedReason: 'action' };
          return;
        }
        try {
          state = executeCommand(state, { name: stmt.name, line: stmt.line }, level, lang);
          trace.push({ line: stmt.line, command: stmt.name, state });
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err);
          error = msg;
          errorLine = stmt.line;
          if (msg.includes('KISLOTA') || msg.includes('КИСЛОТА')) {
            failedState = {
              ...state,
              x: state.x + DIR_DX[state.direction],
              y: state.y + DIR_DY[state.direction],
              failedReason: 'acid',
            };
          } else if (msg.includes('LAZER') || msg.includes('ЛАЗЕР')) {
            failedState = { ...state, failedReason: 'laser' };
          } else {
            failedState = { ...state, failedReason: 'wall' };
          }
          return;
        }
      } else if (stmt.kind === 'repeat') {
        for (let i = 0; i < stmt.count; i++) {
          execBlock(stmt.body);
          if (error || state.completed) return;
        }
      } else if (stmt.kind === 'if') {
        if (evalCondition(stmt.cond, state, level)) {
          execBlock(stmt.body);
        }
      } else if (stmt.kind === 'while') {
        let guard = 0;
        while (evalCondition(stmt.cond, state, level) && !error && !state.completed) {
          guard++;
          if (guard > 80 || trace.length >= MAX_STEPS) {
            error =
              lang === 'UZ'
                ? `${stmt.line}-satr: while() cheksiz siklga tushib qoldi!`
                : `Строка ${stmt.line}: цикл while() зациклился!`;
            errorLine = stmt.line;
            failedState = { ...state, failedReason: 'action' };
            return;
          }
          execBlock(stmt.body);
        }
      }
    }
  };

  execBlock(ast);

  return {
    trace,
    codeLineCount,
    usedLoop,
    usedCondition,
    completed: !error && state.completed,
    error,
    errorLine,
    failedState,
  };
}


// ============================================================================
// INFINITE PROCEDURAL 3D LAB GENERATOR (Task 11, 12, 13 ... ∞ — BFS Verified!)
// ============================================================================

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function quickBfsSteps(level: Level, allowFly = true): number | null {
  const start = initialState(level);
  const key = (s: GameState) =>
    `${s.x},${s.y},${s.direction},${s.carried ?? ''},${s.items.length},${s.lasersDisabled ? 1 : 0},${s.delivered ? 1 : 0},${s.disarmedMines.join('|')}`;
  const visited = new Set<string>([key(start)]);
  const q: Array<{ s: GameState; d: number }> = [{ s: start, d: 0 }];
  const cmds: CommandName[] = allowFly
    ? [
        'move_forward',
        'turn_left',
        'turn_right',
        'pick_up',
        'insert',
        'fly_over',
        'defuse',
        'scan',
        'relay_on',
      ]
    : [
        'move_forward',
        'turn_left',
        'turn_right',
        'pick_up',
        'insert',
        'defuse',
        'scan',
        'relay_on',
      ];

  while (q.length > 0) {
    const cur = q.shift()!;
    if (cur.s.completed) return cur.d;
    if (cur.d >= 40) continue;
    for (const name of cmds) {
      if (!level.allowed.includes(name)) continue;
      try {
        const next = executeCommand(cur.s, { name, line: 1 }, level, 'UZ');
        const k = key(next);
        if (!visited.has(k)) {
          visited.add(k);
          q.push({ s: next, d: cur.d + 1 });
        }
      } catch {
        // invalid
      }
    }
  }
  return null;
}

const infiniteLevelCache = new Map<number, Level>();

export function getLevelById(id: number): Level {
  const fixed = levels.find(l => l.id === id);
  if (fixed) return fixed;

  const safeId = Math.max(11, Math.floor(id));
  const cached = infiniteLevelCache.get(safeId);
  if (cached) return cached;

  // 6 Real Hardware/Robotics Digital Twin Mission Archetypes!
  // 0: Drone Flight Acid Maze (drone_arena)
  // 1: Cyber Dog Cat Rescue + Return (humanoid_ai)
  // 2: Sapper Minefield + Battery (sapper_zone)
  // 3: IoT ESP32 Board + Relay + Return (iot_hardware)
  // 4: Server Cable + Software Vault (server_software)
  // 5: Observatory Core + Return (urdu_observatory)
  const archetype = safeId % 6;
  const returnHome = archetype === 1 || archetype === 3 || archetype === 5;
  const biomeOrder: HallBiome[] = [
    'drone_arena',
    'humanoid_ai',
    'sapper_zone',
    'iot_hardware',
    'server_software',
    'urdu_observatory',
  ];
  const biome: HallBiome = biomeOrder[archetype];
  const biomeMeta = HALL_BIOMES[biome];
  const recommendedRobot: RobotModelKind = biomeMeta.defaultRobot;
  const isEmergency = safeId % 3 === 0;
  const width = 6 + (safeId % 2);
  const height = 5 + ((safeId + 1) % 2);
  const roomCode = `${biomeMeta.prefix}-${String(20 + safeId).padStart(3, '0')}`;

  // Rotate start & target corners across all 4 quadrants so every infinite room feels brand new!
  const cornerPairs: Array<[[number, number, Direction], [number, number]]> = [
    [[0, height - 1, 0], [width - 1, 0]],
    [[0, 0, 1], [width - 1, height - 1]],
    [[width - 1, height - 1, 3], [0, 0]],
    [[width - 1, 0, 2], [0, height - 1]],
  ];
  const [[startX, startY, startDir], [termX, termY]] = cornerPairs[safeId % cornerPairs.length];

  const inBounds = (x: number, y: number) => x >= 0 && y >= 0 && x < width && y < height;
  const orthoNeighbors = (x: number, y: number): Array<[number, number]> =>
    (
      [
        [x + 1, y],
        [x - 1, y],
        [x, y + 1],
        [x, y - 1],
      ] as Array<[number, number]>
    ).filter(([nx, ny]) => inBounds(nx, ny));

  for (let salt = 0; salt < 80; salt++) {
    const rand = mulberry32(safeId * 9973 + salt * 7919);
    const rInt = (max: number) => Math.floor(rand() * max);

    const occupied = new Set<string>();
    const protectedWalkable = new Set<string>();
    const mark = (x: number, y: number) => occupied.add(`${x},${y}`);
    const isFree = (x: number, y: number) => !occupied.has(`${x},${y}`) && !protectedWalkable.has(`${x},${y}`);

    mark(startX, startY);
    mark(termX, termY);

    // ALWAYS keep the immediate forward tile in front of spawn AND one side exit completely open!
    // Prevents any robot/drone from ever spawning trapped/squeezed in a corner!
    const fwdX = startX + DIR_DX[startDir];
    const fwdY = startY + DIR_DY[startDir];
    if (inBounds(fwdX, fwdY)) protectedWalkable.add(`${fwdX},${fwdY}`);
    for (const [nx, ny] of orthoNeighbors(startX, startY)) {
      protectedWalkable.add(`${nx},${ny}`);
    }
    // Keep at least one immediate approach tile beside the terminal clear of permanent walls/acids!
    const termAdj = orthoNeighbors(termX, termY);
    if (termAdj.length > 0) {
      protectedWalkable.add(`${termAdj[0][0]},${termAdj[0][1]}`);
    }

    const obstacles: Obstacle[] = [];
    const acids: Array<[number, number]> = [];
    const mines: Array<[number, number]> = [];
    const switches: Array<[number, number]> = [];
    const lasers: Array<[number, number]> = [];
    const items: LevelItem[] = [];

    // Item + desk for archetypes 1..5 (placed strictly in interior so robot can approach cleanly!)
    let deskCoord: [number, number] | null = null;
    if (archetype !== 0) {
      for (let tries = 0; tries < 16; tries++) {
        const deskX = 1 + rInt(Math.max(1, width - 2));
        const deskY = 1 + rInt(Math.max(1, height - 2));
        if (isFree(deskX, deskY)) {
          mark(deskX, deskY);
          deskCoord = [deskX, deskY];
          obstacles.push({ x: deskX, y: deskY, kind: 'desk' });
          const itemKind: ItemKind =
            archetype === 1
              ? 'cat'
              : archetype === 2
                ? 'battery'
                : archetype === 3
                  ? 'esp32'
                  : archetype === 4
                    ? 'cable'
                    : 'cartridge';
          items.push({ x: deskX, y: deskY, kind: itemKind });
          break;
        }
      }
      if (!deskCoord) continue;
    }

    // Add floor switch + red laser barrier (never on protected spawn tiles!)
    const swX = 1 + rInt(Math.max(1, width - 2));
    const swY = 1 + rInt(Math.max(1, height - 2));
    if (isFree(swX, swY)) {
      mark(swX, swY);
      switches.push([swX, swY]);
    }
    const lx = Math.max(1, Math.min(width - 2, termX === 0 ? 1 : width - 2));
    const ly = Math.max(1, Math.min(height - 2, termY === 0 ? 1 : height - 2));
    if (isFree(lx, ly)) {
      mark(lx, ly);
      lasers.push([lx, ly]);
    }

    // Place EOD mines in Sapper Zone & Observatory (only in interior, never trapping spawn!)
    if (archetype === 2 || archetype === 5) {
      const mineCount = archetype === 2 ? 2 : 1;
      for (let i = 0; i < mineCount; i++) {
        const mx = 1 + rInt(Math.max(1, width - 2));
        const my = 1 + rInt(Math.max(1, height - 2));
        if (isFree(mx, my)) {
          mark(mx, my);
          mines.push([mx, my]);
        }
      }
    }

    // Place servers & crates (clean balanced count, never crowding spawn or blocking desks)
    const propCount = 3 + (safeId % 3);
    for (let i = 0; i < propCount; i++) {
      const px = rInt(width);
      const py = rInt(height);
      if (!isFree(px, py)) continue;
      mark(px, py);
      const kind: ObstacleKind =
        archetype === 4 || archetype === 5
          ? i % 3 === 0
            ? 'crate_amber'
            : 'server'
          : i % 2 === 0
            ? 'crate'
            : 'crate_amber';
      obstacles.push({ x: px, y: py, kind });
    }

    // Place glowing green acid tiles (never on spawn neighbors!)
    const acidCount = archetype === 0 ? 4 : 2 + (safeId % 2);
    for (let i = 0; i < acidCount; i++) {
      const ax = rInt(width);
      const ay = rInt(height);
      if (!isFree(ax, ay)) continue;
      mark(ax, ay);
      acids.push([ax, ay]);
    }

    // Verify desk & terminal each have at least 2 open walkable neighbors (never wedged!)
    const hazardOrObs = new Set<string>([
      ...obstacles.map(o => `${o.x},${o.y}`),
      ...acids.map(([ax, ay]) => `${ax},${ay}`),
    ]);
    const countOpenAround = (x: number, y: number) =>
      orthoNeighbors(x, y).filter(([nx, ny]) => !hazardOrObs.has(`${nx},${ny}`)).length;

    if (countOpenAround(startX, startY) < 2) continue;
    if (countOpenAround(termX, termY) < 1) continue;
    if (deskCoord && countOpenAround(deskCoord[0], deskCoord[1]) < 2) continue;

    const titleMap =
      archetype === 0
        ? { UZ: `Dron Parvozi: fly_over() #${safeId} 🚁`, RU: `Полёт Дрона: fly_over() #${safeId} 🚁` }
        : archetype === 1
          ? { UZ: `Robot Kuchuk & Mushukcha #${safeId} 🐕`, RU: `Робот-Пёс и Котик #${safeId} 🐕` }
          : archetype === 2
            ? { UZ: `Sapyor: Minalar va Batareya #${safeId} 🚜`, RU: `Сапёр: Мины и Батарея #${safeId} 🚜` }
            : archetype === 3
              ? { UZ: `ESP32 IoT Plata + Rele #${safeId} 🔌`, RU: `ESP32 IoT Плата + Реле #${safeId} 🔌` }
              : archetype === 4
                ? { UZ: `Server Kabeli va RAID #${safeId} 💾`, RU: `Кабель и Сервер RAID #${safeId} 💾` }
                : { UZ: `Urganch Davlat Universiteti 3.0 Yadro + Bazaga qaytish #${safeId} 🌌`, RU: `Ядро УрГУ 3.0 + Возврат #${safeId} 🌌` };

    const objectiveMap =
      archetype === 0
        ? {
            UZ: 'Dron bilan fly_over() buyrug‘idan foydalanib kislotalar ustidan uchib o‘ting va qo‘nish maydoniga yeting!',
            RU: 'Используйте команду дрона fly_over(), чтобы перелететь кислоту и сесть на цель!',
          }
        : archetype === 1
          ? {
              UZ: '1) Robot Kuchuk bilan scan() berib lazerlarni o‘chiring va Mushukchani uyasiga olib boring. 2) Zaryad dokiga qayting!',
              RU: '1) Отключите лазер через scan() Робота-Пса и отнесите Котика в домик. 2) Вернитесь на базу!',
            }
          : archetype === 2
            ? {
                UZ: 'Sapyor robot bilan yo‘ldagi xavfli minalarni defuse() qiling, batareyani olib reaktorga insert() qiling!',
                RU: 'Обезвредьте мины командой defuse(), подберите батарею и вставьте в реактор!',
              }
            : archetype === 3
              ? {
                  UZ: '1) ESP32 platani pick_up() bilan olib, relay_on() bilan tizimni yoqing va stendga insert() qiling. 2) Bazaga qayting!',
                  RU: '1) Подберите ESP32, включите реле relay_on() и вставьте в стенд. 2) Вернитесь на базу!',
                }
              : archetype === 4
                ? {
                    UZ: 'Server Kabelini pick_up() bilan olib, relay_on() orqali lazerdan o‘ting va serverga insert() qiling!',
                    RU: 'Подберите кабель, отключите лазер через relay_on() и подключите к серверу!',
                  }
                : {
                    UZ: '1) Yadro kartridjini olib (mina bo‘lsa defuse()/scan()) terminalga joylang. 2) Boshlang‘ich dokka qayting!',
                    RU: '1) Доставьте картридж Ядра (обезвредьте мины/лазеры). 2) Вернитесь на стартовую базу!',
                  };

    const allowed: FeatureName[] = [
      'move_forward',
      'turn_left',
      'turn_right',
      'pick_up',
      'insert',
      'repeat',
      'if_cond',
      'fly_over',
      'defuse',
      'scan',
      'relay_on',
    ];

    const candidate: Level = {
      id: safeId,
      roomCode,
      biome,
      recommendedRobot,
      emergencySec: isEmergency ? 75 : undefined,
      title: titleMap,
      subtitle: {
        UZ: `${biomeMeta.icon} ${biomeMeta.name.UZ}${isEmergency ? ' • 🚨 FAVQULODDA' : ''}`,
        RU: `${biomeMeta.icon} ${biomeMeta.name.RU}${isEmergency ? ' • 🚨 ТРЕВОГА' : ''}`,
      },
      difficulty: { UZ: isEmergency ? '🚨 Favqulodda' : 'Cheksiz ∞', RU: isEmergency ? '🚨 Срочно' : 'Бесконечно ∞' },
      objective: objectiveMap,
      hint: {
        UZ:
          archetype === 0
            ? '🚁 Dron buyrug‘i: fly_over(); — kislota yoki quti ustidan 2 katak oldinga uchib o‘tadi!'
            : archetype === 2
              ? '🚜 Sapyor buyrug‘i: mina oldida turib defuse(); bering — mina yashil bo‘lib zararsizlanadi!'
              : archetype === 1
                ? '🐕 Robot Kuchuk buyrug‘i: scan(); — xonadagi barcha lazerlarni bir zumda o‘chiradi!'
                : archetype === 3
                  ? '🔌 IoT buyrug‘i: relay_on(); — releni yoqib lazer eshikni ochadi, so‘ng ESP32 ni stendga joylang!'
                  : returnHome
                    ? 'Buyumni insert() qilgach, boshlang‘ich katak yashil yonadi — robotni o‘sha joyga qaytarib olib keling!'
                    : 'repeat(N), relay_on(), fly_over() yoki defuse() bilan eng qisqa muhandislik kodini yozing!',
        RU:
          archetype === 0
            ? '🚁 Команда дрона: fly_over(); перелетает кислоту или ящик на 2 клетки вперёд!'
            : archetype === 2
              ? '🚜 Команда сапёра: встаньте перед миной и вызовите defuse();!'
              : archetype === 1
                ? '🐕 Команда Робота-Пса: scan(); мгновенно отключает лазеры и соседние мины!'
                : archetype === 3
                  ? '🔌 Команда IoT: relay_on(); открывает шлюз, затем вставьте плату ESP32!'
                  : 'Используйте repeat(N) и спецкоманды робота для идеального 10XP решения!',
      },
      width,
      height,
      robot: { x: startX, y: startY, direction: startDir },
      obstacles,
      acids,
      mines,
      switches,
      lasers,
      items,
      returnHome,
      terminal:
        archetype === 1
          ? { x: termX, y: termY, type: 'cat_bed', accepts: 'cat' }
          : archetype === 0
            ? { x: termX, y: termY, type: 'pad' }
            : {
                x: termX,
                y: termY,
                type: 'kiosk',
                accepts:
                  archetype === 2
                    ? 'battery'
                    : archetype === 3
                      ? 'esp32'
                      : archetype === 4
                        ? 'cable'
                        : 'cartridge',
              },
      allowed,
      baseXp: 7,
      par3: returnHome ? 16 : 12,
      par2: returnHome ? 22 : 16,
      par1: returnHome ? 28 : 22,
      maxAttempts: 20,
      bitReward: returnHome ? 4 : 3,
      messages: [
        {
          id: `inf-${safeId}-k`,
          sender: 'Kurator',
          text: isEmergency
            ? {
                UZ: `🚨 FAVQULODDA SIGNAL! ${biomeMeta.icon} ${biomeMeta.name.UZ} (${roomCode}) — 75 soniya ichida vazifani bajaring!`,
                RU: `🚨 ТРЕВОГА! ${biomeMeta.icon} ${biomeMeta.name.RU} (${roomCode}) — выполните задачу за 75 секунд!`,
              }
            : {
                UZ: `${biomeMeta.icon} ${biomeMeta.name.UZ} (${roomCode}) tayyor! Tavsiya etilgan qurilma: ${ROBOT_MODELS.find(r => r.id === recommendedRobot)?.name.UZ}.`,
                RU: `${biomeMeta.icon} ${biomeMeta.name.RU} (${roomCode}) готов! Рекомендуемый робот: ${ROBOT_MODELS.find(r => r.id === recommendedRobot)?.name.RU}.`,
              },
        },
        {
          id: `inf-${safeId}-c`,
          sender: 'Mushukcha',
          text:
            archetype === 0
              ? {
                  UZ: '🚁 Kvadrokopter parraklari tayyor! Kislota oldida fly_over(); deb yoz va ustidan uchib o‘t!',
                  RU: '🚁 Винты дрона готовы! Пиши fly_over(); перед кислотой, чтобы перелететь её!',
                }
              : archetype === 2
                ? {
                    UZ: '🚜 Diqqat! Poligonda qizil miltillovchi mina bor — Sapyor bilan oldiga borib defuse(); ber!',
                    RU: '🚜 Внимание! На полигоне мина — подойди Сапёром и вызови defuse();!',
                  }
                : archetype === 3
                  ? {
                      UZ: '🔌 ESP32 mikrokontrollerini stoldan ol va relay_on(); bilan tizimni ishga tushir!',
                      RU: '🔌 Возьми плату ESP32 со стола и включи стенд командой relay_on();!',
                    }
                  : {
                      UZ: 'Miyov! 🐕 Tepada 4 ta robotdan (Rover / Dron / Sapyor / Kuchuk) xohlaganingni tanlab sinab ko‘r!',
                      RU: 'Мяу! 🐕 Переключай роботов (Ровер / Дрон / Сапёр / Пёс) прямо в лаборатории!',
                    },
        },
      ],
    };

    // Strict verification: ground-solvable without flying for non-drone halls (and even drone halls have clean walkable takeoff!)
    const groundSteps = quickBfsSteps(candidate, archetype === 0);
    if (groundSteps !== null) {
      candidate.par1 = Math.max(groundSteps, returnHome ? 15 : 11);
      candidate.par2 = Math.max(9, Math.round(groundSteps * 0.85));
      candidate.par3 = Math.max(6, Math.round(groundSteps * 0.72));
      infiniteLevelCache.set(safeId, candidate);
      return candidate;
    }
  }

  // Ultra-safe deterministic fallback
  const fb = { ...levels[5], id: safeId, roomCode, biome, recommendedRobot };
  infiniteLevelCache.set(safeId, fb);
  return fb;
}
