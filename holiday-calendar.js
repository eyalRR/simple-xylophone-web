'use strict';

const HOLIDAY_NAMES = Object.freeze({
    'Rosh Hashana': 'ROSH_HASHANAH',
    Sukkot: 'SUKKOT',
    Chanukah: 'HANUKKAH',
    'Tu BiShvat': 'TU_BISHVAT',
    Purim: 'PURIM',
    'Shushan Purim': 'PURIM',
    Pesach: 'PASSOVER',
    "Yom HaAtzma'ut": 'INDEPENDENCE_DAY',
    Shavuot: 'SHAVUOT',
});

const israelDateFormat = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jerusalem',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
});
let holidayCache;

function findHoliday(date = new Date(), calendar = globalThis.hebcal) {
    const parts = Object.fromEntries(
        israelDateFormat.formatToParts(date).map(({type, value}) => [type, Number(value)])
    );
    const key = [parts.year, parts.month, parts.day].join('-');
    if (holidayCache?.key === key && holidayCache.calendar === calendar) {
        return holidayCache.result;
    }

    const start = new Date(parts.year, parts.month - 1, parts.day, 12);
    let result = null;
    for (let daysAway = 0; daysAway <= 2 && !result; daysAway++) {
        const day = new Date(start);
        day.setDate(day.getDate() + daysAway);
        const events = calendar?.HebrewCalendar.getHolidaysOnDate(day, true) ?? [];
        const event = events.find(item =>
            !(item.getFlags() & calendar.flags.EREV) && Object.hasOwn(HOLIDAY_NAMES, item.basename())
        );
        if (event) {
            result = {id: HOLIDAY_NAMES[event.basename()], daysAway};
        } else if ((day.getMonth() === 11 && day.getDate() === 31) ||
                   (day.getMonth() === 0 && day.getDate() === 1)) {
            result = {id: 'NEW_YEAR', daysAway};
        }
    }
    holidayCache = {key, calendar, result};
    return result;
}

function pickHolidaySong(holidayId, lastId, random = Math.random) {
    const songs = HOLIDAY_SONGS[holidayId]?.songs ?? [];
    const choices = songs.length > 1 ? songs.filter(song => song.id !== lastId) : songs;
    return choices[Math.floor(random() * choices.length)] ?? null;
}
