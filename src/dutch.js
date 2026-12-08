// Dutch linguistics & interactive learning modules:
//  1. Smart de/het gender rule hints
//  2. Verb conjugation trainer (Presens, Imperfectum, Perfectum, separable & irregular verbs)
//  3. Word order (Woordvolgorde) sentence builder exercises
//  4. False friends & confusable Dutch traps (Valse Vrienden)

const LANGUAGES = new Set([
  'nederlands', 'engels', 'duits', 'frans', 'spaans', 'italiaans', 'arabisch', 'turks',
  'russisch', 'chinees', 'japans', 'pools', 'portugees', 'zweeds', 'grieks',
]);

function getDeHetRuleHint(word, article) {
  if (!word || !article) return null;
  const w = String(word).trim().toLowerCase();
  if (article === 'het, de') {
    return 'Both "het" and "de" are accepted in standard Dutch for this noun.';
  }
  if (article === 'het') {
    if (/(?:etje|tje|pje|kje|je)$/.test(w) && w.length > 3) {
      return 'Rule: Diminutives ending in -je / -tje / -pje / -etje are ALWAYS "het".';
    }
    if (LANGUAGES.has(w)) {
      return 'Rule: Names of languages are always "het" (het Nederlands, het Engels).';
    }
    if (/(?:isme|ment|sel|um)$/.test(w)) {
      return 'Rule: Nouns ending in -isme, -ment, -sel, or -um are almost always "het".';
    }
    if (/^(?:ge|be|ver|ont)[a-zà-ÿ]{2,}$/.test(w) && !/(?:ing|heid|teit|tie)$/.test(w)) {
      return 'Rule: Two-syllable nouns with prefix ge-, be-, ver-, or ont- are usually "het".';
    }
    return null;
  }
  if (article === 'de') {
    if (/(?:heid|ing|tie|sie|teit|uur|theek|nis|schap|ij)$/.test(w)) {
      return 'Rule: Nouns ending in -heid, -ing, -tie, -teit, -ij, -theek, or -nis are "de".';
    }
    if (/(?:er|aar|ist|ent|ant|eur)$/.test(w) && w.length > 4) {
      return 'Rule: People, professions, and agents (-er, -aar, -ist, -ent) are "de".';
    }
    return null;
  }
  return null;
}

