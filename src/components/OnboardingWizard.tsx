import { useState } from 'react';
import type { Language } from '../game';
import { HEROES } from '../data/superAppData';
import type { CodeLang } from '../data/questionEngine';
import { QrCodeSvg } from './QrCodeSvg';
import { playClick, playVictory } from '../sound';
import { CinematicIntro } from './CinematicIntro';

type Props = {
  lang: Language;
  initialName: string;
  initialGroup: string;
  initialCodeLang: CodeLang;
  initialHeroId: string;
  initialStep?: 0 | 1;
  sound: boolean;
  onChangeLang: (l: Language) => void;
  onIntroSeen?: () => void;
  onComplete: (data: {
    playerName: string;
    studentGroup: string;
    codeLang: CodeLang;
    heroId: string;
    startTour?: boolean;
  }) => void;
};

export function OnboardingWizard({
  lang,
  initialName,
  initialGroup,
  initialCodeLang,
  initialHeroId,
  initialStep = 0,
  sound,
  onChangeLang,
  onIntroSeen,
  onComplete,
}: Props) {
  const t = (uz: string, ru: string) => (lang === 'UZ' ? uz : ru);

  const defaultGroupUz = 'Kompyuter ilmlari • 221-guruh';
  const defaultGroupRu = 'Компьютерные науки • гр. 221';

  // Step 0 = 6-Scene Terminal-Reel Intro; Steps 1..6 = `$ ./install hero --step N/6`
  const [step, setStep] = useState<0 | 1 | 2 | 3 | 4 | 5 | 6>(initialStep);
  const [name, setName] = useState(() => {
    const clean = (initialName || '').trim();
    if (!clean || clean.toLowerCase() === 'anvarbek' || clean.toLowerCase() === 'anvar') return '';
    return clean;
  });
  const [group, setGroup] = useState(() => {
    const clean = (initialGroup || '').trim();
    if (!clean || clean === defaultGroupUz || clean === defaultGroupRu) return '';
    return clean;
  });
  const [codeLang, setCodeLang] = useState<CodeLang>(initialCodeLang || 'python');
  const starterHeroes = HEROES.filter(h => h.priceBits === 0);
  const [heroId, setHeroId] = useState(
    HEROES.some(h => h.id === initialHeroId) ? initialHeroId : starterHeroes[0].id
  );
  const selectedHero = HEROES.find(h => h.id === heroId) || HEROES[0];

  const toggleWizardLang = () => {
    const nextLang: Language = lang === 'UZ' ? 'RU' : 'UZ';
    if (group === defaultGroupUz && nextLang === 'RU') setGroup(defaultGroupRu);
    else if (group === defaultGroupRu && nextLang === 'UZ') setGroup(defaultGroupUz);
    onChangeLang(nextLang);
  };

  const goNext = () => {
    playClick(sound);
    if (step < 6) setStep((step + 1) as 0 | 1 | 2 | 3 | 4 | 5 | 6);
  };

  const finish = (startTour = false) => {
    playVictory(sound);
    const chosenStarter = selectedHero.priceBits === 0 ? selectedHero.id : starterHeroes[0].id;
    onComplete({
      playerName: name.trim() || 'Anvarbek',
      studentGroup: group.trim() || t('Urganch Davlat Universiteti Talabasi', 'Студент УрГУ'),
      codeLang,
      heroId: chosenStarter,
      startTour,
    });
  };

  if (step === 0) {
    return (
      <CinematicIntro
        lang={lang}
        sound={sound}
        onSelectLang={l => {
          if (group === defaultGroupUz && l === 'RU') setGroup(defaultGroupRu);
          else if (group === defaultGroupRu && l === 'UZ') setGroup(defaultGroupUz);
          onChangeLang(l);
        }}
        onToggleLang={toggleWizardLang}
        onFinish={() => {
          onIntroSeen?.();
          setStep(1);
        }}
      />
    );
  }

  return (
    <div className="onb-root">
      <div className="onb-glow-orb a" />
      <div className="onb-glow-orb b" />

      <div className="onb-card install-card">
        {/* Exact `$ ./install hero --step N/6` Terminal Top Bar (Screenshots #3-#7!) */}
        <div className="onb-topbar">
          <div className="install-cmd-left">
            <div className="mac-dots">
              <span className="dot red" />
              <span className="dot yellow" />
              <span className="dot green" />
            </div>
            <span className="install-cmd-txt">
              <span className="mint-txt">$</span> ./install hero --step {step}/6
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <button
              type="button"
              className="hub-ctrl-btn"
              style={{ height: 26, fontSize: 11 }}
              onClick={toggleWizardLang}
            >
              {lang}
            </button>
            <button
              type="button"
              className="install-skip-link"
              onClick={() => finish(false)}
            >
              {t('O‘tkazib yuborish', 'Пропустить')}
            </button>
          </div>
        </div>

        {/* STEP 1/6: 01 / PROFILE — Urganch Davlat Universiteti Logo, Student Name, Group & Main Language */}
        {step === 1 && (
          <div className="onb-body">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
              <img src="/assets/urdu-logo-light.png" alt="Urganch Davlat Universiteti 1935" style={{ height: 42, objectFit: 'contain' }} />
              <button
                type="button"
                className="hub-ctrl-btn"
                style={{ height: 30, fontSize: 11.5 }}
                onClick={() => {
                  playClick(sound);
                  setStep(0);
                }}
              >
                ▶ {t('99,9% Intro', 'Интро 99,9%')}
              </button>
            </div>

            <div className="install-kicker">01 / PROFILE</div>
            <h2>{t('Talaba profilini sozla', 'Настрой профиль студента')}</h2>
            <p className="onb-sub">
              {t(
                'Urganch Davlat Universiteti · Sun’iy Intellekt Laboratoriyasi reytingi, QR pasport va sertifikatda ko‘rinadigan ma’lumotlaringni kirit:',
                'Укажи данные для рейтинга УрГУ · Лаборатория ИИ, QR-паспорта и сертификатов:'
              )}
            </p>

            <div className="onb-form">
              <div className="install-two-col">
                <label className="onb-field">
                  <span>{t('Ismingiz', 'Ваше имя')}</span>
                  <input
                    type="text"
                    className="onb-input"
                    value={name}
                    maxLength={28}
                    placeholder={t('Masalan: Anvarbek', 'Например: Анварбек')}
                    onChange={e => setName(e.target.value)}
                  />
                </label>

                <label className="onb-field">
                  <span>{t('Fakultet / Guruh', 'Факультет / Группа')}</span>
                  <input
                    type="text"
                    className="onb-input"
                    value={group}
                    maxLength={40}
                    placeholder={t('Masalan: Kompyuter ilmlari • 221-guruh', 'Например: Компьютерные науки • гр. 221')}
                    onChange={e => setGroup(e.target.value)}
                  />
                </label>
              </div>

              <div className="onb-field">
                <span>{t('Asosiy dasturlash tilingiz', 'Основной язык программирования')}</span>
                <div className="onb-lang-grid">
                  {(
                    [
                      ['python', '🐍 Python'],
                      ['javascript', '⚡ JavaScript'],
                      ['cpp', '⚙️ C++'],
                      ['java', '☕ Java'],
                      ['sql', '🗄 SQL'],
                      ['mixed', t('🌐 5 Til', '🌐 5 языков')],
                    ] as Array<[CodeLang, string]>
                  ).map(([cl, label]) => (
                    <button
                      key={cl}
                      type="button"
                      className={`onb-lang-btn ${codeLang === cl ? 'active' : ''}`}
                      onClick={() => {
                        setCodeLang(cl);
                        playClick(sound);
                      }}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* STEP 2/6: 02 / HERO — Pick Hero Gallery (Exact Screenshot #3!) */}
        {step === 2 && (
          <div className="onb-body">
            <div className="install-hero-grid">
              {HEROES.filter(h => h.faction === 'hero').map(h => {
                const isFree = h.priceBits === 0;
                const sel = h.id === selectedHero.id;
                return (
                  <button
                    key={h.id}
                    type="button"
                    className={`install-hero-tile ${sel ? 'selected' : ''}`}
                    onClick={() => {
                      setHeroId(h.id);
                      playClick(sound);
                    }}
                  >
                    {!isFree && <span className="hero-price-pill">🔒 {h.priceBits}</span>}
                    <img src={h.image} alt={h.name[lang]} className={!isFree ? 'dim-img' : ''} />
                  </button>
                );
              })}
            </div>

            <div className="install-villain-teaser">
              <span>😈 {t('5 ta Yovuz Qahramon & Bosslar Do‘konda:', '5 Тёмных Боссов и Героев в Лавке:')}</span>
              <div className="install-villain-avatars">
                {HEROES.filter(h => h.faction === 'villain').map(v => (
                  <img key={v.id} src={v.image} alt={v.name[lang]} title={v.name[lang]} />
                ))}
              </div>
            </div>

            <div className="hero-evo-head" style={{ marginTop: 4 }}>
              <strong>{selectedHero.name[lang].toUpperCase()}</strong>
              <span>--class {selectedHero.weaponTag[lang].toLowerCase()}</span>
            </div>

            <div className="install-kicker">02 / HERO</div>
            <h2>{t('Qahramoningni tanla', 'Выбери своего героя')}</h2>
            <p className="onb-sub">
              {selectedHero.priceBits === 0
                ? t(
                    'Bular IT Fighters jangchilari. Qahramon darajang bilan birga o‘sadi va 2- hamda 3-darajada qiyofasini o‘zgartiradi. Uni istalgan payt almashtirish mumkin.',
                    'Это бойцы IT Fighters. Герой растёт вместе с уровнем и меняет облик на 2 и 3 уровне. Сменить можно в любой момент.'
                  )
                : t(
                    `«${selectedHero.name.UZ}» elita qahramon (${selectedHero.priceBits} Bit). Boshlanishda bepul qahramon bilan kirib, tanga yig‘ib uni do‘kondan ochasan!`,
                    `«${selectedHero.name.RU}» — элитный герой (${selectedHero.priceBits} Бит). Начни с бесплатного героя и купи его за Биты!`
                  )}
            </p>
          </div>
        )}

        {/* STEP 3/6: 03 / QUESTS — Mini Terminal `ls -la ./quests` (Exact Screenshot #4!) */}
        {step === 3 && (
          <div className="onb-body">
            <div className="install-subterm">
              <div className="hero-term-bar">
                <div className="mac-dots">
                  <span className="dot red" /><span className="dot yellow" /><span className="dot green" />
                </div>
                <span className="hero-term-path">ls -la ./quests</span>
                <span />
              </div>
              <div className="install-subterm-list">
                <div className="ist-row">
                  <span className="sq-box">[ ]</span>
                  <div>
                    <strong>AI Lab 3D ∞</strong>
                    <span>{t('Dron, Sapyor, Robot Kuchuk & ESP32 IoT', 'Дрон, Сапёр, Робот-Пёс и ESP32 IoT')}</span>
                  </div>
                  <div className="ist-badges">
                    <span className="sq-stat gold">+2 ATK</span>
                    <span className="sq-bit">🪙 +4</span>
                  </div>
                </div>
                <div className="ist-row">
                  <span className="sq-box">[ ]</span>
                  <div>
                    <strong>IT Fighters (1v1 & Bosslar)</strong>
                    <span>{t('5 tilda cheksiz savollar va 1v1 Duel', 'Бесконечные задачи и 1v1 Дуэль')}</span>
                  </div>
                  <div className="ist-badges">
                    <span className="sq-stat purple">+1 ★</span>
                    <span className="sq-bit">🪙 +10</span>
                  </div>
                </div>
                <div className="ist-row">
                  <span className="sq-box">[ ]</span>
                  <div>
                    <strong>60s Type Fight</strong>
                    <span>{t('Bosslarga qarshi kod terish jangi', 'Битва печати против Боссов')}</span>
                  </div>
                  <div className="ist-badges">
                    <span className="sq-stat pink">+1 CHA</span>
                    <span className="sq-bit">🪙 +5</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="install-kicker">03 / QUESTS</div>
            <h2>{t('Topshiriqlar — kampus zonalarida', 'Задания — в зонах кампуса')}</h2>
            <p className="onb-sub">
              {t(
                '«Topshiriqlar» bo‘limida har birida qayerga borish, nima qilish va evaziga qancha Bit va XP berilishi yozilgan. Tartib ixtiyoriy!',
                'В разделе «Задания» указано, куда идти, что делать и сколько Бит и XP получишь. Порядок свободный!'
              )}
            </p>
          </div>
        )}

        {/* STEP 4/6: 04 / QR — Dynamic 30s Anti-Screenshot QR Pass (Exact Screenshot #5!) */}
        {step === 4 && (
          <div className="onb-body center">
            <div className="install-qr-box">
              <QrCodeSvg value={`URDU-PASS:${name}:DEMO`} size={150} />
            </div>

            <div className="install-kicker" style={{ alignSelf: 'flex-start' }}>04 / QR</div>
            <h2 style={{ alignSelf: 'flex-start' }}>{t('QR ni o‘qituvchi / volontyorga ko‘rsat', 'Покажи QR волонтёру или преподавателю')}</h2>
            <p className="onb-sub" style={{ textAlign: 'left' }}>
              {t(
                'Topshiriqni bajarding yoki do‘kondan sovrin olmoqchimisan — «QR» bo‘limini ochib kodni ko‘rsat. Kod har 30 soniyada yangilanadi, skrinshot ishlamaydi!',
                'Выполнил задание или берёшь приз в лавке — открой «QR» и покажи код. Он обновляется каждые 30 секунд, скриншот не сработает!'
              )}
            </p>
          </div>
        )}

        {/* STEP 5/6: 05 / UPGRADE — Real LVL 0 -> LVL 2 -> RED LVL 3 Evolution (Exact Screenshot #6!) */}
        {step === 5 && (
          <div className="onb-body">
            <div className="hero-evo-stages" style={{ padding: '14px 4px' }}>
              <div className="evo-stage">
                <img src={selectedHero.image} alt="LVL 0" className="evo-sprite real-lvl0" />
                <span>LVL 0</span>
              </div>
              <span className="evo-arrow">→</span>
              <div className="evo-stage">
                <img src={selectedHero.imageLvl2} alt="LVL 2" className="evo-sprite real-lvl2" />
                <span>LVL 2</span>
              </div>
              <span className="evo-arrow">→</span>
              <div className="evo-stage">
                <img src={selectedHero.imageLvl3} alt="LVL 3" className="evo-sprite real-lvl3" />
                <span className="lvl3-txt red">LVL 3</span>
              </div>
            </div>

            <div className="install-kicker">05 / UPGRADE</div>
            <h2>{t('Qahramon rivojlanmoqda', 'Герой развивается')}</h2>
            <p className="onb-sub">
              {t(
                'Topshiriqlar HP, Hujum (ATK), Himoya (DEF), Mana va Xarizmani (CHA) oshiradi. Ochko yig‘ding — yangi daraja: 1, 2, 3. Har daraja +2/+3/+5 bit, Qizil LVL 3 qiyofa va barcha xususiyatlarga +10% beradi!',
                'Задания качают HP, ATK, DEF, MANA и CHA. Новые уровни 1, 2, 3 дают Биты, Красный облик LVL 3 и +10% ко всем характеристикам!'
              )}
            </p>
          </div>
        )}

        {/* STEP 6/6: 06 / BITS — 3 Gold Coins + 1 bayt = 8 bit (Exact Screenshot #7!) */}
        {step === 6 && (
          <div className="onb-body center">
            <div className="install-bits-art">
              <div className="install-coins-trio">
                <span>🪙</span>
                <span>🪙</span>
                <span>🪙</span>
              </div>
              <div className="install-byte-bar">
                {Array.from({ length: 8 }, (_, i) => (
                  <span key={i} className="byte-sq" />
                ))}
              </div>
              <small>{t('1 bayt = 8 bit', '1 байт = 8 бит')}</small>
            </div>

            <div className="install-kicker" style={{ alignSelf: 'flex-start' }}>06 / BITS</div>
            <h2 style={{ alignSelf: 'flex-start' }}>{t('Bitlar merch va imtiyozlarga almashtiriladi', 'Биты меняются на мерч и бонусы')}</h2>
            <p className="onb-sub" style={{ textAlign: 'left' }}>
              {t(
                '1 bayt = 8 bit. Narxlar — «Do‘kon» bo‘limida. Qahramonlar, Urganch Davlat Universiteti merch va +1 Lab bonus ballarini to‘plagan Bitlaringga olasan!',
                '1 байт = 8 бит. Все цены — в «Лавке». Обменивай Биты на героев, мерч УрГУ и +1 бонус-балл на лабораторных!'
              )}
            </p>
          </div>
        )}

        {/* 6-Segment Bottom Progress Bar + Full-Width Mint CTA (Screenshots #3-#7!) */}
        <div className="install-footer">
          <div className="install-prog-bars">
            {[1, 2, 3, 4, 5, 6].map(n => (
              <button
                key={n}
                type="button"
                className={`install-pbar ${n <= step ? 'on' : ''}`}
                onClick={() => {
                  playClick(sound);
                  setStep(n as 1 | 2 | 3 | 4 | 5 | 6);
                }}
                aria-label={`Step ${n}`}
              />
            ))}
          </div>

          {step < 6 ? (
            <button type="button" className="hero-evo-cta" onClick={goNext}>
              {t('Keyingi', 'Далее')}
            </button>
          ) : (
            <button type="button" className="hero-evo-cta" onClick={() => finish(true)}>
              {t('Boshlash (+5 Bit)', 'Начать (+5 Бит)')}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
