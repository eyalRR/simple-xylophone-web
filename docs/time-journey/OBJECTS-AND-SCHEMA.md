# קיצור תולדות הצליל — אובייקטים ו-Schema משותף

פירוק מודולרי של כל מה שנדרש לייצר עבור מסע התקופות, והפרמטרים המשותפים לכל תקופה.

---

## 1. מה שכבר קיים באפליקציה (לשימוש חוזר)

- **מקלדת / כלי:** 25 קלידים כרומטיים (`C4–C6`) ב-[`src/instrument/notes.js`](../../src/instrument/notes.js).
- **שני כלים מוקלטים:** קסילופון (עץ) ומטלופון (מתכת) ב-[`src/audio/sound-engine.js`](../../src/audio/sound-engine.js).
- **4 נופי מים חיים:** `bamboo`, `sunset`, `alpine`, `sakura` תחת `src/worlds/` + מנוע האדוות.
- **תזמון השמעה פוליפוני:** פורמט `[pitch, startBeat, durationBeats, velocity]` (כמו ב-[`src/holidays/catalog.js`](../../src/holidays/catalog.js)).

---

## 2. האובייקטים לייצור (מחולקים ל-5 קבוצות)

### א. תוכן מוזיקלי
- [x] **חתימה מוזיקלית מקורית (`SIGNATURE_MOTIF`):** מוטיב קצרצר (`C5 → G4 → A4 → E5`) לקריצה עדינה בין תחנות או בכניסה/יציאה.
- [x] **8 יצירות מקוריות לתקופות (Era Scores):** לחן מקורי ומותאם לכל אחת מ-8 התקופות ב-[`src/time-journey/eras.js`](../../src/time-journey/eras.js).
- [x] **8 סולמות (Scale Masks):** מערכי תווים מתוך 25 הקלידים שמותרים/מזוהים עם כל תקופה.
- [x] **8 כרטיסיות סיפור (Era Lore):** `title`, `yearLabel`, `tagline` ו-`musicalSecret` לכל תחנה.

### ב. ויזואליה — "החלון בזמן במים"
- [x] **8 שכבות השתקפות (Reflection Layers / Masks):** שכבות פרוצדורליות קלות ב-[`src/time-journey/water-reflection.js`](../../src/time-journey/water-reflection.js) שמשתקפות מתחת לקו האופק.
- [x] **פרופילי אדווה (Ripple Profiles):** גודל, מהירות דעיכה, צבע הבזק ועוצמת חשיפה של ההשתקפות בכל הקשה.
- [x] **תאורת סולם על הקלידים (Key Glow State):** הדגשה עדינה של קלידי הסולם ותו העוגן ב-3D ([`three-view.js`](../../src/instrument/three-view.js)) ובמצב קומפקטי/נייד ([`compact-view.js`](../../src/instrument/compact-view.js)).

### ג. סאונד ואווירה
- [x] **8 פרופילי חדר והדהוד (Room/Reverb Profiles):** כוונון `roomSend`, `roomDecay` ו-`brightness` ב-[`src/audio/sound-engine.js`](../../src/audio/sound-engine.js).
- [x] **אפקט ויברטו עדין (Tremolo/LFO):** לתקופת הסווינג/ויברפון (1935) והניאו-אמביינט (2080).
- [x] **לוגיקת מעבר חלק (Crossfade / Beat Sync):** מעבר מסונכרן ביט בין תקופות בלי קטיעת צלילים.

### ד. מנוע וממשק (Data & UI)
- [x] **קטלוג תקופות אחיד (`ERAS`):** [`src/time-journey/eras.js`](../../src/time-journey/eras.js).
- [x] **רכיב ציר זמן + מסע אוטומטי (`Time-Journey Picker`):** [`src/time-journey/index.js`](../../src/time-journey/index.js) + [`src/styles/time-journey.css`](../../src/styles/time-journey.css) — כולל מעבר אוטומטי כברירת מחדל (`אוטומטי`) ופס התקדמות על התחנה הפעילה.
- [x] **מתג נעילת נוף (Background Lock):** מאפשר להשאיר את הנוף האהוב על המשתמש בזמן שהמוזיקה והמים נוסעים בזמן.
- [x] **כרטיסיית הסוד המוזיקלי (Era Note Card):** חלונית קלה וניתנת להסתרה.

