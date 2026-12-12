<div align="center" dir="rtl">
  <h1>צלילי טבע</h1>
  <p><strong>קסילופון ומטלופון בדפדפן, עם שירי חג וארבעה נופים לנגינה.</strong></p>
  <p><a href="#הפעלה">הפעלה</a> · <a href="#סיור-באפליקציה">סיור באפליקציה</a> · <a href="CONTRIBUTING.md">מדריך פיתוח</a></p>
  <img src="docs/media/studio.webp" alt="קסילופון תלת־ממדי מול בריכת מים בעמק הבמבוק" width="1080">
</div>

<div dir="rtl">

## הפעלה

<p>נדרשת <span dir="ltr">Node.js 22</span> ומעלה.</p>

<div dir="ltr">

```sh
npm ci
npm run dev
```

</div>

<p>פתחו את <a href="http://127.0.0.1:8765/">התצוגה המקומית</a>. לפתיחה ישירות מהדיסק, הריצו <code dir="ltr">npm run build</code> ופתחו את <code dir="ltr">dist/index.html</code>. אפשר להגיש את שורש המאגר דרך שרת HTTP סטטי ולהשתמש ב־<code dir="ltr">dist/</code> כחבילת הפצה.</p>

## סיור באפליקציה

<p>נגנו במגע או במקלדת, והחליפו בין קסילופון למטלופון גם באמצע שיר. לחצו על נוף כדי לראות אותו בגודל מלא.</p>

<p align="center" dir="rtl">
  <a href="assets/landscapes/bamboo-wide.webp"><img src="assets/landscapes/bamboo-small.webp" alt="עמק הבמבוק" width="155"></a>
  <a href="assets/landscapes/sunset-wide.webp"><img src="assets/landscapes/sunset-small.webp" alt="חוף השקיעה" width="155"></a>
  <a href="assets/landscapes/alpine-wide.webp"><img src="assets/landscapes/alpine-small.webp" alt="אגם ירח" width="155"></a>
  <a href="assets/landscapes/sakura-wide.webp"><img src="assets/landscapes/sakura-small.webp" alt="גן הדובדבן" width="155"></a>
</p>

<details>
<summary><strong>לצפייה במעבר בין נופים</strong></summary>

<p align="center"><img src="docs/media/world-switch.webp" alt="הנוף מתחלף מעמק הבמבוק לחוף השקיעה והכלי מתחלף מקסילופון למטלופון" width="816"></p>

</details>

<details>
<summary><strong>מצב רוגע ועמק הבמבוק</strong></summary>
<p>בחרו ״כניסה לנוף״ בבורר הנופים או נגנו דו, סול, מי, דו באוקטבה הנמוכה בתוך חמש שניות (A G D A). בעמק הבמבוק אפשר לגרור את התצוגה, להשתמש בחצים ולעבור בין שלוש נקודות תצפית. בשאר הנופים נשארים עם התמונה וצלילי הטבע. לחצו על הקסילופון הקטן או על Escape כדי לחזור לנגן.</p>
</details>

<details>
<summary><strong>חלון שירי החג והספירה לאחור</strong></summary>

<p>בחג נתמך וביומיים שלפניו, לפי התאריך בירושלים, מוצעות שתי מלודיות של אותו החג. האתר בוחר שיר באקראי ומנסה לנגן אותו אחרי שלוש שניות. נגינה ידנית או לחיצה על השהיה מבטלות את ההפעלה המתוזמנת. אם הדפדפן חוסם אותה, לחצו על כפתור הנגינה. לחיצה על שם השיר פותחת את הרשימה. השמעה ידנית מתחילה בספירה של שלוש שניות, ואפשר להשהות ולהמשיך מאותה נקודה. ביום רגיל עוברים ישר לנגינה חופשית.</p>

<p align="center"><img src="docs/media/holiday.webp" alt="חלון שירי חנוכה עם שתי מלודיות לבחירה ואפשרות לנגינה חופשית" width="850"></p>

</details>

<details>
<summary><strong>נגינה והקלטה בטלפון</strong></summary>

<p>במסך אנכי הקלידים מסודרים בשתי שורות. לחצו על <strong>הקלטה</strong>, נגנו ובחרו <strong>סיום ושמירה</strong>. כדי להשמיע ביצוע שוב, פתחו את <strong>ההקלטות שלי</strong> באותו דפדפן ובאותה כתובת אתר. התמיכה באחסון בפתיחה ישירה של קובץ תלויה בדפדפן.</p>

<p align="center"><img src="docs/media/mobile.webp" alt="מטלופון בטלפון עם שתי שורות קלידים וכפתורי הקלטה בגן הדובדבן" width="300"></p>

</details>

## לפרטים נוספים

<p><a href="CONTRIBUTING.md">פיתוח ובדיקות</a> · <a href="docs/ARCHITECTURE.md">ארכיטקטורה</a> · <a href="assets/ATTRIBUTIONS.md">מקורות ורישיונות</a></p>

</div>
