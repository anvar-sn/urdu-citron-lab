import type { Language } from '../game.js';

export type CodeLang = 'python' | 'javascript' | 'cpp' | 'java' | 'sql' | 'mixed';
export type ConcreteCodeLang = Exclude<CodeLang, 'mixed'>;

export type GeneratedQuestion = {
  id: string;
  signature: string;
  lang: ConcreteCodeLang;
  tier: 1 | 2 | 3 | 4 | 5;
  topic: string;
  prompt: { UZ: string; RU: string };
  code: string;
  options: string[];
  answerIndex: number;
  explain: { UZ: string; RU: string };
};

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function makeShuffledOptions(correct: string, distractors: string[]): { options: string[]; answerIndex: number } {
  const uniq: string[] = [correct];
  for (const d of distractors) {
    if (d !== correct && !uniq.includes(d)) uniq.push(d);
    if (uniq.length === 4) break;
  }
  let bump = 1;
  while (uniq.length < 4) {
    const num = Number(correct);
    const candidate = Number.isFinite(num) ? String(num + bump * 2 + 1) : `${correct}_${bump}`;
    if (!uniq.includes(candidate)) uniq.push(candidate);
    bump++;
  }
  // Fisher-Yates shuffle
  for (let i = uniq.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [uniq[i], uniq[j]] = [uniq[j], uniq[i]];
  }
  return { options: uniq, answerIndex: uniq.indexOf(correct) };
}

type TemplateFn = () => Omit<GeneratedQuestion, 'id' | 'lang' | 'tier'> & { tier: 1 | 2 | 3 | 4 | 5 };

// ============================================================================
// PYTHON PROCEDURAL GENERATORS (10,000+ UNIQUE VERIFIED CODE PUZZLES)
// ============================================================================