const VERBS = [
  { inf: 'zijn', en: 'to be', level: 'A1', type: 'irregular', ik: 'ben', jij: 'bent', wij: 'zijn', impSg: 'was', impPl: 'waren', aux: 'zijn', pp: 'geweest', tip: 'Core irregular verb. Uses "zijn" in the perfect tense: ik ben geweest.' },
  { inf: 'hebben', en: 'to have', level: 'A1', type: 'irregular', ik: 'heb', jij: 'hebt', wij: 'hebben', impSg: 'had', impPl: 'hadden', aux: 'hebben', pp: 'gehad', tip: 'Core irregular verb: ik heb gehad.' },
  { inf: 'gaan', en: 'to go', level: 'A1', type: 'irregular', ik: 'ga', jij: 'gaat', wij: 'gaan', impSg: 'ging', impPl: 'gingen', aux: 'zijn', pp: 'gegaan', tip: 'Motion verb with destination → uses "zijn": ik ben gegaan.' },
  { inf: 'komen', en: 'to come', level: 'A1', type: 'irregular', ik: 'kom', jij: 'komt', wij: 'komen', impSg: 'kwam', impPl: 'kwamen', aux: 'zijn', pp: 'gekomen', tip: 'Motion verb → uses "zijn": hij is gekomen.' },
  { inf: 'doen', en: 'to do', level: 'A1', type: 'irregular', ik: 'doe', jij: 'doet', wij: 'doen', impSg: 'deed', impPl: 'deden', aux: 'hebben', pp: 'gedaan', tip: 'Short infinitive; past participle is "gedaan".' },
  { inf: 'zien', en: 'to see', level: 'A1', type: 'irregular', ik: 'zie', jij: 'ziet', wij: 'zien', impSg: 'zag', impPl: 'zagen', aux: 'hebben', pp: 'gezien', tip: 'Vowel change in imperfectum: zag / zagen.' },
  { inf: 'nemen', en: 'to take', level: 'A1', type: 'irregular', ik: 'neem', jij: 'neemt', wij: 'nemen', impSg: 'nam', impPl: 'namen', aux: 'hebben', pp: 'genomen', tip: 'Strong verb: neem – nam – genomen.' },
  { inf: 'geven', en: 'to give', level: 'A1', type: 'irregular', ik: 'geef', jij: 'geeft', wij: 'geven', impSg: 'gaf', impPl: 'gaven', aux: 'hebben', pp: 'gegeven', tip: 'Final v → f in stem (geef); gaf / gaven.' },
  { inf: 'spreken', en: 'to speak', level: 'A1', type: 'irregular', ik: 'spreek', jij: 'spreekt', wij: 'spreken', impSg: 'sprak', impPl: 'spraken', aux: 'hebben', pp: 'gesproken', tip: 'Strong verb: spreek – sprak – gesproken.' },
  { inf: 'schrijven', en: 'to write', level: 'A1', type: 'irregular', ik: 'schrijf', jij: 'schrijft', wij: 'schrijven', impSg: 'schreef', impPl: 'schreven', aux: 'hebben', pp: 'geschreven', tip: 'ij → ee in imperfectum & perfectum: schreef – geschreven.' },
  { inf: 'lezen', en: 'to read', level: 'A1', type: 'irregular', ik: 'lees', jij: 'leest', wij: 'lezen', impSg: 'las', impPl: 'lazen', aux: 'hebben', pp: 'gelezen', tip: 'z → s in stem (lees); las / lazen.' },
  { inf: 'eten', en: 'to eat', level: 'A1', type: 'irregular', ik: 'eet', jij: 'eet', wij: 'eten', impSg: 'at', impPl: 'aten', aux: 'hebben', pp: 'gegeten', tip: 'Watch the double ge-: "gegeten" (not geëten).' },
  { inf: 'drinken', en: 'to drink', level: 'A1', type: 'irregular', ik: 'drink', jij: 'drinkt', wij: 'drinken', impSg: 'dronk', impPl: 'dronken', aux: 'hebben', pp: 'gedronken', tip: 'Strong verb: drink – dronk – gedronken.' },
  { inf: 'blijven', en: 'to stay', level: 'A1', type: 'irregular', ik: 'blijf', jij: 'blijft', wij: 'blijven', impSg: 'bleef', impPl: 'bleven', aux: 'zijn', pp: 'gebleven', tip: 'Uses "zijn" in perfect tense: ik ben thuis gebleven.' },
  { inf: 'vinden', en: 'to find / think', level: 'A1', type: 'irregular', ik: 'vind', jij: 'vindt', wij: 'vinden', impSg: 'vond', impPl: 'vonden', aux: 'hebben', pp: 'gevonden', tip: 'Stem ends in -d, so jij/hij adds -t: "jij vindt" (but "vind jij?").' },
  { inf: 'werken', en: 'to work', level: 'A1', type: 'regular', ik: 'werk', jij: 'werkt', wij: 'werken', impSg: 'werkte', impPl: 'werkten', aux: 'hebben', pp: 'gewerkt', tip: 'Regular verb: stem "werk" ends in k (\'t kofschip) → -te / -t (werkte, gewerkt).' },
  { inf: 'wonen', en: 'to live / reside', level: 'A1', type: 'regular', ik: 'woon', jij: 'woont', wij: 'wonen', impSg: 'woonde', impPl: 'woonden', aux: 'hebben', pp: 'gewoond', tip: 'Regular verb: stem "woon" ends in n (not in \'t kofschip) → -de / -d (woonde, gewoond).' },
  { inf: 'kopen', en: 'to buy', level: 'A1', type: 'irregular', ik: 'koop', jij: 'koopt', wij: 'kopen', impSg: 'kocht', impPl: 'kochten', aux: 'hebben', pp: 'gekocht', tip: 'Irregular past: kocht / gekocht.' },
  { inf: 'denken', en: 'to think', level: 'A1', type: 'irregular', ik: 'denk', jij: 'denkt', wij: 'denken', impSg: 'dacht', impPl: 'dachten', aux: 'hebben', pp: 'gedacht', tip: 'Irregular past: dacht / gedacht.' },
  { inf: 'weten', en: 'to know (a fact)', level: 'A2', type: 'irregular', ik: 'weet', jij: 'weet', wij: 'weten', impSg: 'wist', impPl: 'wisten', aux: 'hebben', pp: 'geweten', tip: 'Use "weten" for facts, "kennen" for people/places.' },
  { inf: 'kunnen', en: 'can / to be able to', level: 'A1', type: 'modal', ik: 'kan', jij: 'kunt', wij: 'kunnen', impSg: 'kon', impPl: 'konden', aux: 'hebben', pp: 'gekund', tip: 'Modal verb: jij kunt / jij kan; sends the second verb to the end.' },
  { inf: 'moeten', en: 'must / have to', level: 'A1', type: 'modal', ik: 'moet', jij: 'moet', wij: 'moeten', impSg: 'moest', impPl: 'moesten', aux: 'hebben', pp: 'gemoeten', tip: 'Modal verb: no extra -t in jij/hij moet.' },
  { inf: 'willen', en: 'to want', level: 'A1', type: 'modal', ik: 'wil', jij: 'wilt', wij: 'willen', impSg: 'wilde', impPl: 'wilden', aux: 'hebben', pp: 'gewild', tip: 'Modal verb: hij wil (never "hij wilt"!).' },
  { inf: 'lopen', en: 'to walk', level: 'A1', type: 'irregular', ik: 'loop', jij: 'loopt', wij: 'lopen', impSg: 'liep', impPl: 'liepen', aux: 'hebben', pp: 'gelopen', tip: 'Uses "hebben" for activity (ik heb gelopen), "zijn" with destination (ik ben naar huis gelopen).' },
  { inf: 'vergeten', en: 'to forget', level: 'A2', type: 'irregular', ik: 'vergeet', jij: 'vergeet', wij: 'vergeten', impSg: 'vergat', impPl: 'vergaten', aux: 'zijn', pp: 'vergeten', tip: 'Inseparable prefix ver- → NO ge- in past participle ("vergeten", never "gevergeten").' },
  { inf: 'begrijpen', en: 'to understand', level: 'A2', type: 'irregular', ik: 'begrijp', jij: 'begrijpt', wij: 'begrijpen', impSg: 'begreep', impPl: 'begrepen', aux: 'hebben', pp: 'begrepen', tip: 'Inseparable prefix be- → NO ge- in past participle ("begrepen").' },
  { inf: 'afspreken', en: 'to arrange to meet', level: 'A1', type: 'separable', ik: 'spreek af', jij: 'spreekt af', wij: 'spreken af', impSg: 'sprak af', impPl: 'spraken af', aux: 'hebben', pp: 'afgesproken', tip: 'Separable verb: prefix "af" splits to the end (ik spreek af) and ge- goes in the middle (af-ge-sproken).' },
  { inf: 'opbellen', en: 'to call (phone)', level: 'A2', type: 'separable', ik: 'bel op', jij: 'belt op', wij: 'bellen op', impSg: 'belde op', impPl: 'belden op', aux: 'hebben', pp: 'opgebeld', tip: 'Separable regular verb: ik bel op, ik heb opgebeld.' },
  { inf: 'opstaan', en: 'to get up', level: 'A2', type: 'separable', ik: 'sta op', jij: 'staat op', wij: 'staan op', impSg: 'stond op', impPl: 'stonden op', aux: 'zijn', pp: 'opgestaan', tip: 'Separable + uses "zijn": ik ben vroeg opgestaan.' },
  { inf: 'meenemen', en: 'to take along', level: 'A2', type: 'separable', ik: 'neem mee', jij: 'neemt mee', wij: 'nemen mee', impSg: 'nam mee', impPl: 'namen mee', aux: 'hebben', pp: 'meegenomen', tip: 'Separable verb: ik neem een jas mee / ik heb een jas meegenomen.' },
  { inf: 'uitnodigen', en: 'to invite', level: 'A2', type: 'separable', ik: 'nodig uit', jij: 'nodigt uit', wij: 'nodigen uit', impSg: 'nodigde uit', impPl: 'nodigden uit', aux: 'hebben', pp: 'uitgenodigd', tip: 'Separable verb: ik nodig je uit / ik heb je uitgenodigd.' },
  { inf: 'aantrekken', en: 'to put on (clothes)', level: 'A2', type: 'separable', ik: 'trek aan', jij: 'trekt aan', wij: 'trekken aan', impSg: 'trok aan', impPl: 'trokken aan', aux: 'hebben', pp: 'aangetrokken', tip: 'Separable strong verb: ik trek mijn jas aan / aangetrokken.' },
];