### ה. כניסה ויציאה מיוחדות
- [x] **טריגר ורצף כניסה:** כפתור עדין וגלוי (`#btn-time-journey`) → גל שער במים → גליסנדו לאחור (`C6 → C4`) → הארת הסולם.
- [x] **רצף יציאה:** נגינת אקורד פתוח (`C4 + G4 + C5`), המסת ההשתקפות, "מזכרת צלילית" בתו הראשון, ופתק סיום עדין עם אפשרות להישאר בסולם האהוב.

---

## 3. ה-Schema המשותף לכל התקופות

כל תקופה חולקת את אותו מבנה נתונים, כך שהמנוע לא תלוי בלוגיקה ייעודית לתקופה:

### זהות וסיפור
- `id`: מזהה ייחודי (`prehistoric`, `medieval`, `maqam`, ...)
- `yearLabel`: תווית התצוגה בציר הזמן (למשל `"1200"`, `"לפני 5,000 שנה"`)
- `title`: שם קצר של התקופה
- `tagline`: משפט השראה קצר
- `musicalSecret`: ה"טריק" המוזיקלי שהמשתמש שומע (משפט-שניים)

### מוזיקה וכלי
- `instrument`: `'xylophone'` | `'metallophone'` | `'duet'`
- `bpm`: מהירות בסיסית
- `timeSignature`: `[beats, unit]` (למשל `[4, 4]`, `[3, 4]`)
- `rootNote`: תו העוגן / הטוניקה מתוך `C4..C6`
- `scale`: מערך מזהי תווים שמותרים/מודגשים בתקופה
- `loopBeats`: אורך המחזור הכולל לסנכרון מעברים
- `notes`: מערך `[pitch, startBeat, durationBeats, velocity]`

### סאונד וחלל (`audioProfile`)
- `roomSend`: עוצמת ההדהוד
- `roomDecay`: אורך זנב ההדהוד
- `brightness`: פילטר טונלי עדין (חם/כהה ↔ בהיר/קריסטלי)
- `vibrato`: `{ depth, rate }` (כבוי לרוב, פעיל ב-1935 וב-2080)
- `swing`: עוצמת סווינג (`0` = ישר ומדויק, `0.33` = ג'אז)

### נוף, מים והשתקפות (`visualProfile`)
- `suggestedWorld`: `'bamboo'` | `'sunset'` | `'alpine'` | `'sakura'`
- `atmosphereTint`: גוון/טמפרטורת אור עדינה
- `reflectionLayer`: מזהה שכבת ההשתקפות במים
- `reflectionOpacity`: שקיפות ההשתקפות במצב מנוחה
- `rippleReveal`: עוצמת פתיחת ההשתקפות בזמן הקשה
- `rippleColor`: צבע ההבזק/הילה של האדווה
- `rippleSpeed`: מהירות התפשטות ודעיכה

### קלידים ואינטראקציה
- `highlightMode`: `'none'` | `'subtle'` | `'glow'`
- `accentColor`: צבע המיתוג העדין של התקופה

---

## 4. דוגמת אובייקט תקופה

```js
{
  id: 'impressionism',
  yearLabel: '1895',
  title: 'אימפרסיוניזם',
  tagline: 'ערפל וצבע על המים',
  musicalSecret: 'סולם של טונים שלמים — אין מתח ואין "סוף" חד, הכול צף.',

  instrument: 'metallophone',
  bpm: 72,
  timeSignature: [4, 4],
  rootNote: 'C4',
  scale: ['C4', 'D4', 'E4', 'F#4', 'G#4', 'A#4', 'C5', 'D5', 'E5', 'F#5', 'G#5', 'A#5', 'C6'],
  loopBeats: 16,
  notes: [/* [pitch, startBeat, durationBeats, velocity] */],

  audioProfile: {
    roomSend: 0.75,
    roomDecay: 2.8,
    brightness: 0.65,
    vibrato: { depth: 0, rate: 0 },
    swing: 0,
  },

  visualProfile: {
    suggestedWorld: 'alpine',
    atmosphereTint: '#d7e6f5',
    reflectionLayer: 'water-lilies',
    reflectionOpacity: 0.28,
    rippleReveal: 0.85,
    rippleColor: '#b7d7f0',
    rippleSpeed: 0.55,
  },

  highlightMode: 'subtle',
  accentColor: '#7ca7d9',
}
```