const PYTHON_TEMPLATES: TemplateFn[] = [
  // T1: Negative & positive indexing
  () => {
    const a = randInt(2, 9);
    const b = randInt(3, 12);
    const c = randInt(4, 15);
    const d = randInt(1, 10);
    const ans = a + d;
    const { options, answerIndex } = makeShuffledOptions(String(ans), [
      String(a + c),
      String(b + d),
      'IndexError',
      String(a + b),
    ]);
    return {
      tier: 1,
      topic: 'List Indexing',
      signature: `py-idx-${a}-${b}-${c}-${d}`,
      prompt: { UZ: 'Bu Python kodi ekranga nima chiqaradi?', RU: 'Что выведет этот код на Python?' },
      code: `nums = [${a}, ${b}, ${c}, ${d}]\nprint(nums[0] + nums[-1])`,
      options,
      answerIndex,
      explain: {
        UZ: `nums[0] = ${a}, nums[-1] oxirgi element = ${d}. Yig‘indi: ${a} + ${d} = ${ans}.`,
        RU: `nums[0] = ${a}, nums[-1] = ${d}. Сумма: ${a} + ${d} = ${ans}.`,
      },
    };
  },

  // T1: Floor division & modulo
  () => {
    const a = randInt(13, 39);
    const b = randInt(3, 7);
    const q = Math.floor(a / b);
    const r = a % b;
    const ans = `${q} ${r}`;
    const { options, answerIndex } = makeShuffledOptions(ans, [
      `${(a / b).toFixed(1)} ${r}`,
      `${q + 1} ${r}`,
      `${r} ${q}`,
      `${q} ${b - r}`,
    ]);
    return {
      tier: 1,
      topic: 'Operators // and %',
      signature: `py-divmod-${a}-${b}`,
      prompt: { UZ: 'Butun bo‘lish (//) va qoldiq (%) natijasi nima?', RU: 'Что выведут // и %?' },
      code: `a, b = ${a}, ${b}\nprint(a // b, a % b)`,
      options,
      answerIndex,
      explain: {
        UZ: `${a} // ${b} = ${q} (butun qism), ${a} % ${b} = ${r} (qoldiq).`,
        RU: `${a} // ${b} = ${q} (целая часть), ${a} % ${b} = ${r} (остаток).`,
      },
    };
  },

  // T2: Conditional loop sum
  () => {
    const n = randInt(5, 9);
    const wantEven = Math.random() < 0.5;
    let sum = 0;
    for (let i = 1; i <= n; i++) {
      if ((i % 2 === 0) === wantEven) sum += i;
    }
    const total = (n * (n + 1)) / 2;
    const { options, answerIndex } = makeShuffledOptions(String(sum), [
      String(total - sum),
      String(total),
      String(sum + n),
      String(Math.max(1, sum - 2)),
    ]);
    return {
      tier: 2,
      topic: 'For Loop & If',
      signature: `py-loop-${n}-${wantEven ? 'e' : 'o'}`,
      prompt: { UZ: 'Sikl tugagach s nechaga teng bo‘ladi?', RU: 'Чему равно s после цикла?' },
      code: `s = 0\nfor i in range(1, ${n + 1}):\n    if i % 2 == ${wantEven ? 0 : 1}:\n        s += i\nprint(s)`,
      options,
      answerIndex,
      explain: {
        UZ: `1..${n} oralig‘idagi ${wantEven ? 'juft' : 'toq'} sonlar yig‘indisi = ${sum}.`,
        RU: `Сумма ${wantEven ? 'чётных' : 'нечётных'} чисел от 1 до ${n} равна ${sum}.`,
      },
    };
  },

  // T2: String slicing & reverse
  () => {
    const words = ['citronlab', 'urganch', 'algorithm', 'developer', 'pythondev', 'computer'];
    const word = pick(words);
    const k = randInt(2, 4);
    const rev = word.split('').reverse().join('');
    const ans = rev.slice(0, k);
    const { options, answerIndex } = makeShuffledOptions(ans, [
      word.slice(0, k),
      word.slice(-k),
      rev.slice(-k),
      rev.slice(1, k + 1),
    ]);
    return {
      tier: 2,
      topic: 'String Slicing',
      signature: `py-slice-${word}-${k}`,
      prompt: { UZ: 'String kesish (slicing) qanday matn chiqaradi?', RU: 'Что выведет срез строки?' },
      code: `s = "${word}"\nprint(s[::-1][:${k}])`,
      options,
      answerIndex,
      explain: {
        UZ: `s[::-1] teskari qiladi ("${rev}"), [:${k}] esa boshidan ${k} ta harfni oladi: "${ans}".`,
        RU: `s[::-1] разворачивает строку ("${rev}"), [:${k}] берёт первые ${k} символа: "${ans}".`,
      },
    };
  },

  // T2: Set deduplication
  () => {
    const base = [randInt(1, 3), randInt(4, 6), randInt(7, 9)];
    const extra = Math.random() < 0.5 ? [randInt(10, 12)] : [];
    const unique = [...base, ...extra];
    const arr = [...unique, base[0], base[1], base[0]];
    const ans = unique.length;
    const { options, answerIndex } = makeShuffledOptions(String(ans), [
      String(arr.length),
      String(ans + 1),
      String(Math.max(1, ans - 1)),
    ]);
    return {
      tier: 2,
      topic: 'Set Uniqueness',
      signature: `py-set-${arr.join('_')}`,
      prompt: { UZ: 'Ekranga qaysi son chiqadi?', RU: 'Какое число будет выведено?' },
      code: `items = [${arr.join(', ')}]\nprint(len(set(items)))`,
      options,
      answerIndex,
      explain: {
        UZ: `set() faqat noyob elementlarni qoldiradi ({${unique.join(', ')}}), soni = ${ans}.`,
        RU: `set() оставляет только уникальные значения: их ровно ${ans}.`,
      },
    };
  },

  // T3: List comprehension + sum
  () => {
    const mul = randInt(2, 4);
    const n = randInt(3, 5);
    const vals = Array.from({ length: n }, (_, i) => (i + 1) * mul);
    const ans = vals.reduce((a, b) => a + b, 0);
    const { options, answerIndex } = makeShuffledOptions(String(ans), [
      String(ans + mul),
      String(ans - mul),
      String(n * mul),
    ]);
    return {
      tier: 3,
      topic: 'List Comprehension',
      signature: `py-comp-${mul}-${n}`,
      prompt: { UZ: 'List comprehension natijasi nechaga teng?', RU: 'Чему равен результат?' },
      code: `arr = [x * ${mul} for x in range(1, ${n + 1})]\nprint(sum(arr))`,
      options,
      answerIndex,
      explain: {
        UZ: `arr = [${vals.join(', ')}], ularning yig‘indisi = ${ans}.`,
        RU: `arr = [${vals.join(', ')}], сумма элементов = ${ans}.`,
      },
    };
  },

  // T3: Default argument function
  () => {
    const defY = randInt(2, 5);
    const a = randInt(2, 6);
    const b = randInt(2, 5);
    const c = randInt(3, 6);
    const ans = a * defY + b * c;
    const { options, answerIndex } = makeShuffledOptions(String(ans), [
      String(a * c + b * defY),
      String(a + defY + b + c),
      String(ans + defY),
      'TypeError',
    ]);
    return {
      tier: 3,
      topic: 'Functions & Defaults',
      signature: `py-fn-${defY}-${a}-${b}-${c}`,
      prompt: { UZ: 'Funksiya chaqiruvlari yig‘indisi nima chiqaradi?', RU: 'Что выведет программа?' },
      code: `def calc(x, y=${defY}):\n    return x * y\n\nprint(calc(${a}) + calc(${b}, ${c}))`,
      options,
      answerIndex,
      explain: {
        UZ: `calc(${a}) = ${a}×${defY} = ${a * defY}, calc(${b}, ${c}) = ${b * c}. Jami: ${ans}.`,
        RU: `calc(${a}) = ${a * defY}, calc(${b}, ${c}) = ${b * c}. Итого: ${ans}.`,
      },
    };
  },

  // T4: Dict .get() fallback
  () => {
    const a = randInt(4, 15);
    const b = randInt(5, 20);
    const def = randInt(3, 9);
    const ans = a + def;
    const { options, answerIndex } = makeShuffledOptions(String(ans), [
      String(a + b),
      'KeyError',
      String(a),
      'None',
    ]);
    return {
      tier: 4,
      topic: 'Dictionary .get()',
      signature: `py-dict-${a}-${b}-${def}`,
      prompt: { UZ: 'Lug‘atdan .get() bilan qiymat olish nimani chiqaradi?', RU: 'Что выведет работа со словарём?' },
      code: `d = {"py": ${a}, "js": ${b}}\nprint(d.get("py", 0) + d.get("cpp", ${def}))`,
      options,
      answerIndex,
      explain: {
        UZ: `"py" bor (${a}), "cpp" yo‘q shuning uchun standart qiymat ${def} olinadi: ${a} + ${def} = ${ans}.`,
        RU: `"py" найден (${a}), а для "cpp" возвращается значение по умолчанию ${def}: итого ${ans}.`,
      },
    };
  },

  // T4: Recursion trace
  () => {
    const n = randInt(3, 5);
    const step = randInt(2, 3);
    // f(n) = n<=1 ? 1 : f(n-1) + step
    const ans = 1 + (n - 1) * step;
    const { options, answerIndex } = makeShuffledOptions(String(ans), [
      String(ans + step),
      String(n * step),
      String(Math.pow(step, n - 1)),
    ]);
    return {
      tier: 4,
      topic: 'Recursion',
      signature: `py-rec-${n}-${step}`,
      prompt: { UZ: 'Rekursiv funksiya qanday qiymat qaytaradi?', RU: 'Что вернёт рекурсивная функция?' },
      code: `def f(n):\n    if n <= 1:\n        return 1\n    return f(n - 1) + ${step}\n\nprint(f(${n}))`,
      options,
      answerIndex,
      explain: {
        UZ: `f(1)=1, har qadamda +${step} qo‘shiladi (${n - 1} marta): 1 + ${n - 1}×${step} = ${ans}.`,
        RU: `База f(1)=1, плюс ${n - 1} раз по ${step} = ${ans}.`,
      },
    };
  },

  // T5: Nested loop complexity / counter
  () => {
    const n = randInt(3, 5);
    const m = randInt(3, 5);
    let cnt = 0;
    for (let i = 0; i < n; i++) {
      for (let j = i; j < m; j++) cnt++;
    }
    const { options, answerIndex } = makeShuffledOptions(String(cnt), [
      String(n * m),
      String(cnt + n),
      String(Math.max(1, cnt - m)),
    ]);
    return {
      tier: 5,
      topic: 'Nested Loops',
      signature: `py-nest-${n}-${m}`,
      prompt: { UZ: 'Ichma-ich sikl tugagach cnt nechaga teng bo‘ladi?', RU: 'Чему равно cnt после вложенных циклов?' },
      code: `cnt = 0\nfor i in range(${n}):\n    for j in range(i, ${m}):\n        cnt += 1\nprint(cnt)`,
      options,
      answerIndex,
      explain: {
        UZ: `Har bir i (0..${n - 1}) uchun j i dan ${m - 1} gacha yuradi -> jami ${cnt} marta.`,
        RU: `Внутренний цикл выполняется от i до ${m - 1} для каждого i -> итого ${cnt}.`,
      },
    };
  },
];

// ============================================================================
// JAVASCRIPT PROCEDURAL GENERATORS
// ============================================================================