const SENTENCES = [
  { id: 's1', level: 'A1', rule: 'V2 Rule (Main Clause)', en: 'I live in Amsterdam.', tokens: ['Ik', 'woon', 'in', 'Amsterdam.'], tip: 'In a Dutch main clause, the conjugated verb is always in position 2.' },
  { id: 's2', level: 'A1', rule: 'Inversion (Time First)', en: 'Tomorrow I am going to the market.', tokens: ['Morgen', 'ga', 'ik', 'naar', 'de', 'markt.'], tip: 'When a sentence starts with time ("Morgen"), the verb stays 2nd and the subject ("ik") moves after it!' },
  { id: 's3', level: 'A1', rule: 'Modal Verb', en: 'We have to work tomorrow.', tokens: ['Wij', 'moeten', 'morgen', 'werken.'], tip: 'With modal verbs (moeten, kunnen, willen), the infinitive ("werken") goes to the very end.' },
  { id: 's4', level: 'A1', rule: 'Separable Verb', en: 'I am calling my mother tonight.', tokens: ['Ik', 'bel', 'vanavond', 'mijn', 'moeder', 'op.'], tip: 'Separable verbs split in main clauses: "bel" in position 2, "op" at the end.' },
  { id: 's5', level: 'A1', rule: 'Yes/No Question', en: 'Do you speak Dutch?', tokens: ['Spreek', 'jij', 'Nederlands?'], tip: 'In yes/no questions, the verb comes first — and "jij" after the verb drops the -t!' },
  { id: 's6', level: 'A2', rule: 'Perfect Tense (hebben)', en: 'Yesterday I bought a new coat.', tokens: ['Gisteren', 'heb', 'ik', 'een', 'nieuwe', 'jas', 'gekocht.'], tip: 'Inversion ("Gisteren heb ik") + past participle ("gekocht") at the end.' },
  { id: 's7', level: 'A2', rule: 'Perfect Tense (zijn)', en: 'She went to the station by train.', tokens: ['Zij', 'is', 'met', 'de', 'trein', 'naar', 'het', 'station', 'gegaan.'], tip: 'Motion with destination uses "zijn" (is ... gegaan).' },
  { id: 's8', level: 'A2', rule: 'Subordinate Clause (omdat)', en: 'I am staying home because I am sick.', tokens: ['Ik', 'blijf', 'thuis', 'omdat', 'ik', 'ziek', 'ben.'], tip: 'After "omdat" (because), ALL verbs move to the end of the clause ("...ziek ben").' },
  { id: 's9', level: 'A2', rule: 'Subordinate Clause (dat)', en: 'I think that Dutch is fun.', tokens: ['Ik', 'vind', 'dat', 'Nederlands', 'leuk', 'is.'], tip: 'After "dat", the conjugated verb ("is") goes to the end.' },
  { id: 's10', level: 'A2', rule: 'Time – Manner – Place', en: 'He cycles to work quickly every day.', tokens: ['Hij', 'fietst', 'elke', 'dag', 'snel', 'naar', 'zijn', 'werk.'], tip: 'Dutch prefers Time ("elke dag") → Manner ("snel") → Place ("naar zijn werk").' },
  { id: 's11', level: 'B1', rule: 'Subclause First → Inversion', en: 'When it rains, I take the bus.', tokens: ['Als', 'het', 'regent,', 'neem', 'ik', 'de', 'bus.'], tip: 'If a sentence starts with a subclause ("Als het regent,"), the main clause immediately begins with the verb ("neem ik")!' },
  { id: 's12', level: 'B1', rule: 'Er + Indefinite Subject', en: 'There is a book on the table.', tokens: ['Er', 'ligt', 'een', 'boek', 'op', 'de', 'tafel.'], tip: 'Dutch uses positional verbs ("ligt" = lies flat) with "Er" for indefinite subjects.' },
  { id: 's13', level: 'B1', rule: 'Separable Verb + Modal', en: 'You have to fill in this form.', tokens: ['Je', 'moet', 'dit', 'formulier', 'invullen.'], tip: 'When a separable verb is an infinitive at the end, it stays together ("invullen")!' },
  { id: 's14', level: 'B1', rule: 'Om ... te + Infinitive', en: 'I am learning Dutch to live here.', tokens: ['Ik', 'leer', 'Nederlands', 'om', 'hier', 'te', 'wonen.'], tip: '"In order to" translates as "om ... te + infinitive" at the end.' },
];

