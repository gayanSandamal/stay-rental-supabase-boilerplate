/**
 * Sinhala (සිංහල) website copy.
 *
 * ⚠️ DRAFT — have a native speaker review it before promoting Sinhala widely.
 * `enableSinhalaLanguage` in Back Office → Settings hides the picker and the
 * switcher and puts every visitor back on English, with no deploy.
 *
 * Editing rules:
 * 1. Keep every `<tag>…</tag>` pair (the styled span) — move it wherever the
 *    Sinhala word order needs it, but never drop or rename it.
 * 2. "Free of charge" is නොමිලේ. Never translate toward "cheap/affordable"
 *    (ලාභ / අඩු මිල) — see the positioning note in CLAUDE.md.
 * 3. Place names in search placeholders stay in English letters: listing
 *    search matches Latin-script names, so the hint teaches what works.
 * 4. Product names stay as they are: Easy Rent, WhatsApp.
 */

import type { Catalogue } from './en';

export const si: Catalogue = {
  // ── Language picker / switcher ──────────────────────────────────────────
  'language.label': 'භාෂාව',
  'language.pickerTitle': 'ඔබේ භාෂාව තෝරන්න',
  'language.pickerHint': 'මෙය ඕනෑම වේලාවක මෙනුවෙන් හෝ පිටුවේ පහළින් වෙනස් කළ හැක.',
  'language.changed': 'භාෂාව සිංහලට වෙනස් විය',
  'language.switchTo': 'සිංහලට මාරු වන්න',

  // ── Header ──────────────────────────────────────────────────────────────
  'nav.home': 'මුල් පිටුව',
  'nav.browse': 'දැන්වීම් බලන්න',
  'nav.areas': 'ප්‍රදේශ',
  'nav.list': 'දේපළ පළ කරන්න',
  'nav.howToUse': 'භාවිත කරන ආකාරය',
  'header.tagline': 'ශ්‍රී ලංකාවේ කුලී නිවාස',
  'header.searchLabel': 'කුලී නිවාස සොයන්න',
  'header.searchPlaceholder': 'Nugegoda, Kandy, Colombo 5…',
  'header.closeSearch': 'සෙවුම වසන්න',
  'header.openMenu': 'මෙනුව විවෘත කරන්න',
  'header.closeMenu': 'මෙනුව වසන්න',
  'user.dashboard': 'පාලන පුවරුව',
  'user.signOut': 'ඉවත් වන්න',

  // ── Free-of-charge copy ─────────────────────────────────────────────────
  'free.badge': '100% නොමිලේ',
  'free.badgePaid': 'නොමිලේ පළ කරන්න',
  'free.promise': 'දැන්වීම් ගාස්තු නැත, කොමිස් නැත, මාසික ගාස්තු නැත.',
  'free.promisePaid':
    'දැන්වීම් පළ කිරීම නොමිලේ සහ අසීමිතයි. අමතර ප්‍රචාරයක් අවශ්‍ය නම් පමණක් ගෙවන්න.',
  'free.totally': 'සම්පූර්ණයෙන්ම, 100% නොමිලේ',

  // ── Homepage hero ───────────────────────────────────────────────────────
  'hero.card.everyListing': 'සෑම දැන්වීමකම',
  'hero.card.contactsVerified': 'දුරකථන අංක තහවුරු කර ඇත',
  'hero.card.rentersLandlords': 'කුලීකරුවන්ට සහ අයිතිකරුවන්ට',
  'hero.card.free': '100% නොමිලේ',
  'hero.card.foundingLandlords': 'ආරම්භක අයිතිකරුවන්',
  'hero.card.freeToList': 'නොමිලේ පළ කරන්න',
  'hero.card.acrossSriLanka': 'ශ්‍රී ලංකාව පුරා',
  'hero.card.directContact': 'සෘජු සම්බන්ධතා',
  'hero.card.phoneWhatsApp': 'දුරකථනය සහ WhatsApp',
  'hero.card.avgResponse': 'සාමාන්‍ය ප්‍රතිචාර කාලය',
  'hero.card.under24h': 'පැය 24කට අඩු',
  'hero.badge.launching': 'ශ්‍රී ලංකාවේ තහවුරු කළ කුලී නිවාස වේදිකාව — දැන් ආරම්භ වේ',
  'hero.badge.number1': 'ශ්‍රී ලංකාවේ අංක 1 තහවුරු කළ කුලී නිවාස වේදිකාව',
  'hero.title.line1': 'ඔබට ගැළපෙනම කුලී නිවස',
  'hero.title.line2': 'ශ්‍රී ලංකාව පුරා සොයාගන්න',
  'hero.subtitle':
    'කුලී නිවාස සොයන්න, බලන්න සහ අයිතිකරුවන් අමතන්න — <free>සම්පූර්ණයෙන්ම නොමිලේ</free>. මධ්‍ය හා දිගු කාලීන කුලී සඳහා, අයිතිකරුගෙන්ම ලැබෙන <verified>තහවුරු කළ</verified> දුරකථන අංක.',
  'hero.searchPlaceholder': 'නගරය හෝ ප්‍රදේශය (උදා: Nugegoda)',
  'hero.search': 'සොයන්න',
  'hero.browseAll': 'සියලු දැන්වීම් බලන්න',
  'hero.listFree': 'ඔබේ දේපළ පළ කරන්න — නොමිලේ',
  'hero.list': 'ඔබේ දේපළ පළ කරන්න',
  'hero.howItWorks': 'ක්‍රියා කරන ආකාරය',

  // ── Footer ──────────────────────────────────────────────────────────────
  'footer.cta.titleRenter': 'ඔබට ගැළපෙන <gold>නිවස සොයාගැනීමට සූදානම්ද?</gold>',
  'footer.cta.titleLandlord': 'ඔබේ <gold>ඊළඟ කුලීකරු සොයාගැනීමට සූදානම්ද?</gold>',
  'footer.cta.foundingLandlord.free':
    'ආරම්භක අයිතිකරුවෙකු ලෙස පළ කරන්න — සම්පූර්ණයෙන්ම, 100% නොමිලේ. කුලීකරුවන් ඔබට සෘජුවම දුරකථනයෙන් හෝ WhatsApp මඟින් සම්බන්ධ වේ.',
  'footer.cta.foundingLandlord.paid':
    'ආරම්භක අයිතිකරුවෙකු ලෙස පළ කරන්න — නොමිලේ සහ අසීමිතව. කුලීකරුවන් ඔබට සෘජුවම දුරකථනයෙන් හෝ WhatsApp මඟින් සම්බන්ධ වේ.',
  'footer.cta.foundingRenter.free':
    'අපි දුරකථන අංක තහවුරු කර දැන්වීම් පරීක්ෂා කරන අතර, පරීක්ෂා කළ දේ සෑම දැන්වීමකම ඔබට පෙන්වයි. දැන්වීම් බැලීම සහ අයිතිකරුවන් ඇමතීම 100% නොමිලේ.',
  'footer.cta.foundingRenter.paid':
    'අපි දුරකථන අංක තහවුරු කර දැන්වීම් පරීක්ෂා කරන අතර, පරීක්ෂා කළ දේ සෑම දැන්වීමකම ඔබට පෙන්වයි.',
  'footer.cta.landlord.free':
    'ඔබේ දැන්වීම් එකම තැනකින් කළමනාකරණය කර, සුදුසු කුලීකරුවන්ට ඔබව සෘජුවම සම්බන්ධ කරගැනීමට ඉඩ දෙන්න — 100% නොමිලේ.',
  'footer.cta.landlord.paid':
    'ඔබේ දැන්වීම් එකම තැනකින් කළමනාකරණය කර, සුදුසු කුලීකරුවන්ට ඔබව සෘජුවම සම්බන්ධ කරගැනීමට ඉඩ දෙන්න.',
  'footer.cta.renter.free':
    'පරීක්ෂා කළ මධ්‍ය හා දිගු කාලීන කුලී නිවාස සොයාගෙන අයිතිකරු සමඟ සෘජුවම කටයුතු කරන්න — 100% නොමිලේ.',
  'footer.cta.renter.paid':
    'පරීක්ෂා කළ මධ්‍ය හා දිගු කාලීන කුලී නිවාස සොයාගෙන අයිතිකරු සමඟ සෘජුවම කටයුතු කරන්න.',
  'footer.brand.free':
    'මධ්‍ය හා දිගු කාලීන කුලී නිවාස සඳහා ශ්‍රී ලංකාවේ 100% නොමිලේ වේදිකාව. අයිතිකරු සමඟ සෘජුවම කටයුතු කරන්න.',
  'footer.brand.paid':
    'මධ්‍ය හා දිගු කාලීන කුලී නිවාස සඳහා ශ්‍රී ලංකාවේ වේදිකාව. නොමිලේ පළ කරන්න. අයිතිකරු සමඟ සෘජුවම කටයුතු කරන්න.',
  'footer.contactsVerified': 'දුරකථන අංක තහවුරු කර ඇත',
  'footer.group.renters': 'කුලීකරුවන්',
  'footer.group.landlords': 'අයිතිකරුවන්',
  'footer.group.company': 'අප ගැන',
  'footer.group.areas': 'ප්‍රදේශ අනුව කුලී නිවාස',
  'footer.link.apartments': 'මහල් නිවාස',
  'footer.link.houses': 'නිවාස',
  'footer.link.rooms': 'කාමර',
  'footer.link.landlordLogin': 'අයිතිකරු පිවිසුම',
  'footer.link.manageListings': 'දැන්වීම් කළමනාකරණය',
  'footer.link.myDashboard': 'මගේ පුවරුව',
  'footer.link.signIn': 'පිවිසෙන්න',
  'footer.link.createAccount': 'ගිණුමක් සාදන්න',
  'footer.link.allAreas': 'සියලු ප්‍රදේශ',
  'footer.rights': 'සියලු හිමිකම් ඇවිරිණි.',
  'footer.privacy': 'රහස්‍යතා ප්‍රතිපත්තිය',
  'footer.terms': 'සේවා කොන්දේසි',
  'footer.safety': 'ආරක්ෂිතව කුලියට ගැනීම',
};