const JS_TEMPLATES: TemplateFn[] = [
  // T1: Array filter length
  () => {
    const thresh = randInt(10, 20);
    const arr = [thresh - 5, thresh + 2, thresh - 1, thresh + 9, thresh + 4];
    const ans = arr.filter(x => x > thresh).length;
    const { options, answerIndex } = makeShuffledOptions(String(ans), [
      String(arr.length),
      String(ans + 1),
      String(Math.max(0, ans - 1)),
    ]);
    return {
      tier: 1,
      topic: 'Array.filter()',
      signature: `js-flt-${thresh}`,
      prompt: { UZ: 'Bu JavaScript kodi qanday son chiqaradi?', RU: 'Какое число выведет JavaScript?' },
      code: `const a = [${arr.join(', ')}];\nconsole.log(a.filter(x => x > ${thresh}).length);`,
      options,
      answerIndex,
      explain: {
        UZ: `${thresh} dan katta elementlar soni = ${ans}.`,
        RU: `Элементов строго больше ${thresh} ровно ${ans}.`,
      },
    };
  },

  // T1: == vs ===
  () => {
    const n = randInt(3, 19);
    const { options, answerIndex } = makeShuffledOptions('true false', [
      'true true',
      'false false',
      'false true',
    ]);
    return {
      tier: 1,
      topic: 'Equality == vs ===',
      signature: `js-eq-${n}`,
      prompt: { UZ: 'Taqqoslash operatorlari nimani chop etadi?', RU: 'Что выведет сравнение?' },
      code: `const a = ${n};\nconst b = "${n}";\nconsole.log(a == b, a === b);`,
      options,
      answerIndex,
      explain: {
        UZ: '== tipni moslab tekshiradi (true), === esa tip ham bir xil bo‘lishini talab qiladi (false).',
        RU: '== сравнивает с приведением типов (true), === проверяет и тип (false).',
      },
    };
  },

  // T2: Array.reduce
  () => {
    const init = randInt(5, 15);
    const nums = [randInt(1, 4), randInt(2, 5), randInt(3, 6)];
    const ans = nums.reduce((acc, x) => acc + x, init);
    const { options, answerIndex } = makeShuffledOptions(String(ans), [
      String(ans - init),
      String(ans + init),
      String(nums.reduce((a, b) => a * b, 1)),
    ]);
    return {
      tier: 2,
      topic: 'Array.reduce()',
      signature: `js-red-${init}-${nums.join('_')}`,
      prompt: { UZ: 'reduce() qanday natija qaytaradi?', RU: 'Что вернёт reduce()?' },
      code: `const r = [${nums.join(', ')}].reduce((s, n) => s + n, ${init});\nconsole.log(r);`,
      options,
      answerIndex,
      explain: {
        UZ: `Boshlang‘ich s = ${init}, unga ${nums.join(' + ')} qo‘shiladi -> ${ans}.`,
        RU: `Начальное значение ${init} + ${nums.join(' + ')} = ${ans}.`,
      },
    };
  },

  // T2: Destructuring with skip
  () => {
    const pool = ['U', 'R', 'D', 'U', 'C', 'I', 'T', 'L'];
    const a = pick(pool);
    const b = pick(pool);
    const c = pick(pool.filter(x => x !== b));
    const ans = `${a}${c}`;
    const { options, answerIndex } = makeShuffledOptions(ans, [`${a}${b}`, `${b}${c}`, 'undefined']);
    return {
      tier: 2,
      topic: 'Destructuring',
      signature: `js-dest-${a}-${b}-${c}`,
      prompt: { UZ: 'Destructuring qanday matn chiqaradi?', RU: 'Что выведет деструктуризация?' },
      code: `const [x, , y] = ["${a}", "${b}", "${c}", "Z"];\nconsole.log(x + y);`,
      options,
      answerIndex,
      explain: {
        UZ: `2-element ("${b}") o‘tkazib yuborildi: x="${a}", y="${c}" -> "${ans}".`,
        RU: `Второй элемент пропущен: x="${a}", y="${c}" -> "${ans}".`,
      },
    };
  },

  // T3: Nullish ?? vs ||
  () => {
    const fallback = randInt(20, 90);
    const ans = `0 ${fallback}`;
    const { options, answerIndex } = makeShuffledOptions(ans, [
      `0 0`,
      `${fallback} ${fallback}`,
      `${fallback} 0`,
    ]);
    return {
      tier: 3,
      topic: 'Nullish Coalescing ??',
      signature: `js-nullish-${fallback}`,
      prompt: { UZ: '?? va || operatorlari farqi: konsolga nima chiqadi?', RU: 'Разница ?? и ||: что будет в консоли?' },
      code: `const bits = 0;\nconsole.log(bits ?? ${fallback}, bits || ${fallback});`,
      options,
      answerIndex,
      explain: {
        UZ: `?? faqat null/undefined ni almashtiradi (0 qoladi), || esa 0 ni yolg‘on deb ${fallback} qaytaradi.`,
        RU: `?? игнорирует 0 (остаётся 0), а || воспринимает 0 как falsy и возвращает ${fallback}.`,
      },
    };
  },

  // T4: Spread object override
  () => {
    const x = randInt(2, 9);
    const y = randInt(10, 20);
    const z = randInt(21, 35);
    const ans = x + z;
    const { options, answerIndex } = makeShuffledOptions(String(ans), [
      String(x + y),
      String(y + z),
      String(z),
    ]);
    return {
      tier: 4,
      topic: 'Spread Operator',
      signature: `js-spread-${x}-${y}-${z}`,
      prompt: { UZ: 'Spread operatoridan keyin res nechaga teng?', RU: 'Чему равно res после spread?' },
      code: `const a = { atk: ${x}, hp: ${y} };\nconst b = { ...a, hp: ${z} };\nconsole.log(b.atk + b.hp);`,
      options,
      answerIndex,
      explain: {
        UZ: `hp: ${z} eski hp: ${y} ni ustidan yozadi. b.atk + b.hp = ${x} + ${z} = ${ans}.`,
        RU: `hp: ${z} перезаписывает hp: ${y}. Итого ${x} + ${z} = ${ans}.`,
      },
    };
  },

  // T5: Map + Slice chain
  () => {
    const k = randInt(2, 4);
    const arr = [1, 2, 3, 4, 5];
    const sliced = arr.slice(1, 4).map(v => v * k);
    const ans = sliced.reduce((a, b) => a + b, 0);
    const { options, answerIndex } = makeShuffledOptions(String(ans), [
      String(ans + 5 * k),
      String(ans - 2 * k),
      String(15 * k),
    ]);
    return {
      tier: 5,
      topic: 'Slice & Map Chain',
      signature: `js-chain-${k}`,
      prompt: { UZ: 'slice(1, 4) va map() zanjiri nima qaytaradi?', RU: 'Что вернёт цепочка slice + map?' },
      code: `const a = [1, 2, 3, 4, 5];\nconst s = a.slice(1, 4).map(x => x * ${k});\nconsole.log(s[0] + s[1] + s[2]);`,
      options,
      answerIndex,
      explain: {
        UZ: `slice(1, 4) -> [2, 3, 4]. Har biri ${k} ga ko‘paytiriladi -> [${sliced.join(', ')}], yig‘indi = ${ans}.`,
        RU: `slice(1, 4) даёт [2, 3, 4], умножаем на ${k} -> сумма ${ans}.`,
      },
    };
  },
];