const CONFUSABLES = [
  { term: 'wie vs. waar', level: 'A1', trap: 'Looks like English "where" / "who" swapped!', truth: '"wie" = WHO · "waar" = WHERE (just remember: "waar" rhymes with "where").', ex: 'Wie is dat? Waar woon je?' },
  { term: 'slim', level: 'A1', trap: 'Does NOT mean thin/slender!', truth: '"slim" = smart / clever. (Thin is "slank" or "dun".)', ex: 'Wat een slim idee!' },
  { term: 'bellen', level: 'A1', trap: 'Not just ringing a bell.', truth: '"bellen" = to call on the phone.', ex: 'Ik bel je vanavond even op.' },
  { term: 'winkel', level: 'A1', trap: 'Not a wrinkle!', truth: '"de winkel" = shop / store.', ex: 'De winkel is tot zes uur open.' },
  { term: 'kennen vs. weten', level: 'A2', trap: 'Both translate to "to know".', truth: '"kennen" = to be familiar with (a person, city, book). "weten" = to know a fact.', ex: 'Ik ken Amsterdam, maar ik weet de weg niet.' },
  { term: 'eng', level: 'A2', trap: 'Not "English"!', truth: '"eng" = scary / creepy.', ex: 'Wat een enge film!' },
  { term: 'map', level: 'A1', trap: 'Not a geographic map!', truth: '"de map" = folder / binder. (A map is "de kaart".)', ex: 'Doe het papier in je map.' },
  { term: 'stof', level: 'A2', trap: 'Not "stuff"!', truth: '"het stof" = dust · "de stof" = fabric / study material.', ex: 'Er ligt veel stof op de kast.' },
  { term: 'even', level: 'A1', trap: 'Not "even" (like "even he").', truth: '"even" = briefly, just a moment (softens requests!).', ex: 'Kun je even helpen?' },
  { term: 'hoor', level: 'A2', trap: 'Not "hear" at the end of a sentence.', truth: 'Modal particle adding warmth or reassurance ("you know", "don\'t worry").', ex: 'Geen probleem, hoor!' },
  { term: 'als vs. toen', level: 'A2', trap: 'Both mean "when".', truth: '"toen" = single completed event in the PAST. "als" = present, future, or repeated past.', ex: 'Toen ik jong was, woonde ik in Utrecht.' },
  { term: 'lekker', level: 'A1', trap: 'Not only for food!', truth: 'Means tasty, cozy, nice, or pleasant (weather, sleep, music, walk).', ex: 'Slaap lekker! Het is lekker weer.' },
];

module.exports = {
  getDeHetRuleHint,
  VERBS,
  SENTENCES,
  CONFUSABLES,
};
