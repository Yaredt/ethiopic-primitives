// UI labels in English and Amharic. Calendar names (months, weekdays, holidays, saints)
// live in model.js; this file holds only the app's own words.

const T = {
  today: ["Today", "ዛሬ"],
  month: ["Month", "ወር"],
  year: ["Year", "ዓመት"],
  todayIs: ["Today is", "ዛሬ"],
  prevMonth: ["Previous month", "ያለፈው ወር"],
  nextMonth: ["Next month", "የሚቀጥለው ወር"],
  prevYear: ["Previous year", "ያለፈው ዓመት"],
  nextYear: ["Next year", "የሚቀጥለው ዓመት"],
  chooseMonth: ["Choose month and year", "ወርና ዓመት ይምረጡ"],
  goTo: ["Go to", "ወደ ቀን ሂድ"],
  close: ["Close", "ዝጋ"],
  installApp: ["Install app", "መተግበሪያውን ይጫኑ"],
  darkMode: ["Toggle dark mode", "ብርሃን ወይም ጨለማ ገጽታ"],
  prefs: ["Display preferences", "የማሳያ ምርጫዎች"],
  labelLang: ["Label language", "ቋንቋ"],
  numerals: ["Numerals", "ቍጥሮች"],
  view: ["View", "ማሳያ"],
  kbdMove: ["move", "መንቀሳቀሻ"],
  kbdMonth: ["month", "ወር"],
  kbdToday: ["today", "ዛሬ"],
  kbdSwipe: ["swipe the calendar to change month", "ወሩን ለመቀየር ቀን መቁጠሪያውን ያንሸራትቱ"],
  // legend and toggles
  publicHoliday: ["Public holiday", "የሕዝብ በዓል"],
  feastObs: ["Feast / observance", "በዓል / መታሰቢያ"],
  fastingSeason: ["Fasting season", "የጾም ወቅት"],
  wedFriFast: ["Wed & Fri fast", "የረቡዕና የዓርብ ጾም"],
  showSaints: ["Show saints' days", "ወርኃዊ በዓላትን አሳይ"],
  showFasts: ["Show fasts", "አጽዋማትን አሳይ"],
  // day panel
  backToMonth: ["Back to the month", "ወደ ወሩ ተመለስ"],
  moreAboutDate: ["More about this date", "ስለዚህ ቀን ተጨማሪ"],
  gregorian: ["Gregorian", "በፈረንጅ አቆጣጠር"],
  ethiopian: ["Ethiopian", "በኢትዮጵያ አቆጣጠር"],
  dayOfYear: ["Day of year", "የዓመቱ ቀን"],
  leapYear: ["Leap", "ሠግር"],
  commonYear: ["Common", "መደበኛ"],
  days: ["days", "ቀናት"],
  day: ["day", "ቀን"],
  evangelist: ["Evangelist", "ዘመነ ወንጌላዊ"],
  ameteAlem: ["Amete Alem", "ዓመተ ዓለም"],
  fiscal: ["Fiscal", "በጀት ዓመት"],
  fasting: ["Fasting", "ጾም"],
  noFast: ["No fast", "ጾም የለም"],
  relative: ["Relative", "ከዛሬ"],
  tomorrow: ["Tomorrow", "ነገ"],
  yesterday: ["Yesterday", "ትናንት"],
  notDayOff: ["Not a day off", "የሥራ ቀን"],
  estimatedMoon: ["Estimated — set by moon sighting, may differ by a day", "ግምታዊ — በጨረቃ መታየት ይወሰናል፤ በአንድ ቀን ሊለያይ ይችላል"],
  approximate: ["Approximate date", "ግምታዊ ቀን"],
  inMostBibles: ["in most Bibles", "በአማርኛ መጽሐፍ ቅዱስ"],
  // side cards
  convertDate: ["Convert a date", "ቀን መለወጫ"],
  show: ["Show", "አሳይ"],
  dayField: ["Day", "ቀን"],
  fastingSeasons: ["Fasting seasons", "አጽዋማት"],
  now: ["now", "አሁን"],
  fastsNote: [
    "Also every Wednesday and Friday, except in the fifty days from Fasika to Pentecost and when Genna or Timket falls on one. Dates follow the Ethiopian Orthodox Tewahedo Church; check with your parish for local practice.",
    "ከዚህ በተጨማሪ ረቡዕና ዓርብ ይጾማሉ፤ ከፋሲካ እስከ ጰራቅሊጦስ ባሉት ኀምሳ ቀናትና ገና ወይም ጥምቀት በእነዚህ ቀናት ሲውሉ አይጾምም። ቀናቱ በኢትዮጵያ ኦርቶዶክስ ተዋሕዶ ቤተ ክርስቲያን ሥርዓት መሠረት ናቸው፤ የአጥቢያዎን ልማድ ይጠይቁ።",
  ],
  holidays: ["Holidays", "በዓላት"],
  filterHolidays: ["Filter holidays", "በዓላትን ይለዩ"],
  all: ["All", "ሁሉም"],
  publicShort: ["Public", "የሕዝብ በዓል"],
  publicTag: ["public", "የሕዝብ በዓል"],
  noneThisYear: ["None this year.", "በዚህ ዓመት የለም።"],
  estimatedDate: ["Estimated date", "ግምታዊ ቀን"],
  holidaysNote: [
    "≈ marks estimated dates. Islamic holidays are fixed each year by moon sighting and may move by a day; Irreecha is set by the Abba Gadaa councils. Monthly saints' days follow the list published by ethiopianorthodox.org.",
    "≈ ግምታዊ ቀንን ያመለክታል። የእስልምና በዓላት በየዓመቱ በጨረቃ መታየት ይወሰናሉ፤ በአንድ ቀን ሊለያዩ ይችላሉ። ኢሬቻ በአባ ገዳዎች ይወሰናል። ወርኃዊ በዓላት ethiopianorthodox.org ባወጣው ዝርዝር መሠረት ናቸው።",
  ],
  // footer
  footWorks: ["Free, works offline, no ads or tracking.", "ነጻ ነው፤ ያለ ኢንተርኔት ይሠራል፤ ማስታወቂያና መከታተያ የለውም።"],
  privacy: ["Privacy", "ግላዊነት"],
  source: ["Source", "ምንጭ"],
  // iOS install
  iosTitle: ["Add to your Home Screen", "ወደ መነሻ ገጽዎ ያክሉ"],
  iosStep1: ["Tap the Share button in Safari's toolbar.", "በSafari መሣሪያ አሞሌ ላይ የ«Share» ቁልፉን ይንኩ።"],
  iosStep2: ["Scroll down and choose Add to Home Screen.", "ወደ ታች ወርደው «Add to Home Screen»ን ይምረጡ።"],
  iosStep3: ["Tap Add. The calendar opens like an app and works offline.", "«Add»ን ይንኩ። ቀን መቁጠሪያው እንደ መተግበሪያ ይከፈታል፤ ያለ ኢንተርኔትም ይሠራል።"],
  gotIt: ["Got it", "እሺ"],
  // phase 3
  share: ["Share", "አጋራ"],
  shareReadings: ["Share the readings", "ንባባቱን አጋራ"],
  copied: ["Copied — paste it anywhere", "ተቀድቷል — የትም መለጠፍ ይችላሉ"],
  shareApp: ["Share Zemen Calendar", "ዘመን ቀን መቁጠሪያን አጋራ"],
  shareDay: ["Share this day", "ይህን ቀን አጋራ"],
  copyLink: ["Copy", "ቅዳ"],
  moreApps: ["More", "ሌሎች"],
  appBlurb: ["Zemen Calendar — the Ethiopian calendar with holidays, fasts and saints' days. Free, and works offline.", "ዘመን ቀን መቁጠሪያ — የኢትዮጵያ ቀን መቁጠሪያ ከበዓላት፣ ከአጽዋማትና ከወርኃዊ በዓላት ጋር። ነጻ ነው፤ ያለ ኢንተርኔትም ይሠራል።"],
  readingsOf: ["Readings for", "የዕለቱ ንባባት፦"],
  searchFeasts: ["Find a feast or holiday…", "በዓል ይፈልጉ…"],
  addToCalendar: ["Add to my calendar", "ወደ ስልኬ ቀን መቁጠሪያ ጨምር"],
  addToCalendarHint: ["Downloads the year's fasts and the holidays shown, with a reminder the evening before, for Google, Apple or Outlook calendars.", "የዓመቱን አጽዋማትና የሚታዩትን በዓላት ከዋዜማው ማስታወሻ ጋር ለGoogle፣ Apple ወይም Outlook ቀን መቁጠሪያ ያወርዳል።"],
  thisMonth: ["This month", "በዚህ ወር"],
};

let lang = "en";
export function setLang(l) { lang = l === "am" ? "am" : "en"; }
/** The UI label for key in the current language. */
export function t(key) {
  const v = T[key];
  if (!v) return key;
  return lang === "am" ? v[1] : v[0];
}

/** Gregorian month names, for Amharic mode. */
export const GREG_MONTHS_AM = ["ጃንዩወሪ", "ፌብሩወሪ", "ማርች", "ኤፕሪል", "ሜይ", "ጁን", "ጁላይ", "ኦገስት", "ሴፕቴምበር", "ኦክቶበር", "ኖቬምበር", "ዲሴምበር"];

/** Fill every [data-i18n] (text) and [data-i18n-aria] (aria-label/title) element. */
export function applyStatic(root = document) {
  for (const el of root.querySelectorAll("[data-i18n]")) el.textContent = t(el.dataset.i18n);
  for (const el of root.querySelectorAll("[data-i18n-placeholder]")) el.setAttribute("placeholder", t(el.dataset.i18nPlaceholder));
  for (const el of root.querySelectorAll("[data-i18n-aria]")) {
    const v = t(el.dataset.i18nAria);
    el.setAttribute("aria-label", v);
    if (el.hasAttribute("title")) el.setAttribute("title", v);
  }
}