// ============================================================================
// C++ PROCEDURAL GENERATORS
// ============================================================================

const CPP_TEMPLATES: TemplateFn[] = [
  // T1: Integer division & mod
  () => {
    const a = randInt(11, 29);
    const b = randInt(3, 6);
    const ans = `${Math.floor(a / b)} ${a % b}`;
    const { options, answerIndex } = makeShuffledOptions(ans, [
      `${(a / b).toFixed(1)} ${a % b}`,
      `${a % b} ${Math.floor(a / b)}`,
      `${Math.floor(a / b) + 1} ${a % b}`,
    ]);
    return {
      tier: 1,
      topic: 'Integer Math',
      signature: `cpp-div-${a}-${b}`,
      prompt: { UZ: 'Bu C++ kodi ekranga nima chiqaradi?', RU: 'Что выведет этот код на C++?' },
      code: `int a = ${a}, b = ${b};\ncout << a / b << " " << a % b;`,
      options,
      answerIndex,
      explain: {
        UZ: `int / int butun son qaytaradi: ${a} / ${b} = ${Math.floor(a / b)}, qoldiq = ${a % b}.`,
        RU: `Целочисленное деление: ${a} / ${b} = ${Math.floor(a / b)}, остаток = ${a % b}.`,
      },
    };
  },

  // T2: Pre-increment ++i
  () => {
    const i = randInt(3, 9);
    const k = randInt(2, 6);
    const ans = i + 1 + k;
    const { options, answerIndex } = makeShuffledOptions(String(ans), [
      String(i + k),
      String(i + 2 + k),
      String(i * k),
    ]);
    return {
      tier: 2,
      topic: 'Prefix ++i',
      signature: `cpp-inc-${i}-${k}`,
      prompt: { UZ: '++i prefiks inkrementidan keyin y nechaga teng?', RU: 'Чему равно y после ++i?' },
      code: `int i = ${i};\nint y = ++i + ${k};\ncout << y;`,
      options,
      answerIndex,
      explain: {
        UZ: `++i avval i ni ${i + 1} ga oshiradi, keyin ${k} qo‘shiladi: ${ans}.`,
        RU: `++i сначала увеличивает i до ${i + 1}, затем + ${k} = ${ans}.`,
      },
    };
  },

  // T3: Pointers
  () => {
    const x = randInt(5, 20);
    const add = randInt(3, 12);
    const ans = x + add;
    const { options, answerIndex } = makeShuffledOptions(String(ans), [
      String(x),
      String(add),
      'Compile Error',
    ]);
    return {
      tier: 3,
      topic: 'Pointers (*p)',
      signature: `cpp-ptr-${x}-${add}`,
      prompt: { UZ: 'Ko‘rsatkich (*p) orqali o‘zgartirilgach x nechaga teng?', RU: 'Чему равно x после изменения через *p?' },
      code: `int x = ${x};\nint* p = &x;\n*p += ${add};\ncout << x;`,
      options,
      answerIndex,
      explain: {
        UZ: `p x ning xotira manziliga ishora qiladi, *p += ${add} x ni ${ans} qiladi.`,
        RU: `*p меняет значение по адресу x напрямую: ${x} + ${add} = ${ans}.`,
      },
    };
  },

  // T3: Multiplicative for loop
  () => {
    const limit = pick([8, 16, 32]);
    let cnt = 0;
    for (let i = 1; i <= limit; i *= 2) cnt++;
    const { options, answerIndex } = makeShuffledOptions(String(cnt), [
      String(cnt - 1),
      String(cnt + 1),
      String(limit / 2),
    ]);
    return {
      tier: 3,
      topic: 'Logarithmic Loop',
      signature: `cpp-log-${limit}`,
      prompt: { UZ: 'Sikl necha marta aylanadi (cnt)?', RU: 'Сколько итераций выполнит цикл?' },
      code: `int cnt = 0;\nfor (int i = 1; i <= ${limit}; i *= 2) {\n    cnt++;\n}\ncout << cnt;`,
      options,
      answerIndex,
      explain: {
        UZ: `i = 1, 2, 4... <= ${limit} (2 ning darajalari) -> jami ${cnt} marta.`,
        RU: `i удваивается от 1 до ${limit} -> ровно ${cnt} раз.`,
      },
    };
  },

  // T4: Bitwise shift <<
  () => {
    const a = randInt(2, 6);
    const sh = randInt(1, 3);
    const ans = a << sh;
    const { options, answerIndex } = makeShuffledOptions(String(ans), [
      String(a * sh),
      String(a + sh),
      String(a << (sh + 1)),
    ]);
    return {
      tier: 4,
      topic: 'Bitwise Shift <<',
      signature: `cpp-bit-${a}-${sh}`,
      prompt: { UZ: 'Bitli chapga surish (<<) nimani chiqaradi?', RU: 'Что выведет побитовый сдвиг <<?' },
      code: `int n = ${a};\ncout << (n << ${sh});`,
      options,
      answerIndex,
      explain: {
        UZ: `<< ${sh} sonni 2^${sh} = ${1 << sh} ga ko‘paytiradi: ${a} × ${1 << sh} = ${ans}.`,
        RU: `Сдвиг << ${sh} умножает на 2^${sh}: ${a} × ${1 << sh} = ${ans}.`,
      },
    };
  },

  // T5: Reference & vector
  () => {
    const a = randInt(3, 8);
    const b = randInt(2, 7);
    const ans = a * 2 + b;
    const { options, answerIndex } = makeShuffledOptions(String(ans), [
      String(a + b),
      String(a * b),
      String(ans + 2),
    ]);
    return {
      tier: 5,
      topic: 'References (&)',
      signature: `cpp-ref-${a}-${b}`,
      prompt: { UZ: 'Havola (int& r) orqali funksiya nima chiqaradi?', RU: 'Что выведет передача по ссылке?' },
      code: `void dbl(int& r) { r *= 2; }\nint main() {\n    int x = ${a};\n    dbl(x);\n    cout << x + ${b};\n}`,
      options,
      answerIndex,
      explain: {
        UZ: `r havola bo‘lgani uchun x ikki barobar oshadi (${a * 2}), + ${b} = ${ans}.`,
        RU: `Так как r — ссылка, x удваивается (${a * 2}), плюс ${b} = ${ans}.`,
      },
    };
  },
  () => {
    const a = randInt(3, 8);
    const b = randInt(2, 6);
    const ans = a > b ? a * 2 : b * 2;
    const { options, answerIndex } = makeShuffledOptions(String(ans), [
      String(a + b),
      String(Math.min(a, b) * 2),
      String(ans + 2),
    ]);
    return {
      tier: 1,
      topic: 'C++ Ternary (?:)',
      signature: `cpp-tern-${a}-${b}`,
      prompt: { UZ: 'Ushbu C++ uchlik operatori nima chiqaradi?', RU: 'Что выведет тернарный оператор в C++?' },
      code: `int a = ${a}, b = ${b};\nint res = (a > b) ? a * 2 : b * 2;\ncout << res;`,
      options,
      answerIndex,
      explain: {
        UZ: `${a} > ${b} ${a > b ? 'rost' : 'yolg‘on'}, shuning uchun natija = ${ans}.`,
        RU: `Условие ${a} > ${b} ${a > b ? 'истинно' : 'ложно'}, поэтому результат = ${ans}.`,
      },
    };
  },
  () => {
    const a = randInt(2, 5);
    const b = randInt(4, 9);
    const c = randInt(1, 4);
    const ans = 4;
    const { options, answerIndex } = makeShuffledOptions(String(ans), ['3', '5', String(a + b + c)]);
    return {
      tier: 2,
      topic: 'std::vector push_back',
      signature: `cpp-vec-${a}-${b}-${c}`,
      prompt: { UZ: 'push_back() dan keyin v.size() nechaga teng?', RU: 'Чему равно v.size() после push_back()?' },
      code: `vector<int> v = {${a}, ${b}, ${c}};\nv.push_back(99);\ncout << v.size();`,
      options,
      answerIndex,
      explain: {
        UZ: `3 ta elementga 1 ta qo‘shildi -> v.size() = ${ans}.`,
        RU: `К 3 элементам добавили 1 -> v.size() = ${ans}.`,
      },
    };
  },
  () => {
    const a = randInt(11, 25);
    const b = randInt(3, 6);
    const ans = Math.floor(a / b) + (a % b);
    const { options, answerIndex } = makeShuffledOptions(String(ans), [
      String(Math.floor(a / b)),
      String(a % b),
      String(ans + 1),
    ]);
    return {
      tier: 2,
      topic: 'Integer Division & Modulo',
      signature: `cpp-divmod-${a}-${b}`,
      prompt: { UZ: 'C++ butun bo‘lish va qoldiq yig‘indisi nima?', RU: 'Чему равна сумма целого деления и остатка?' },
      code: `int a = ${a}, b = ${b};\ncout << (a / b) + (a % b);`,
      options,
      answerIndex,
      explain: {
        UZ: `${a} / ${b} = ${Math.floor(a / b)}, ${a} % ${b} = ${a % b}, yig‘indi = ${ans}.`,
        RU: `${a} / ${b} = ${Math.floor(a / b)}, ${a} % ${b} = ${a % b}, сумма = ${ans}.`,
      },
    };
  },
  () => {
    const words = ['Unitree', 'RobotGo2', 'Citron', 'DroneAI', 'Urganch'];
    const w = pick(words);
    const ans = w.length;
    const { options, answerIndex } = makeShuffledOptions(String(ans), [
      String(ans - 1),
      String(ans + 1),
      String(ans + 2),
    ]);
    return {
      tier: 1,
      topic: 'std::string::length()',
      signature: `cpp-slen-${w}`,
      prompt: { UZ: 's.length() nechaga teng?', RU: 'Чему равно s.length()?' },
      code: `string s = "${w}";\ncout << s.length();`,
      options,
      answerIndex,
      explain: {
        UZ: `"${w}" satrida ${ans} ta belgi bor.`,
        RU: `В строке "${w}" ровно ${ans} символов.`,
      },
    };
  },
];

// ============================================================================
// JAVA PROCEDURAL GENERATORS
// ============================================================================

const JAVA_TEMPLATES: TemplateFn[] = [
  () => {
    const words = ['Urganch', 'CitronLab', 'Algorithm', 'JavaCore', 'Student'];
    const w = pick(words);
    const s = randInt(1, 2);
    const e = randInt(s + 2, Math.min(w.length, s + 4));
    const ans = w.substring(s, e);
    const { options, answerIndex } = makeShuffledOptions(ans, [
      w.substring(s, Math.min(w.length, e + 1)),
      w.substring(0, e),
      w.substring(s - 1, e - 1),
    ]);
    return {
      tier: 1,
      topic: 'String.substring()',
      signature: `java-sub-${w}-${s}-${e}`,
      prompt: { UZ: 'Java substring() qanday natija qaytaradi?', RU: 'Что вернёт substring() в Java?' },
      code: `String s = "${w}";\nSystem.out.println(s.substring(${s}, ${e}));`,
      options,
      answerIndex,
      explain: {
        UZ: `substring(${s}, ${e}) ${s}-indeksdan ${e - 1}-indeksgacha kesib oladi: "${ans}".`,
        RU: `substring(${s}, ${e}) берёт символы с ${s} до ${e - 1}: "${ans}".`,
      },
    };
  },
  () => {
    const a = randInt(2, 6);
    const b = randInt(3, 7);
    const ans = `${a + b}5`;
    const { options, answerIndex } = makeShuffledOptions(ans, [
      String(a + b + 5),
      `${a}${b}5`,
      'Compile Error',
    ]);
    return {
      tier: 3,
      topic: 'String Concatenation',
      signature: `java-cat-${a}-${b}`,
      prompt: { UZ: 'Java’da + operatori chapdan o‘ngga qanday ishlaydi?', RU: 'Как сработает + слева направо в Java?' },
      code: `System.out.println(${a} + ${b} + "5");`,
      options,
      answerIndex,
      explain: {
        UZ: `Avval sonlar qo‘shiladi (${a} + ${b} = ${a + b}), keyin "5" matniga ulanadi -> "${ans}".`,
        RU: `Сначала складываются числа (${a + b}), затем конкатенация с "5" -> "${ans}".`,
      },
    };
  },
  () => {
    const a = randInt(2, 5);
    const b = randInt(6, 10);
    const c = randInt(1, 4);
    const ans = a + c;
    const { options, answerIndex } = makeShuffledOptions(String(ans), [
      String(b + c),
      String(a + b),
      String(b),
    ]);
    return {
      tier: 2,
      topic: 'ArrayList',
      signature: `java-al-${a}-${b}-${c}`,
      prompt: { UZ: 'ArrayList amallaridan keyin natija nima?', RU: 'Что выведет ArrayList?' },
      code: `var list = new ArrayList<>(List.of(${a}, ${b}, ${c}));\nlist.remove(1);\nSystem.out.println(list.get(0) + list.get(1));`,
      options,
      answerIndex,
      explain: {
        UZ: `remove(1) 1-indeksdagi ${b} ni o‘chiradi -> [${a}, ${c}], yig‘indi = ${ans}.`,
        RU: `remove(1) удаляет ${b}, остаётся [${a}, ${c}], сумма = ${ans}.`,
      },
    };
  },
  () => {
    const n = randInt(4, 8);
    let s = 0;
    for (let i = 1; i <= n; i += 2) s += i;
    const { options, answerIndex } = makeShuffledOptions(String(s), [
      String(s + n),
      String((n * (n + 1)) / 2),
      String(s - 1),
    ]);
    return {
      tier: 4,
      topic: 'For Step Loop',
      signature: `java-for-${n}`,
      prompt: { UZ: 'Java sikli tugagach sum nechaga teng?', RU: 'Чему равно sum после цикла?' },
      code: `int sum = 0;\nfor (int i = 1; i <= ${n}; i += 2) {\n    sum += i;\n}\nSystem.out.println(sum);`,
      options,
      answerIndex,
      explain: {
        UZ: `i = 1, 3, 5... <= ${n} bo‘yicha yig‘indi = ${s}.`,
        RU: `Сумма нечётных i от 1 до ${n} равна ${s}.`,
      },
    };
  },
  () => {
    const a = randInt(5, 14);
    const b = randInt(15, 28);
    const c = randInt(2, 9);
    const ans = Math.max(a, b) - c;
    const { options, answerIndex } = makeShuffledOptions(String(ans), [
      String(Math.min(a, b) - c),
      String(Math.max(a, b) + c),
      String(a + b - c),
    ]);
    return {
      tier: 1,
      topic: 'Math.max()',
      signature: `java-max-${a}-${b}-${c}`,
      prompt: { UZ: 'Math.max() ifodasi qaysi sonni chiqaradi?', RU: 'Что выведет выражение с Math.max()?' },
      code: `int res = Math.max(${a}, ${b}) - ${c};\nSystem.out.println(res);`,
      options,
      answerIndex,
      explain: {
        UZ: `Math.max(${a}, ${b}) = ${Math.max(a, b)}, ayirib ${c} = ${ans}.`,
        RU: `Math.max(${a}, ${b}) = ${Math.max(a, b)}, минус ${c} = ${ans}.`,
      },
    };
  },
  () => {
    const a = randInt(4, 12);
    const b = randInt(3, 9);
    const ans = a + b;
    const { options, answerIndex } = makeShuffledOptions(String(ans), [
      String(a),
      String(b),
      String(a * b),
    ]);
    return {
      tier: 2,
      topic: 'HashMap.getOrDefault()',
      signature: `java-map-${a}-${b}`,
      prompt: { UZ: 'HashMap.getOrDefault() qaysi qiymatni qaytaradi?', RU: 'Что вернёт HashMap.getOrDefault()?' },
      code: `var map = new HashMap<String, Integer>();\nmap.put("go2", ${a});\nint v = map.get("go2") + map.getOrDefault("drone", ${b});\nSystem.out.println(v);`,
      options,
      answerIndex,
      explain: {
        UZ: `"go2" = ${a}, "drone" yo‘qligi uchun default ${b} olinadi: ${a} + ${b} = ${ans}.`,
        RU: `"go2" = ${a}, ключа "drone" нет -> берётся ${b}: ${a} + ${b} = ${ans}.`,
      },
    };
  },
  () => {
    const words = ['Urganch', 'Algorithm', 'Robotics', 'NeuralNet'];
    const w = pick(words);
    const idx = randInt(1, 4);
    const ans = w.charAt(idx);
    const { options, answerIndex } = makeShuffledOptions(ans, [
      w.charAt(0),
      w.charAt(idx + 1),
      w.charAt(w.length - 1),
    ]);
    return {
      tier: 1,
      topic: 'String.charAt()',
      signature: `java-char-${w}-${idx}`,
      prompt: { UZ: `s.charAt(${idx}) qaysi harfni qaytaradi?`, RU: `Какой символ вернёт s.charAt(${idx})?` },
      code: `String s = "${w}";\nSystem.out.println(s.charAt(${idx}));`,
      options,
      answerIndex,
      explain: {
        UZ: `0-dan boshlanuvchi indeksda ${idx}-o‘rinda '${ans}' turadi.`,
        RU: `На позиции ${idx} (с нуля) находится символ '${ans}'.`,
      },
    };
  },
  () => {
    const a = randInt(10, 22);
    const b = randInt(3, 5);
    const ans = Math.floor(a / b);
    const { options, answerIndex } = makeShuffledOptions(String(ans), [
      String(a % b),
      String(ans + 1),
      String(a - b),
    ]);
    return {
      tier: 2,
      topic: 'Java Integer Division',
      signature: `java-intdiv-${a}-${b}`,
      prompt: { UZ: 'Java’da ikki int sonni bo‘lish natijasi nima?', RU: 'Что вернёт целочисленное деление int в Java?' },
      code: `int x = ${a} / ${b};\nSystem.out.println(x);`,
      options,
      answerIndex,
      explain: {
        UZ: `int / int kasr qismini tashlab yuboradi: ${a} / ${b} = ${ans}.`,
        RU: `int / int отбрасывает дробную часть: ${a} / ${b} = ${ans}.`,
      },
    };
  },
  () => {
    const arr = [randInt(2, 5), randInt(3, 6), randInt(4, 7)];
    const ans = arr.reduce((x, y) => x + y, 0);
    const { options, answerIndex } = makeShuffledOptions(String(ans), [
      String(arr.length),
      String(ans + arr[0]),
      String(ans - 1),
    ]);
    return {
      tier: 2,
      topic: 'Enhanced For-Each',
      signature: `java-each-${arr.join('_')}`,
      prompt: { UZ: 'For-each sikli natijasi nechaga teng?', RU: 'Чему равна сумма в цикле for-each?' },
      code: `int[] a = {${arr.join(', ')}};\nint s = 0;\nfor (int x : a) s += x;\nSystem.out.println(s);`,
      options,
      answerIndex,
      explain: {
        UZ: `Massiv elementlari yig‘indisi: ${arr.join(' + ')} = ${ans}.`,
        RU: `Сумма всех элементов массива: ${arr.join(' + ')} = ${ans}.`,
      },
    };
  },
  () => {
    const a = randInt(3, 8);
    const b = randInt(2, 5);
    const ans = (a % 2 === 0 ? a : b) * 3;
    const { options, answerIndex } = makeShuffledOptions(String(ans), [
      String((a % 2 === 0 ? b : a) * 3),
      String((a + b) * 3),
      String(ans + 3),
    ]);
    return {
      tier: 3,
      topic: 'Ternary & Modulo',
      signature: `java-tern-${a}-${b}`,
      prompt: { UZ: 'Ushbu Java kodi qaysi sonni chiqaradi?', RU: 'Какое число выведет этот код на Java?' },
      code: `int a = ${a}, b = ${b};\nint r = (a % 2 == 0 ? a : b) * 3;\nSystem.out.println(r);`,
      options,
      answerIndex,
      explain: {
        UZ: `${a} ${a % 2 === 0 ? 'juft -> a' : 'toq -> b'} tanlanadi va 3 ga ko‘paytiriladi = ${ans}.`,
        RU: `${a} ${a % 2 === 0 ? 'чётное -> берём a' : 'нечётное -> берём b'}, умножаем на 3 = ${ans}.`,
      },
    };
  },
];

// ============================================================================
// SQL (DATABASE) PROCEDURAL GENERATORS (University CS Essential!)
// ============================================================================

const SQL_TEMPLATES: TemplateFn[] = [
  () => {
    const scores = [randInt(55, 70), randInt(78, 86), randInt(88, 95), randInt(60, 74), randInt(91, 99)];
    const minScore = 80;
    const ans = scores.filter(s => s >= minScore).length;
    const { options, answerIndex } = makeShuffledOptions(String(ans), [
      String(scores.length),
      String(ans + 1),
      String(Math.max(0, ans - 1)),
    ]);
    return {
      tier: 1,
      topic: 'SQL COUNT + WHERE',
      signature: `sql-cnt-${scores.join('_')}`,
      prompt: { UZ: 'Ushbu SQL so‘rovi qaysi sonni qaytaradi?', RU: 'Какое число вернёт SQL-запрос?' },
      code: `-- students(score): [${scores.join(', ')}]\nSELECT COUNT(*) FROM students\nWHERE score >= ${minScore};`,
      options,
      answerIndex,
      explain: {
        UZ: `${minScore} va undan yuqori ball olgan talabalar soni = ${ans}.`,
        RU: `Строк со значением score >= ${minScore} ровно ${ans}.`,
      },
    };
  },
  () => {
    const groups = ['211', '212', '211', '213', '212', '211'];
    const ans = new Set(groups).size;
    const { options, answerIndex } = makeShuffledOptions(String(ans), [
      String(groups.length),
      String(ans + 1),
      '2',
    ]);
    return {
      tier: 2,
      topic: 'SQL DISTINCT',
      signature: `sql-dist-${groups.length}`,
      prompt: { UZ: 'COUNT(DISTINCT group_id) nimani qaytaradi?', RU: 'Что вернёт COUNT(DISTINCT)?' },
      code: `-- rows: ${groups.join(', ')}\nSELECT COUNT(DISTINCT group_id)\nFROM students;`,
      options,
      answerIndex,
      explain: {
        UZ: `DISTINCT takroriy guruhlarni chiqarib tashlaydi (211, 212, 213) -> ${ans}.`,
        RU: `DISTINCT считает только уникальные группы (211, 212, 213) -> ${ans}.`,
      },
    };
  },
  () => {
    const bits = [randInt(10, 25), randInt(30, 50), randInt(55, 85), randInt(15, 29)];
    const maxVal = Math.max(...bits);
    const minVal = Math.min(...bits);
    const { options, answerIndex } = makeShuffledOptions(String(maxVal), [
      String(minVal),
      String(bits[0]),
      String(bits.reduce((a, b) => a + b, 0)),
    ]);
    return {
      tier: 3,
      topic: 'SQL ORDER BY DESC LIMIT 1',
      signature: `sql-top-${bits.join('_')}`,
      prompt: { UZ: 'ORDER BY bits DESC LIMIT 1 qaysi qiymatni qaytaradi?', RU: 'Какое значение вернёт запрос?' },
      code: `-- heroes(bits): [${bits.join(', ')}]\nSELECT bits FROM heroes\nORDER BY bits DESC\nLIMIT 1;`,
      options,
      answerIndex,
      explain: {
        UZ: `DESC kamayish tartibida saralaydi, LIMIT 1 eng kattasini oladi: ${maxVal}.`,
        RU: `DESC сортирует по убыванию, LIMIT 1 берёт максимум: ${maxVal}.`,
      },
    };
  },
  () => {
    const a = randInt(5, 15);
    const b = randInt(10, 25);
    const c = randInt(2, 8);
    const ans = a + b;
    const { options, answerIndex } = makeShuffledOptions(String(ans), [
      String(a + b + c),
      String(a),
      String(b + c),
    ]);
    return {
      tier: 4,
      topic: 'SQL SUM + WHERE',
      signature: `sql-sum-${a}-${b}-${c}`,
      prompt: { UZ: 'Faqat “done = TRUE” qatorlar yig‘indisi nechaga teng?', RU: 'Чему равна сумма для done = TRUE?' },
      code: `-- quests(bits, done): (${a}, TRUE), (${b}, TRUE), (${c}, FALSE)\nSELECT SUM(bits) FROM quests\nWHERE done = TRUE;`,
      options,
      answerIndex,
      explain: {
        UZ: `Faqat done = TRUE bo‘lganlar qo‘shiladi: ${a} + ${b} = ${ans}.`,
        RU: `Суммируются только выполненные квесты: ${a} + ${b} = ${ans}.`,
      },
    };
  },
  () => {
    const a = randInt(10, 20) * 2;
    const b = randInt(20, 35) * 2;
    const c = randInt(30, 45) * 2;
    const avg = Math.round((a + b + c) / 3);
    const { options, answerIndex } = makeShuffledOptions(String(avg), [
      String(a + b + c),
      String(Math.max(a, b, c)),
      String(avg + 4),
    ]);
    return {
      tier: 2,
      topic: 'SQL AVG()',
      signature: `sql-avg-${a}-${b}-${c}`,
      prompt: { UZ: 'ROUND(AVG(score)) qaysi qiymatni qaytaradi?', RU: 'Какое значение вернёт ROUND(AVG(score))?' },
      code: `-- scores: [${a}, ${b}, ${c}]\nSELECT ROUND(AVG(score))\nFROM exams;`,
      options,
      answerIndex,
      explain: {
        UZ: `O‘rtacha qiymat: (${a} + ${b} + ${c}) / 3 ≈ ${avg}.`,
        RU: `Среднее арифметическое: (${a} + ${b} + ${c}) / 3 ≈ ${avg}.`,
      },
    };
  },
  () => {
    const vals = [randInt(12, 24), randInt(5, 11), randInt(30, 50), randInt(25, 40)];
    const minVal = Math.min(...vals);
    const { options, answerIndex } = makeShuffledOptions(String(minVal), [
      String(Math.max(...vals)),
      String(vals[0]),
      String(minVal + 3),
    ]);
    return {
      tier: 1,
      topic: 'SQL MIN()',
      signature: `sql-min-${vals.join('_')}`,
      prompt: { UZ: 'MIN(latency_ms) qaysi natijani qaytaradi?', RU: 'Что вернёт MIN(latency_ms)?' },
      code: `-- telemetry(latency_ms): [${vals.join(', ')}]\nSELECT MIN(latency_ms)\nFROM telemetry;`,
      options,
      answerIndex,
      explain: {
        UZ: `Eng kichik qiymat MIN() bilan olinadi: ${minVal}.`,
        RU: `Минимальное значение выбирается функцией MIN(): ${minVal}.`,
      },
    };
  },
  () => {
    const n1 = randInt(2, 4);
    const n2 = randInt(2, 4);
    const n3 = randInt(1, 3);
    const ans = n1 + n2;
    const { options, answerIndex } = makeShuffledOptions(String(ans), [
      String(n1 + n2 + n3),
      String(n1),
      String(n2 + n3),
    ]);
    return {
      tier: 3,
      topic: 'SQL IN (...) Filter',
      signature: `sql-in-${n1}-${n2}-${n3}`,
      prompt: { UZ: 'WHERE lab IN (\'AI\', \'DRONE\') nechta qator qaytaradi?', RU: 'Сколько строк вернёт WHERE lab IN (\'AI\', \'DRONE\')?' },
      code: `-- AI: ${n1} ta, DRONE: ${n2} ta, WEB: ${n3} ta\nSELECT COUNT(*) FROM robots\nWHERE lab IN ('AI', 'DRONE');`,
      options,
      answerIndex,
      explain: {
        UZ: `Faqat AI (${n1}) va DRONE (${n2}) qatorlari sanaladi: ${n1} + ${n2} = ${ans}.`,
        RU: `Считаются только AI (${n1}) и DRONE (${n2}): ${n1} + ${n2} = ${ans}.`,
      },
    };
  },
  () => {
    const total = randInt(8, 15);
    const lim = randInt(3, 5);
    const { options, answerIndex } = makeShuffledOptions(String(lim), [
      String(total),
      String(total - lim),
      String(lim + 1),
    ]);
    return {
      tier: 1,
      topic: 'SQL LIMIT',
      signature: `sql-lim-${total}-${lim}`,
      prompt: { UZ: 'Jadvalda ' + total + ' ta qator bo‘lsa, so‘rov nechta qator qaytaradi?', RU: 'Сколько строк вернёт запрос из таблицы на ' + total + ' строк?' },
      code: `SELECT name, bits\nFROM leaderboard\nORDER BY bits DESC\nLIMIT ${lim};`,
      options,
      answerIndex,
      explain: {
        UZ: `LIMIT ${lim} natijani ko‘pi bilan ${lim} ta qator bilan cheklaydi.`,
        RU: `LIMIT ${lim} ограничивает выдачу ровно ${lim} строками.`,
      },
    };
  },
];

const POOLS: Record<ConcreteCodeLang, TemplateFn[]> = {
  python: PYTHON_TEMPLATES,
  javascript: JS_TEMPLATES,
  cpp: CPP_TEMPLATES,
  java: JAVA_TEMPLATES,
  sql: SQL_TEMPLATES,
};

const ALL_CONCRETE_LANGS: ConcreteCodeLang[] = ['python', 'javascript', 'cpp', 'java', 'sql'];

/**
 * Generates an infinite stream of unique, mathematically verified code puzzles.
 * Scales softly with `tier` (1..5), avoids repeating anything in `seenSignatures`,
 * and optionally excludes a topic (used in local same-screen 2P so both players
 * always receive completely different question types simultaneously).
 */
export function generateUniqueQuestion(
  codeLang: CodeLang,
  tier: number,
  seenSignatures: Set<string>,
  excludeTopic?: string
): GeneratedQuestion {
  const chosenLang: ConcreteCodeLang =
    codeLang === 'mixed' ? pick(ALL_CONCRETE_LANGS) : codeLang;
  const templates = POOLS[chosenLang];

  // Prefer templates near the requested Boss tier (1..5), fallback to all templates
  const tierMatched = templates.filter(fn => {
    const sample = fn();
    const topicOk = !excludeTopic || sample.topic !== excludeTopic;
    return Math.abs(sample.tier - tier) <= 2 && topicOk;
  });
  const topicFiltered = templates.filter(fn => !excludeTopic || fn().topic !== excludeTopic);
  const activeList =
    tierMatched.length > 0 ? tierMatched : topicFiltered.length > 0 ? topicFiltered : templates;

  for (let attempt = 0; attempt < 36; attempt++) {
    const tpl = pick(activeList);
    const res = tpl();
    if (!seenSignatures.has(res.signature) && (!excludeTopic || res.topic !== excludeTopic)) {
      seenSignatures.add(res.signature);
      return {
        ...res,
        id: `q-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        lang: chosenLang,
      };
    }
  }

  // Guaranteed fallback even after thousands of questions (still respects excludeTopic)
  const fallbackList = topicFiltered.length > 0 ? topicFiltered : templates;
  const fallback = pick(fallbackList)();
  return {
    ...fallback,
    id: `q-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    lang: chosenLang,
  };
}

export function generateQuestionBatch(
  codeLang: CodeLang,
  tier: number,
  count: number
): GeneratedQuestion[] {
  const seen = new Set<string>();
  const out: GeneratedQuestion[] = [];
  for (let i = 0; i < count; i++) {
    out.push(generateUniqueQuestion(codeLang, tier, seen));
  }
  return out;
}

export function codeLangLabel(cl: CodeLang, lang: Language): string {
  if (cl === 'python') return 'Python';
  if (cl === 'javascript') return 'JavaScript';
  if (cl === 'cpp') return 'C++';
  if (cl === 'java') return 'Java';
  if (cl === 'sql') return 'SQL';
  return lang === 'UZ' ? 'Aralash (5 til)' : 'Микс (5 языков)';
}
