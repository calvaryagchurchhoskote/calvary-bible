'use strict';
/* Calvary Bible — Calvary AG Church, Hoskote
   English + Kannada + Telugu + Tamil Bible PWA. Scripture fetched at
   runtime from the Free Use Bible API (bible.helloao.org): ENGWEBP
   (World English Bible), kan_irv (Kannada IRV 2019), tel_irv
   (Telugu IRV 2019) and tam_irv (Tamil IRV). */

var API_BASE = 'https://bible.helloao.org/api';

/* Believer registration API (Google Apps Script web app).
   After deploying backend/Code.gs, paste the Web app URL between the quotes.
   Example: var REGISTER_API_URL = 'https://script.google.com/macros/s/XXXX/exec';
   Leave empty until deployed: app then shows "Registration opening soon". */
var REGISTER_API_URL = 'https://script.google.com/macros/s/AKfycbxl5gXd2sZ4FlDCZU6xlXcBd-jeD15ZXbgD6sauWXw0dfSIR3em-1hlafC5v8zRdd8NdA/exec';

var TRANSLATIONS = { en: 'ENGWEBP', kn: 'kan_irv', te: 'tel_irv', ta: 'tam_irv' };
var LANG_ORDER = ['en', 'kn', 'te', 'ta'];
var LANG_INFO = {
  en: { name: 'English', native: 'English', speech: 'en-IN', chapterWord: 'chapter' },
  kn: { name: 'Kannada', native: 'ಕನ್ನಡ', speech: 'kn-IN', chapterWord: 'ಅಧ್ಯಾಯ' },
  te: { name: 'Telugu', native: 'తెలుగు', speech: 'te-IN', chapterWord: 'అధ్యాయం' },
  ta: { name: 'Tamil', native: 'தமிழ்', speech: 'ta-IN', chapterWord: 'அதிகாரம்' }
};
/* Language modes: pairs with English, all four, or a single language.
   Legacy prefs value 'both' means English + Kannada. */
var LANG_MODES = {
  'en-kn': ['en', 'kn'], 'en-te': ['en', 'te'], 'en-ta': ['en', 'ta'],
  'all': ['en', 'kn', 'te', 'ta'],
  'en': ['en'], 'kn': ['kn'], 'te': ['te'], 'ta': ['ta']
};
function normalizeLangMode(mode) {
  if (mode === 'both') return 'en-kn';
  return LANG_MODES[mode] ? mode : 'en-kn';
}
function selectedLangs() { return LANG_MODES[normalizeLangMode(state.lang)].slice(); }
/* First non-English selected language (for book-name labels); kn default. */
function secondaryLang() {
  var langs = selectedLangs().filter(function (l) { return l !== 'en'; });
  return langs.length ? langs[0] : 'kn';
}

/* id, English, Kannada, Telugu, Tamil, chapters, testament, aliases */
var BOOKS = [
  ['GEN','Genesis','ಆದಿಕಾಂಡ','ఆదికాండం','ஆதியாகமம்',50,'OT',['gen','aadikaanda','adikanda','aadikaandam','aathiyaagamam']],
  ['EXO','Exodus','ವಿಮೋಚನಕಾಂಡ','నిర్గమకాండం','யாத்திராகமம்',40,'OT',['ex','exod','vimochanakanda','nirgamakaandam','yaathiraagamam']],
  ['LEV','Leviticus','ಯಾಜಕಕಾಂಡ','లేవీకాండం','லேவியராகமம்',27,'OT',['lev','yajakakanda']],
  ['NUM','Numbers','ಅರಣ್ಯಕಾಂಡ','సంఖ్యాకాండం','எண்ணாகமம்',36,'OT',['num','aranyakanda']],
  ['DEU','Deuteronomy','ಧರ್ಮೋಪದೇಶಕಾಂಡ','ద్వితీయోపదేశ కాండము','உபாகமம்',34,'OT',['deut','deu','dharmopadeshakanda']],
  ['JOS','Joshua','ಯೆಹೋಶುವ','యెహోషువా','யோசுவா',24,'OT',['josh','jos','yehoshua','yehoshuv']],
  ['JDG','Judges','ನ್ಯಾಯಸ್ಥಾಪಕರು','న్యాయాధిపతులు','நியாயாதிபதிகள்',21,'OT',['judg','jdg','nyayasthapakaru']],
  ['RUT','Ruth','ರೂತಳು','రూతు','ரூத்',4,'OT',['rut','roothalu','ruthalu']],
  ['1SA','1 Samuel','1 ಸಮುವೇಲ','1 సమూయేలు','1 சாமுவேல்',31,'OT',['1 sam','1samuel','samuvel']],
  ['2SA','2 Samuel','2 ಸಮುವೇಲ','2 సమూయేలు','2 சாமுவேல்',24,'OT',['2 sam','2samuel']],
  ['1KI','1 Kings','1 ಅರಸುಗಳು','1 రాజులు','1 இராஜாக்கள்',22,'OT',['1 kgs','1kings','arasugalu']],
  ['2KI','2 Kings','2 ಅರಸುಗಳು','2 రాజులు','2 இராஜாக்கள்',25,'OT',['2 kgs','2kings']],
  ['1CH','1 Chronicles','1 ಪೂರ್ವಕಾಲವೃತ್ತಾಂತ','1 దినవృత్తాంతాలు','1 நாளாகமம்',29,'OT',['1 chron','1chronicles','poorvakaalavruttanta']],
  ['2CH','2 Chronicles','2 ಪೂರ್ವಕಾಲವೃತ್ತಾಂತ','2 దినవృత్తాంతాలు','2 நாளாகமம்',36,'OT',['2 chron','2chronicles']],
  ['EZR','Ezra','ಎಜ್ರ','ఎజ్రా','எஸ்றா',10,'OT',['ezr','ejra']],
  ['NEH','Nehemiah','ನೆಹೆಮೀಯ','నెహెమ్యా','நெகேமியா',13,'OT',['neh','nehemeeya']],
  ['EST','Esther','ಎಸ್ತೇರಳು','ఎస్తేరు','எஸ்தர்',10,'OT',['est','estheralu','esther']],
  ['JOB','Job','ಯೋಬ','యోబు','யோபு',42,'OT',['yob','yoba']],
  ['PSA','Psalms','ಕೀರ್ತನೆಗಳು','కీర్తనలు','சங்கீதங்கள்',150,'OT',['psalm','ps','psa','keerthanegalu','kirthanegalu','sankeerthane','keerthanalu','sangeethangal','sangitham']],
  ['PRO','Proverbs','ಜ್ಞಾನೋಕ್ತಿಗಳು','సామెతలు','நீதிமொழிகள்',31,'OT',['prov','pro','jnanoktigalu','gnanoktigalu']],
  ['ECC','Ecclesiastes','ಪ್ರಸಂಗಿ','ప్రసంగి','பிரசங்கி',12,'OT',['eccl','ecc','prasangi']],
  ['SNG','Song of Solomon','ಪರಮಗೀತ','పరమ గీతము','உன்னதப்பாட்டு',8,'OT',['song','canticles','paramageeta','song of songs','paramageethamu','unnathapaattu']],
  ['ISA','Isaiah','ಯೆಶಾಯ','యెషయా','ஏசாயா',66,'OT',['isa','yesai','yesaya','yeshaya','eshaya','yeshayaa','esaayaa']],
  ['JER','Jeremiah','ಯೆರೆಮೀಯ','యిర్మీయా','எரேமியா',52,'OT',['jer','yeremeeya','yeremiya']],
  ['LAM','Lamentations','ಪ್ರಲಾಪಗಳು','విలాప వాక్యములు','புலம்பல்கள்',5,'OT',['lam','pralapagalu']],
  ['EZK','Ezekiel','ಯೆಹೆಜ್ಕೇಲ','యెహెజ్కేలు','எசேக்கியேல்',48,'OT',['ezek','ezk','yehejkela','yehezkel']],
  ['DAN','Daniel','ದಾನಿಯೇಲ','దానియేలు','தானியேல்',12,'OT',['dan','daaneeyela','daniyela']],
  ['HOS','Hosea','ಹೋಶೇಯ','హోషేయ','ஓசியா',14,'OT',['hos','hosheya']],
  ['JOL','Joel','ಯೋವೇಲ','యోవేలు','யோவேல்',3,'OT',['yovel','yovela']],
  ['AMO','Amos','ಆಮೋಸ','ఆమోసు','ஆமோஸ்',9,'OT',['aamosa','amosa']],
  ['OBA','Obadiah','ಓಬದ್ಯ','ఓబద్యా','ஒபதியா',1,'OT',['obad','oba','obadya']],
  ['JON','Jonah','ಯೋನ','యోనా','யோனா',4,'OT',['yona','yonah']],
  ['MIC','Micah','ಮೀಕ','మీకా','மீகா',7,'OT',['mic','meeka']],
  ['NAM','Nahum','ನಹೂಮ','నహూము','நாகூம்',3,'OT',['nah','nam','nahooma']],
  ['HAB','Habakkuk','ಹಬಕ್ಕೂಕ','హబక్కూకు','ஆபகூக்',3,'OT',['hab','habakkooka']],
  ['ZEP','Zephaniah','ಚೆಫನ್ಯ','జెఫన్యా','செப்பனியா',3,'OT',['zeph','zep','chephanya']],
  ['HAG','Haggai','ಹಗ್ಗಾಯ','హగ్గయి','ஆகாய்',2,'OT',['hag','haggaya']],
  ['ZEC','Zechariah','ಜೆಕರ್ಯ','జెకర్యా','சகரியா',14,'OT',['zech','zec','jekarya']],
  ['MAL','Malachi','ಮಲಾಕಿ','మలాకీ','மல்கியா',4,'OT',['mal','malaaki']],
  ['MAT','Matthew','ಮತ್ತಾಯ','మత్తయి','மத்தேயு',28,'NT',['matt','mat','mattaya','matthaya','matthayi','matthey','matthai']],
  ['MRK','Mark','ಮಾರ್ಕ','మార్కు','மாற்கு',16,'NT',['mk','mrk','marka','maarku','marku']],
  ['LUK','Luke','ಲೂಕ','లూకా','லூக்கா',24,'NT',['lk','luk','luka','looka','looka','lukka','luukkaa']],
  ['JHN','John','ಯೋಹಾನ','యోహాను','யோவான்',21,'NT',['jn','jhn','yohana','yohanan','johana','yohanu','yovaan','yohan']],
  ['ACT','Acts','ಅಪೊಸ್ತಲರ ಕೃತ್ಯಗಳು','అపోస్తలుల కార్యములు','அப்போஸ்தலருடைய நடபடிகள்',28,'NT',['acts of the apostles','apostalara krutyagalu','krutyagalu','apostalula kaaryamulu','nadapadigal']],
  ['ROM','Romans','ರೋಮಾಪುರದವರಿಗೆ','రోమీయులకు','ரோமர்',16,'NT',['rom','romapuradavarige','romeeyulaku','romar']],
  ['1CO','1 Corinthians','1 ಕೊರಿಂಥದವರಿಗೆ','1 కొరింతీయులకు','1 கொரிந்தியர்',16,'NT',['1 cor','1corinthians','korinthadavarige']],
  ['2CO','2 Corinthians','2 ಕೊರಿಂಥದವರಿಗೆ','2 కొరింతీయులకు','2 கொரிந்தியர்',13,'NT',['2 cor','2corinthians']],
  ['GAL','Galatians','ಗಲಾತ್ಯದವರಿಗೆ','గలతీయులకు','கலாத்தியர்',6,'NT',['gal','galatyadavarige']],
  ['EPH','Ephesians','ಎಫೆಸದವರಿಗೆ','ఎఫెసీయులకు','எபேசியர்',6,'NT',['eph','ephesadavarige','efesadavarige']],
  ['PHP','Philippians','ಫಿಲಿಪ್ಪಿಯವರಿಗೆ','ఫిలిప్పీయులకు','பிலிப்பியர்',4,'NT',['phil','php','philippiyavarige']],
  ['COL','Colossians','ಕೊಲೊಸ್ಸೆಯವರಿಗೆ','కొలస్సయులకు','கொலோசெயர்',4,'NT',['col','kolosseyavarige']],
  ['1TH','1 Thessalonians','1 ಥೆಸಲೋನೀಕದವರಿಗೆ','1 తెస్సలోనీకయులకు','1 தெசலோனிக்கேயர்',5,'NT',['1 thess','1thessalonians','thesaloneekadavarige']],
  ['2TH','2 Thessalonians','2 ಥೆಸಲೋನೀಕದವರಿಗೆ','2 తెస్సలోనీకయులకు','2 தெசலோனிக்கேயர்',3,'NT',['2 thess','2thessalonians']],
  ['1TI','1 Timothy','1 ತಿಮೊಥೆಯನಿಗೆ','1 తిమోతికి','1 தீமோத்தேயு',6,'NT',['1 tim','1timothy','timotheyanige']],
  ['2TI','2 Timothy','2 ತಿಮೊಥೆಯನಿಗೆ','2 తిమోతికి','2 தீமோத்தேயு',4,'NT',['2 tim','2timothy']],
  ['TIT','Titus','ತೀತನಿಗೆ','తీతుకు','தீத்து',3,'NT',['tit','teetanige']],
  ['PHM','Philemon','ಫಿಲೆಮೋನನಿಗೆ','ఫిలేమోనుకు','பிலேமோன்',1,'NT',['philem','phm','philemonanige']],
  ['HEB','Hebrews','ಇಬ್ರಿಯರಿಗೆ','హెబ్రీయులకు','எபிரெயர்',13,'NT',['heb','ibriyarige']],
  ['JAS','James','ಯಾಕೋಬನು','యాకోబు','யாக்கோபு',5,'NT',['jas','yakobanu','jakob']],
  ['1PE','1 Peter','1 ಪೇತ್ರನು','1 పేతురు','1 பேதுரு',5,'NT',['1 pet','1peter','petranu']],
  ['2PE','2 Peter','2 ಪೇತ್ರನು','2 పేతురు','2 பேதுரு',3,'NT',['2 pet','2peter']],
  ['1JN','1 John','1 ಯೋಹಾನನು','1 యోహాను','1 யோவான்',5,'NT',['1 jn','1john','yohananu']],
  ['2JN','2 John','2 ಯೋಹಾನನು','2 యోహాను','2 யோவான்',1,'NT',['2 jn','2john']],
  ['3JN','3 John','3 ಯೋಹಾನನು','3 యోహాను','3 யோவான்',1,'NT',['3 jn','3john']],
  ['JUD','Jude','ಯೂದನು','యూదా','யூதா',1,'NT',['yoodanu','judah']],
  ['REV','Revelation','ಪ್ರಕಟನೆ','ప్రకటన','வெளிப்படுத்தின விசேஷம்',22,'NT',['rev','prakatane','revelations','prakatana','velippaduthina visesham']]
].map(function (b) {
  return { id: b[0], en: b[1], kn: b[2], te: b[3], ta: b[4], chapters: b[5], testament: b[6], aliases: b[7] };
});

var BOOK_BY_ID = {};
BOOKS.forEach(function (b) { BOOK_BY_ID[b.id] = b; });

/* ---------- reference parser ---------- */

var EN_NUMBERS = {
  zero:0, one:1, two:2, three:3, four:4, five:5, six:6, seven:7, eight:8,
  nine:9, ten:10, eleven:11, twelve:12, thirteen:13, fourteen:14, fifteen:15,
  sixteen:16, seventeen:17, eighteen:18, nineteen:19, twenty:20, thirty:30,
  forty:40, fifty:50, sixty:60, seventy:70, eighty:80, ninety:90
};
var KN_NUMBERS = {
  'ಸೊನ್ನೆ':0,'ಒಂದು':1,'ಎರಡು':2,'ಮೂರು':3,'ನಾಲ್ಕು':4,'ಐದು':5,'ಆರು':6,'ಏಳು':7,'ಎಂಟು':8,'ಒಂಬತ್ತು':9,
  'ಹತ್ತು':10,'ಹನ್ನೊಂದು':11,'ಹನ್ನೆರಡು':12,'ಹದಿಮೂರು':13,'ಹದಿನಾಲ್ಕು':14,'ಹದಿನೈದು':15,'ಹದಿನಾರು':16,
  'ಹದಿನೇಳು':17,'ಹದಿನೆಂಟು':18,'ಹತ್ತೊಂಬತ್ತು':19,'ಇಪ್ಪತ್ತು':20,'ಇಪ್ಪತ್ತೊಂದು':21,'ಇಪ್ಪತ್ತೆರಡು':22,
  'ಇಪ್ಪತ್ತಮೂರು':23,'ಇಪ್ಪತ್ತನಾಲ್ಕು':24,'ಇಪ್ಪತ್ತೈದು':25,'ಇಪ್ಪತ್ತಾರು':26,'ಇಪ್ಪತ್ತೇಳು':27,'ಇಪ್ಪತ್ತೆಂಟು':28,
  'ಇಪ್ಪತ್ತೊಂಬತ್ತು':29,'ಮೂವತ್ತು':30,'ನಲವತ್ತು':40,'ಐವತ್ತು':50,'ಅರವತ್ತು':60,'ಎಪ್ಪತ್ತು':70,'ಎಂಬತ್ತು':80,'ತೊಂಬತ್ತು':90
};
var KN_DIGITS = '೦೧೨೩೪೫೬೭೮೯';
var TE_NUMBERS = {
  'సున్నా':0,'ఒకటి':1,'రెండు':2,'మూడు':3,'నాలుగు':4,'ఐదు':5,'ఆరు':6,'ఏడు':7,'ఎనిమిది':8,'తొమ్మిది':9,
  'పది':10,'పదకొండు':11,'పన్నెండు':12,'పదమూడు':13,'పద్నాలుగు':14,'పదిహేను':15,'పదహారు':16,
  'పదిహేడు':17,'పద్దెనిమిది':18,'పంతొమ్మిది':19,'ఇరవై':20,'ముప్పై':30,'నలభై':40,'యాభై':50,
  'అరవై':60,'డెబ్బై':70,'ఎనభై':80,'తొంభై':90
};
var TA_NUMBERS = {
  'பூஜ்ஜியம்':0,'ஒன்று':1,'இரண்டு':2,'மூன்று':3,'நான்கு':4,'ஐந்து':5,'ஆறு':6,'ஏழு':7,'எட்டு':8,'ஒன்பது':9,
  'பத்து':10,'பதினொன்று':11,'பன்னிரண்டு':12,'பதிமூன்று':13,'பதினான்கு':14,'பதினைந்து':15,'பதினாறு':16,
  'பதினேழு':17,'பதினெட்டு':18,'பத்தொன்பது':19,'இருபது':20,'முப்பது':30,'நாற்பது':40,'ஐம்பது':50,
  'அறுபது':60,'எழுபது':70,'எண்பது':80,'தொண்ணூறு':90
};

function normalizeText(s) {
  s = String(s || '');
  s = s.replace(/[೦-೯]/g, function (d) { return String(KN_DIGITS.indexOf(d)); });
  s = s.replace(/[౦-౯]/g, function (d) { return String('౦౧౨౩౪౫౬౭౮౯'.indexOf(d)); });
  s = s.replace(/[௦-௯]/g, function (d) { return String('௦௧௨௩௪௫௬௭௮௯'.indexOf(d)); });
  s = s.toLowerCase();
  s = s.replace(/[’']/g, '');
  s = s.replace(/[:\/.,;|_-]+/g, ' ');
  s = s.replace(/\s+/g, ' ').trim();
  return s;
}

/* Parse a run of number tokens (digits / English / Kannada words) into
   a list of numbers, e.g. ["one","hundred","nineteen"] -> [119],
   ["ten","eleven"] -> [10,11], ["19","10"] -> [19,10]. */
function parseNumberTokens(tokens) {
  var numbers = [], current = null, lastScale = 0;
  function flush() { if (current !== null) { numbers.push(current); current = null; lastScale = 0; } }
  for (var i = 0; i < tokens.length; i++) {
    var t = tokens[i];
    if (/^\d+$/.test(t)) { flush(); numbers.push(parseInt(t, 10)); continue; }
    if (t === 'hundred' || t === 'ನೂರು' || t === 'వంద' || t === 'நூறு') {
      if (current === null) current = 100;
      else if (lastScale < 100) current = current * 100;
      else { flush(); current = 100; }
      lastScale = 100; continue;
    }
    var val = null;
    if (Object.prototype.hasOwnProperty.call(EN_NUMBERS, t)) val = EN_NUMBERS[t];
    else if (Object.prototype.hasOwnProperty.call(KN_NUMBERS, t)) val = KN_NUMBERS[t];
    else if (Object.prototype.hasOwnProperty.call(TE_NUMBERS, t)) val = TE_NUMBERS[t];
    else if (Object.prototype.hasOwnProperty.call(TA_NUMBERS, t)) val = TA_NUMBERS[t];
    if (val === null) { flush(); continue; }
    var scale = val >= 20 ? 10 : 1;
    if (current === null) { current = val; lastScale = scale; }
    else if (scale < lastScale || lastScale === 100) { current += val; lastScale = scale; }
    else { flush(); current = val; lastScale = scale; }
  }
  flush();
  return numbers;
}

/* All searchable names for a book, as normalized token arrays. */
function bookNameForms(book) {
  var forms = [book.en, book.kn, book.te, book.ta, book.id].concat(book.aliases);
  /* also names without a leading number, e.g. "ಯೋಹಾನನು", "యోహాను", "யோவான்" */
  ['en', 'kn', 'te', 'ta'].forEach(function (l) {
    forms.push(book[l].replace(/^\d+\s+/, ''));
  });
  return forms.map(normalizeText).filter(Boolean);
}

var BOOK_FORMS = BOOKS.map(function (book) {
  return { book: book, forms: bookNameForms(book) };
});

/* Parse "Luke 19:10", "Luka 19/10", "ಲೂಕ 19:10",
   "John chapter 10 verse 11", "ಯೋಹಾನ ಅಧ್ಯಾಯ ಹತ್ತು ವಚನ ಹನ್ನೊಂದು",
   "1 John 1:9", "Psalm 119:105", "Genesis 1" (chapter only).
   Returns {bookId, chapter, verse|null} or null. */
function parseReference(input) {
  var text = normalizeText(input);
  if (!text) return null;

  /* Split off an explicit verse part: "... verse 11" / "... ವಚನ ಹನ್ನೊಂದು" */
  var versePart = null;
  var verseMatch = text.match(/^(.*?)\s+(?:verse|verses|v|ವಚನ|ವಾಕ್ಯ|వచనం|వాక్యం|வசனம்)\s+(.+)$/);
  if (verseMatch) { text = verseMatch[1]; versePart = verseMatch[2]; }
  /* Drop chapter filler words */
  text = text.replace(/\b(chapter|chap|ch)\b/g, ' ').replace(/ಅಧ್ಯಾಯ/g, ' ').replace(/అధ్యాయం/g, ' ').replace(/அதிகாரம்/g, ' ');
  text = text.replace(/\s+/g, ' ').trim();

  /* Longest book-name match at the start of the text. */
  var best = null;
  BOOK_FORMS.forEach(function (entry) {
    entry.forms.forEach(function (form) {
      if (text === form || text.indexOf(form + ' ') === 0) {
        if (!best || form.length > best.form.length) best = { book: entry.book, form: form };
      }
    });
  });
  if (!best) return null;

  var rest = text.slice(best.form.length).trim();
  var numbers = rest ? parseNumberTokens(rest.split(' ')) : [];
  var verse = null;
  if (versePart !== null) {
    var vNums = parseNumberTokens(versePart.split(' '));
    if (vNums.length) verse = vNums[0];
  }

  var chapter;
  if (numbers.length >= 2) {
    chapter = numbers[0];
    if (verse === null) verse = numbers[1];
  } else if (numbers.length === 1) {
    if (best.book.chapters === 1 && verse === null && numbers[0] > 1) {
      /* Single-chapter book: "Jude 5" means Jude 1:5 */
      chapter = 1; verse = numbers[0];
    } else {
      chapter = numbers[0];
    }
  } else {
    chapter = 1;
  }

  if (!chapter || chapter < 1 || chapter > best.book.chapters) return null;
  if (verse !== null && (verse < 1 || verse > 300)) return null;
  return { bookId: best.book.id, chapter: chapter, verse: verse };
}

/* ---------- app state ---------- */

var state = {
  bookId: 'GEN', chapter: 1, verse: null,
  lang: 'en-kn', fontStep: 0, voiceGender: 'auto', voiceEngine: 'phone',
  festivalTheme: 'auto', festivalPreview: null, verses: [], headings: {}
};

function $(id) { return document.getElementById(id); }

function lsGet(key, fallback) {
  try { var v = localStorage.getItem(key); return v === null ? fallback : JSON.parse(v); }
  catch (e) { return fallback; }
}
function lsSet(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); return true; }
  catch (e) { return false; /* storage full/blocked */ }
}

function savePrefs() {
  lsSet('calvary-bible-prefs', {
    bookId: state.bookId, chapter: state.chapter, verse: state.verse,
    lang: state.lang, fontStep: state.fontStep, voiceGender: state.voiceGender, voiceEngine: state.voiceEngine,
    festivalTheme: state.festivalTheme
  });
}


/* ---------- festival themes (v26, background effects v27) ----------
   Auto by device local date; base maroon/gold/cream outside festivals.
   Christmas Dec 1-26, New Year Dec 27-Jan 2, Palm Sunday (Easter-7),
   Good Friday (Easter-2, Fri-Sat), Easter (Sun to +7), Pentecost
   (Easter+49, Sat-Mon). Settings: Auto/Off persisted; preview is
   session-only so reopening the app always returns to Auto. */
var FESTIVALS = {
  christmas: { id: 'christmas', icon: '🎄', nameEn: 'Christmas', nameKn: 'ಕ್ರಿಸ್ಮಸ್',
    greetingEn: 'Merry Christmas!', greetingKn: 'ಕ್ರಿಸ್ಮಸ್ ಶುಭಾಶಯಗಳು!',
    themeColor: '#0b2e1a', bookId: 'LUK', chapter: 2, verse: 11,
    refEn: 'Luke 2:11', refKn: 'ಲೂಕ 2:11',
    en: 'For there is born to you today, in David\u2019s city, a Savior, who is Christ the Lord.',
    kn: 'ಇಂದು ದಾವೀದನ ಪಟ್ಟಣದಲ್ಲಿ ನಿಮಗಾಗಿ ರಕ್ಷಕನು ಹುಟ್ಟಿದ್ದಾನೆ; ಆತನೇ ಕ್ರಿಸ್ತನಾದ ಕರ್ತನು.' },
  newyear: { id: 'newyear', icon: '🎆', nameEn: 'New Year', nameKn: 'ಹೊಸ ವರ್ಷ',
    greetingEn: 'Happy New Year!', greetingKn: 'ಹೊಸ ವರ್ಷದ ಶುಭಾಶಯಗಳು!',
    themeColor: '#2b1c05', bookId: 'JER', chapter: 29, verse: 11,
    refEn: 'Jeremiah 29:11', refKn: 'ಯೆರೆಮೀಯ 29:11',
    en: 'For I know the thoughts that I think toward you, says the LORD, thoughts of peace, and not of evil, to give you hope and a future.',
    kn: 'ನಿಮ್ಮ ಬಗ್ಗೆ ನಾನು ಮಾಡಿರುವ ಯೋಚನೆಗಳು ನನಗೆ ತಿಳಿದಿವೆ; ಅವು ಕೇಡಿಗಲ್ಲ, ಶಾಂತಿಗಾಗಿ; ನಿಮಗೆ ನಿರೀಕ್ಷೆಯುಳ್ಳ ಭವಿಷ್ಯವನ್ನು ಕೊಡುವುದಕ್ಕಾಗಿವೆ ಎಂದು ಯೆಹೋವನು ಹೇಳುತ್ತಾನೆ.' },
  palmsunday: { id: 'palmsunday', icon: '🌿', nameEn: 'Palm Sunday', nameKn: 'ಖರ್ಜೂರ ಭಾನುವಾರ',
    greetingEn: 'Hosanna!', greetingKn: 'ಹೋಸನ್ನಾ!',
    themeColor: '#17351d', bookId: 'JHN', chapter: 12, verse: 13,
    refEn: 'John 12:13', refKn: 'ಯೋಹಾನ 12:13',
    en: 'Hosanna! Blessed is he who comes in the name of the Lord, the King of Israel!',
    kn: 'ಹೋಸನ್ನಾ! ಕರ್ತನ ಹೆಸರಿನಲ್ಲಿ ಬರುವವನು ಧನ್ಯನು, ಇಸ್ರಾಯೇಲಿನ ಅರಸನು!' },
  goodfriday: { id: 'goodfriday', icon: '✝', nameEn: 'Good Friday', nameKn: 'ಶುಭ ಶುಕ್ರವಾರ',
    greetingEn: 'By His wounds we are healed', greetingKn: 'ಆತನ ಗಾಯಗಳಿಂದ ನಮಗೆ ಸ್ವಸ್ಥತೆ',
    themeColor: '#120608', bookId: 'ISA', chapter: 53, verse: 5,
    refEn: 'Isaiah 53:5', refKn: 'ಯೆಶಾಯ 53:5',
    en: 'But he was pierced for our transgressions. He was crushed for our iniquities. The punishment that brought our peace was on him; and by his wounds we are healed.',
    kn: 'ಆತನು ನಮ್ಮ ದ್ರೋಹಗಳಿಗಾಗಿ ಗಾಯಗೊಂಡನು, ನಮ್ಮ ಅಧರ್ಮಗಳಿಗಾಗಿ ಜಜ್ಜಲ್ಪಟ್ಟನು; ನಮಗೆ ಶಾಂತಿಯನ್ನು ತರುವ ಶಿಕ್ಷೆಯು ಆತನ ಮೇಲೆ ಬಿತ್ತು, ಆತನ ಗಾಯಗಳಿಂದ ನಮಗೆ ಸ್ವಸ್ಥತೆ ಆಯಿತು.' },
  easter: { id: 'easter', icon: '🌅', nameEn: 'Easter — Resurrection', nameKn: 'ಈಸ್ಟರ್ — ಪುನರುತ್ಥಾನ',
    greetingEn: 'He is risen! Happy Easter!', greetingKn: 'ಆತನು ಎದ್ದಿದ್ದಾನೆ! ಈಸ್ಟರ್ ಶುಭಾಶಯಗಳು!',
    themeColor: '#4a3206', bookId: 'MAT', chapter: 28, verse: 6,
    refEn: 'Matthew 28:6', refKn: 'ಮತ್ತಾಯ 28:6',
    en: 'He is not here, for he has risen, just like he said. Come, see the place where the Lord was lying.',
    kn: 'ಆತನು ಇಲ್ಲಿಲ್ಲ; ತಾನು ಹೇಳಿದಂತೆಯೇ ಎದ್ದಿದ್ದಾನೆ. ಬಂದು ಕರ್ತನು ಮಲಗಿದ್ದ ಸ್ಥಳವನ್ನು ನೋಡಿರಿ.' },
  pentecost: { id: 'pentecost', icon: '🔥', nameEn: 'Pentecost', nameKn: 'ಪೆಂತೆಕೋಸ್ತ್',
    greetingEn: 'Filled with the Holy Spirit', greetingKn: 'ಪವಿತ್ರಾತ್ಮನಿಂದ ತುಂಬಲ್ಪಟ್ಟವರು',
    themeColor: '#571a06', bookId: 'ACT', chapter: 2, verse: 4,
    refEn: 'Acts 2:4', refKn: 'ಅಪೊಸ್ತಲರ ಕೃತ್ಯಗಳು 2:4',
    en: 'They were all filled with the Holy Spirit, and began to speak with other languages, as the Spirit gave them the ability to speak.',
    kn: 'ಅವರೆಲ್ಲರೂ ಪವಿತ್ರಾತ್ಮನಿಂದ ತುಂಬಲ್ಪಟ್ಟು, ಆತ್ಮನು ಕೊಟ್ಟಂತೆ ಬೇರೆ ಬೇರೆ ಭಾಷೆಗಳಲ್ಲಿ ಮಾತನಾಡಲು ಪ್ರಾರಂಭಿಸಿದರು.' }
};

/* Anonymous Gregorian Computus: Easter Sunday for a year (local date). */
function easterSunday(year) {
  var a = year % 19, b = Math.floor(year / 100), c = year % 100;
  var d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25);
  var g = Math.floor((b - f + 1) / 3);
  var h = (19 * a + b - d - g + 15) % 30;
  var i = Math.floor(c / 4), k = c % 4;
  var l = (32 + 2 * e + 2 * i - h - k) % 7;
  var m = Math.floor((a + 11 * h + 22 * l) / 451);
  var month = Math.floor((h + l - 7 * m + 114) / 31); /* 3=Mar, 4=Apr */
  var day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(year, month - 1, day);
}
function festivalDay(date) { return new Date(date.getFullYear(), date.getMonth(), date.getDate()); }
function addFestivalDays(date, n) { var d = festivalDay(date); d.setDate(d.getDate() + n); return d; }
/* Periods whose main day falls in `year` (New Year main day = Jan 1). */
function festivalPeriods(year) {
  var easter = easterSunday(year);
  function period(id, start, end, main) {
    return { id: id, festival: FESTIVALS[id], start: festivalDay(start),
             end: festivalDay(end), mainDate: festivalDay(main) };
  }
  return [
    period('newyear', new Date(year - 1, 11, 27), new Date(year, 0, 2), new Date(year, 0, 1)),
    period('palmsunday', addFestivalDays(easter, -7), addFestivalDays(easter, -7), addFestivalDays(easter, -7)),
    period('goodfriday', addFestivalDays(easter, -2), addFestivalDays(easter, -1), addFestivalDays(easter, -2)),
    period('easter', easter, addFestivalDays(easter, 7), easter),
    period('pentecost', addFestivalDays(easter, 48), addFestivalDays(easter, 50), addFestivalDays(easter, 49)),
    period('christmas', new Date(year, 11, 1), new Date(year, 11, 26), new Date(year, 11, 25))
  ];
}
function detectFestival(date) {
  var today = festivalDay(date || new Date());
  var years = [today.getFullYear() - 1, today.getFullYear(), today.getFullYear() + 1];
  for (var yi = 0; yi < years.length; yi++) {
    var periods = festivalPeriods(years[yi]);
    for (var pi = 0; pi < periods.length; pi++) {
      if (today >= periods[pi].start && today <= periods[pi].end) return periods[pi];
    }
  }
  return null;
}
function nextFestival(date) {
  var today = festivalDay(date || new Date());
  var best = null;
  [today.getFullYear(), today.getFullYear() + 1].forEach(function (year) {
    festivalPeriods(year).forEach(function (per) {
      if (per.mainDate >= today && (!best || per.mainDate < best.mainDate)) best = per;
    });
  });
  if (!best) return null;
  return { id: best.id, festival: best.festival, mainDate: best.mainDate,
           start: best.start, end: best.end,
           days: Math.round((best.mainDate - today) / 86400000) };
}
function currentFestival() {
  if (state.festivalPreview && FESTIVALS[state.festivalPreview]) {
    return { id: state.festivalPreview, festival: FESTIVALS[state.festivalPreview], preview: true };
  }
  if (state.festivalTheme === 'off') return null;
  return detectFestival(new Date());
}

/* ----- festival background effects (v27) -----
   Christmas: gentle falling snow. New Year: crackers/fireworks bursts.
   One fixed canvas behind app content (see .festival-fx), pointer-events
   none, capped particles, paused when the tab is hidden, and fully off
   for prefers-reduced-motion. Previewing Christmas/New Year in Settings
   runs the same effect; Off / normal / other festivals stop and clear it. */
var festivalFx = { mode: null, raf: 0, particles: [], rockets: [],
                   canvas: null, ctx: null, w: 0, h: 0,
                   lastTs: 0, nextLaunch: 0, listenersOn: false };
function festivalFxMode(festivalId) {
  if (festivalId === 'christmas') return 'snow';
  if (festivalId === 'newyear') return 'fireworks';
  return null;
}
function festivalFxReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
function festivalFxState() {
  return { mode: festivalFx.mode, running: !!festivalFx.raf,
           particles: festivalFx.particles.length,
           rockets: festivalFx.rockets.length };
}
function festivalFxResize() {
  var fx = festivalFx;
  if (!fx.canvas || typeof window === 'undefined') return;
  var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  fx.w = window.innerWidth || 360; fx.h = window.innerHeight || 640;
  fx.canvas.width = Math.round(fx.w * dpr);
  fx.canvas.height = Math.round(fx.h * dpr);
  if (fx.ctx) fx.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
function festivalFxSnowFlake(anywhere) {
  var fx = festivalFx;
  return { x: Math.random() * fx.w,
           y: anywhere ? Math.random() * fx.h : -6,
           r: 0.8 + Math.random() * 2.1,
           speed: 22 + Math.random() * 48,          /* px per second */
           sway: 8 + Math.random() * 22,
           phase: Math.random() * Math.PI * 2,
           alpha: 0.35 + Math.random() * 0.55 };
}
function festivalFxInitSnow() {
  var fx = festivalFx;
  var count = Math.min(80, Math.max(35, Math.round(fx.w * fx.h / 16000)));
  fx.particles = [];
  for (var i = 0; i < count; i++) fx.particles.push(festivalFxSnowFlake(true));
}
var FESTIVAL_FX_COLORS = ['#ffd94d', '#ffb340', '#ff5a5a', '#ff7ac8',
                          '#7ae08a', '#6fc3ff', '#fff3cf'];
function festivalFxLaunch(now) {
  var fx = festivalFx;
  if (fx.rockets.length >= 3) return;
  fx.rockets.push({
    x: fx.w * (0.15 + Math.random() * 0.7), y: fx.h + 6,
    targetY: fx.h * (0.14 + Math.random() * 0.32),
    speed: fx.h * (0.55 + Math.random() * 0.25),
    color: FESTIVAL_FX_COLORS[Math.floor(Math.random() * FESTIVAL_FX_COLORS.length)]
  });
  fx.nextLaunch = now + 900 + Math.random() * 800;
}
function festivalFxExplode(rocket) {
  var fx = festivalFx;
  var count = 36 + Math.floor(Math.random() * 19);   /* 36-54 sparks */
  for (var i = 0; i < count && fx.particles.length < 220; i++) {
    var angle = (i / count) * Math.PI * 2 + Math.random() * 0.25;
    var velocity = 55 + Math.random() * 135;
    fx.particles.push({ x: rocket.x, y: rocket.y,
      vx: Math.cos(angle) * velocity, vy: Math.sin(angle) * velocity,
      life: 0, ttl: 0.9 + Math.random() * 0.8,
      r: 1.2 + Math.random() * 1.6,
      color: Math.random() < 0.25 ? '#fff3cf' : rocket.color });
  }
}
function festivalFxFrame(ts) {
  var fx = festivalFx;
  fx.raf = 0;
  if (!fx.mode || !fx.ctx) return;
  if (typeof document !== 'undefined' && document.hidden) return; /* paused */
  var dt = fx.lastTs ? Math.min((ts - fx.lastTs) / 1000, 0.05) : 0.016;
  fx.lastTs = ts;
  var ctx = fx.ctx, i, p;
  ctx.clearRect(0, 0, fx.w, fx.h);
  if (fx.mode === 'snow') {
    ctx.fillStyle = '#ffffff';
    for (i = 0; i < fx.particles.length; i++) {
      p = fx.particles[i];
      p.y += p.speed * dt; p.phase += dt * 1.4;
      var x = p.x + Math.sin(p.phase) * p.sway * 0.35;
      if (p.y > fx.h + 6) fx.particles[i] = p = festivalFxSnowFlake(false);
      ctx.globalAlpha = p.alpha;
      ctx.beginPath(); ctx.arc(x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  } else if (fx.mode === 'fireworks') {
    if (ts >= fx.nextLaunch) festivalFxLaunch(ts);
    for (i = fx.rockets.length - 1; i >= 0; i--) {
      var rocket = fx.rockets[i];
      rocket.y -= rocket.speed * dt;
      ctx.globalAlpha = 0.95; ctx.fillStyle = rocket.color;
      ctx.beginPath(); ctx.arc(rocket.x, rocket.y, 2.2, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 0.4;
      ctx.fillRect(rocket.x - 0.7, rocket.y + 3, 1.4, 12);   /* trail */
      if (rocket.y <= rocket.targetY) {
        fx.rockets.splice(i, 1); festivalFxExplode(rocket);
      }
    }
    for (i = fx.particles.length - 1; i >= 0; i--) {
      p = fx.particles[i]; p.life += dt;
      if (p.life >= p.ttl) { fx.particles.splice(i, 1); continue; }
      p.vy += 95 * dt;                       /* gravity */
      p.vx *= (1 - 0.9 * dt); p.vy *= (1 - 0.35 * dt);
      var px = p.x, py = p.y;
      p.x += p.vx * dt; p.y += p.vy * dt;
      ctx.globalAlpha = Math.max(0, 1 - p.life / p.ttl);
      ctx.strokeStyle = p.color; ctx.lineWidth = p.r; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(p.x, p.y); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  fx.raf = requestAnimationFrame(festivalFxFrame);
}
function festivalFxStartLoop() {
  var fx = festivalFx;
  if (!fx.mode || fx.raf || festivalFxReducedMotion()) return;
  if (typeof document !== 'undefined' && document.hidden) return;
  if (typeof requestAnimationFrame === 'undefined') return;
  fx.lastTs = 0;
  fx.raf = requestAnimationFrame(festivalFxFrame);
}
function stopFestivalFx() {
  var fx = festivalFx;
  if (fx.raf && typeof cancelAnimationFrame !== 'undefined') cancelAnimationFrame(fx.raf);
  fx.raf = 0; fx.mode = null; fx.particles = []; fx.rockets = [];
  if (fx.ctx) fx.ctx.clearRect(0, 0, fx.w, fx.h);
}
function syncFestivalFx(festivalId) {
  var fx = festivalFx;
  var mode = festivalFxMode(festivalId);
  if (typeof document === 'undefined') { fx.mode = mode; return mode; }
  if (!mode) { stopFestivalFx(); return null; }
  if (!fx.canvas) {
    fx.canvas = $('festivalFx');
    fx.ctx = fx.canvas && fx.canvas.getContext ? fx.canvas.getContext('2d') : null;
    if (!fx.ctx) { fx.mode = mode; return mode; }
    festivalFxResize();
  }
  if (!fx.listenersOn && typeof window !== 'undefined') {
    fx.listenersOn = true;
    window.addEventListener('resize', festivalFxResize);
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        if (fx.raf && typeof cancelAnimationFrame !== 'undefined') cancelAnimationFrame(fx.raf);
        fx.raf = 0; fx.lastTs = 0;
      } else festivalFxStartLoop();
    });
  }
  if (fx.mode !== mode) {
    stopFestivalFx(); fx.mode = mode;
    if (mode === 'snow') festivalFxInitSnow();
    else { festivalFxLaunch(0); festivalFxLaunch(0);
           fx.nextLaunch = (typeof performance !== 'undefined' ? performance.now() : 0) + 1300; }
  }
  festivalFxStartLoop();
  return mode;
}

function applyFestivalTheme() {
  var cur = currentFestival();
  if (typeof document === 'undefined' || !document.body) return cur;
  if (cur) document.body.setAttribute('data-festival', cur.id);
  else document.body.removeAttribute('data-festival');
  syncFestivalFx(cur ? cur.id : null);
  var meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', cur ? cur.festival.themeColor : '#5b1a24');
  var splashFest = $('splashFestival');
  if (splashFest) {
    splashFest.hidden = !cur;
    if (cur) splashFest.textContent = cur.festival.icon + ' ' + cur.festival.greetingEn +
      ' · ' + cur.festival.greetingKn;
  }
  var banner = $('festivalBanner');
  if (banner) {
    banner.hidden = !cur;
    if (cur) {
      var f = cur.festival;
      var count = '';
      if (cur.preview) count = '<p class="festival-count">Preview · Settings → Festival theme → Auto / Normal to return</p>';
      else if (cur.mainDate) {
        var days = Math.round((cur.mainDate - festivalDay(new Date())) / 86400000);
        if (days > 0) count = '<p class="festival-count">🗓️ ' + escHtml(f.nameEn) + ' in ' + days +
          (days === 1 ? ' day' : ' days') + ' · ' + cur.mainDate.toLocaleDateString('en-IN',
          { weekday: 'short', day: 'numeric', month: 'short' }) + '</p>';
        else if (days === 0) count = '<p class="festival-count">🗓️ Today · ಇಂದು</p>';
      }
      banner.innerHTML = '<h2>' + f.icon + ' ' + escHtml(f.greetingEn) + '</h2>' +
        '<p lang="kn">' + escHtml(f.greetingKn) + ' · ' + escHtml(f.nameKn) + '</p>' +
        '<p>' + escHtml(f.en) + '</p>' +
        '<p class="festival-verse-kn" lang="kn">' + escHtml(f.kn) + '</p>' +
        '<p class="festival-ref">' + escHtml(f.refEn) + ' · <span lang="kn">' + escHtml(f.refKn) + '</span></p>' +
        count +
        '<div class="card-actions"><button type="button" id="festivalOpenVerse">Open in Bible · ' +
        '<span lang="kn">ಬೈಬಲ್‌ನಲ್ಲಿ ತೆರೆಯಿರಿ</span></button></div>';
      var openBtn = $('festivalOpenVerse');
      if (openBtn) openBtn.addEventListener('click', function () {
        openRef(f.bookId, f.chapter, f.verse);
      });
    } else banner.innerHTML = '';
  }
  var sel = $('festivalThemeSelect');
  if (sel) sel.value = state.festivalTheme === 'off' ? 'off' : 'auto';
  document.querySelectorAll('[data-festival-preview]').forEach(function (btn) {
    btn.classList.toggle('is-active',
      (btn.getAttribute('data-festival-preview') || null) === state.festivalPreview);
  });
  return cur;
}
function setupFestivalTheme() {
  var sel = $('festivalThemeSelect');
  if (sel) sel.addEventListener('change', function () {
    state.festivalTheme = sel.value === 'off' ? 'off' : 'auto';
    state.festivalPreview = null;
    savePrefs(); applyFestivalTheme();
    toast(state.festivalTheme === 'off' ? 'Festival theme off' : 'Festival theme auto ✓');
  });
  document.querySelectorAll('[data-festival-preview]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      state.festivalPreview = btn.getAttribute('data-festival-preview') || null;
      applyFestivalTheme();
      toast(state.festivalPreview
        ? FESTIVALS[state.festivalPreview].icon + ' ' + FESTIVALS[state.festivalPreview].nameEn + ' preview'
        : 'Back to auto / normal theme');
    });
  });
  applyFestivalTheme();
}

/* ---------- chapter fetching + caching ---------- */

function chapterCacheKey(bookId, chapter) { return 'calvary-bible-ch-' + bookId + '-' + chapter; }

function readChapterCache(bookId, chapter) {
  var hit = lsGet(chapterCacheKey(bookId, chapter), null);
  return (hit && Array.isArray(hit.verses) && hit.verses.length) ? hit : null;
}

function writeChapterCache(bookId, chapter, data) {
  /* Merge with any cached copy so switching language pair does not
     lose languages fetched earlier (verse objects hold en/kn/te/ta). */
  var existing = readChapterCache(bookId, chapter);
  if (existing) {
    var byNum = {};
    existing.verses.forEach(function (v) { byNum[v.n] = v; });
    data.verses.forEach(function (v) {
      var old = byNum[v.n];
      if (old) {
        LANG_ORDER.forEach(function (l) { if (!v[l] && old[l]) v[l] = old[l]; });
      }
      byNum[v.n] = v;
    });
    data.verses = Object.keys(byNum).map(Number).sort(function (a, b) { return a - b; })
      .map(function (n) { return byNum[n]; });
    var mergedHeadings = existing.headings || {};
    Object.keys(data.headings || {}).forEach(function (k) { mergedHeadings[k] = data.headings[k]; });
    data.headings = mergedHeadings;
  }
  var saved = lsSet(chapterCacheKey(bookId, chapter), data);
  /* Keep at most ~60 casually-opened cached chapters. Chapters of books
     downloaded for offline reading are never pruned here. */
  try {
    var downloads = lsGet('calvaryBible.downloads', {});
    var keys = [];
    for (var i = 0; i < localStorage.length; i++) {
      var k = localStorage.key(i);
      if (k && k.indexOf('calvary-bible-ch-') === 0) {
        var bid = k.slice('calvary-bible-ch-'.length).split('-')[0];
        if (!downloads[bid]) keys.push(k);
      }
    }
    if (keys.length > 60) {
      keys.sort();
      keys.slice(0, keys.length - 60).forEach(function (k) { localStorage.removeItem(k); });
    }
  } catch (e) { /* ignore */ }
  return saved;
}

function fetchJson(url) {
  var controller = ('AbortController' in window) ? new AbortController() : null;
  var timer = controller ? setTimeout(function () { controller.abort(); }, 20000) : null;
  return fetch(url, controller ? { signal: controller.signal } : {})
    .then(function (res) {
      if (timer) clearTimeout(timer);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return res.json();
    })
    .catch(function (err) { if (timer) clearTimeout(timer); throw err; });
}

/* Extract {verseNumber: text} and headings from a .simple.json chapter. */
function extractChapter(json) {
  var verses = {}, headings = {};
  var content = (json && json.chapter && json.chapter.content) || [];
  var lastVerse = 0;
  content.forEach(function (item) {
    if (!item) return;
    if (item.type === 'verse' && typeof item.number === 'number') {
      verses[item.number] = String(item.text || '').trim();
      lastVerse = item.number;
    } else if ((item.type === 'heading' || item.type === 'hebrew_subtitle') && item.text) {
      headings[lastVerse + 1] = String(item.text).trim();
    }
  });
  return { verses: verses, headings: headings };
}

function loadChapter(bookId, chapter, langs) {
  langs = (langs && langs.length) ? langs : selectedLangs();
  var settle = function (p) {
    return p.then(function (v) { return { ok: true, value: v }; },
                  function (e) { return { ok: false, error: e }; });
  };
  var requests = langs.map(function (lang) {
    var url = API_BASE + '/' + TRANSLATIONS[lang] + '/' + bookId + '/' + chapter + '.simple.json';
    return settle(fetchJson(url));
  });
  return Promise.all(requests).then(function (results) {
    var dataByLang = {}, missing = [];
    langs.forEach(function (lang, i) {
      if (results[i].ok) dataByLang[lang] = extractChapter(results[i].value);
      else { dataByLang[lang] = { verses: {}, headings: {} }; missing.push(lang); }
    });
    if (missing.length === langs.length) throw new Error('network');
    var numbers = {};
    langs.forEach(function (lang) {
      Object.keys(dataByLang[lang].verses).forEach(function (n) { numbers[n] = true; });
    });
    var verses = Object.keys(numbers).map(Number).sort(function (a, b) { return a - b; })
      .map(function (n) {
        var v = { n: n, en: '', kn: '', te: '', ta: '' };
        langs.forEach(function (lang) { v[lang] = dataByLang[lang].verses[n] || ''; });
        return v;
      });
    if (!verses.length) throw new Error('empty');
    /* Headings: prefer a non-English selected language, English fallback. */
    var headings = {};
    langs.slice().reverse().forEach(function (lang) {
      Object.keys(dataByLang[lang].headings).forEach(function (k) {
        headings[k] = dataByLang[lang].headings[k];
      });
    });
    return { verses: verses, headings: headings, missing: missing, fromCache: false };
  });
}

/* ---------- rendering ---------- */

var toastTimer = null;
function toast(message) {
  var el = $('toast');
  el.textContent = message;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(function () { el.hidden = true; }, 2600);
}

function book() { return BOOK_BY_ID[state.bookId]; }

function updateHeader() {
  var b = book();
  $('bookBtnText').textContent = selectedLangs().map(function (l) { return b[l]; }).join(' · ');
  $('chapterBtnText').textContent = String(state.chapter);
  $('chapterTitle').textContent = b.en + ' ' + state.chapter;
  var titleEl = $('chapterTitleKn');
  titleEl.textContent = b[secondaryLang()] + ' ' + state.chapter;
  titleEl.lang = secondaryLang();
  if ($('readerRef')) $('readerRef').textContent = b.en + ' ' + state.chapter + (state.verse ? ':' + state.verse : '');
  document.title = b.en + ' ' + state.chapter + ' — Calvary Bible';
  var idx = BOOKS.indexOf(b);
  var atStart = idx === 0 && state.chapter === 1;
  var atEnd = idx === BOOKS.length - 1 && state.chapter === b.chapters;
  $('prevBtn').disabled = atStart; $('prevBtn2').disabled = atStart;
  $('nextBtn').disabled = atEnd; $('nextBtn2').disabled = atEnd;
}

function setStatus(message, showRetry) {
  var box = $('statusBox');
  if (!message) { box.hidden = true; return; }
  $('statusText').textContent = message;
  $('retryBtn').hidden = !showRetry;
  box.hidden = false;
}

function renderVerses() {
  var container = $('verses');
  container.innerHTML = '';
  var frag = document.createDocumentFragment();
  state.verses.forEach(function (v) {
    if (state.headings[v.n]) {
      var h = document.createElement('p');
      h.className = 'heading';
      h.textContent = state.headings[v.n];
      frag.appendChild(h);
    }
    var el = document.createElement('article');
    var marks = verseMarks(state.bookId, state.chapter, v.n);
    el.className = 'verse' + (state.verse === v.n ? ' is-selected' : '') + (marks.highlight ? ' is-highlighted' : '');
    el.id = 'verse-' + v.n;
    el.setAttribute('role', 'button');
    el.setAttribute('tabindex', '0');
    el.title = 'Tap for verse actions';
    var num = document.createElement('span');
    num.className = 'verse-num'; num.textContent = v.n;
    el.appendChild(num);
    var hint = document.createElement('span');
    hint.className = 'verse-copy-hint'; hint.textContent = '⧉ copy';
    el.appendChild(hint);
    if (marks.bookmark || marks.note) {
      var markEl = document.createElement('span');
      markEl.className = 'verse-marks';
      markEl.textContent = (marks.bookmark ? '🔖' : '') + (marks.note ? '📝' : '');
      el.appendChild(markEl);
    }
    var langs = selectedLangs();
    langs.forEach(function (lang) {
      if (!v[lang]) return;
      var para = document.createElement('p');
      para.className = 'verse-text verse-' + lang;
      para.lang = lang;
      if (langs.length > 2) {
        var label = document.createElement('span');
        label.className = 'verse-lang-label';
        label.textContent = LANG_INFO[lang].native;
        para.appendChild(label);
      }
      para.appendChild(document.createTextNode(v[lang]));
      el.appendChild(para);
    });
    if (marks.note) {
      var noteEl = document.createElement('p');
      noteEl.className = 'verse-note'; noteEl.textContent = '📝 ' + marks.note;
      el.appendChild(noteEl);
    }
    el.appendChild(verseActions(v, marks));
    el.addEventListener('click', function () { selectVerse(v.n, false); scrollToVerse(v.n); });
    el.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); selectVerse(v.n, false); scrollToVerse(v.n); }
    });
    frag.appendChild(el);
  });
  container.appendChild(frag);

  var select = $('verseSelect');
  select.innerHTML = '';
  state.verses.forEach(function (v) {
    var opt = document.createElement('option');
    opt.value = v.n; opt.textContent = v.n;
    select.appendChild(opt);
  });
  if (state.verse) select.value = String(state.verse);
}

function verseCopyText(v) {
  var lines = ['📖 ' + refLabel(state.bookId, state.chapter, v.n)];
  selectedLangs().forEach(function (lang) { if (v[lang]) lines.push(v[lang]); });
  lines.push('— Calvary AG Church, Hoskote');
  return lines.join('\n');
}

function copyText(text) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    return navigator.clipboard.writeText(text);
  }
  return new Promise(function (resolve, reject) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); resolve(); }
    catch (e) { reject(e); }
    document.body.removeChild(ta);
  });
}

function selectVerse(n, copy) {
  state.verse = n;
  document.querySelectorAll('.verse.is-selected').forEach(function (el) {
    el.classList.remove('is-selected');
  });
  var el = $('verse-' + n);
  if (el) el.classList.add('is-selected');
  $('verseSelect').value = String(n);
  if ($('readerRef')) $('readerRef').textContent = book().en + ' ' + state.chapter + ':' + n;
  savePrefs();
  if (copy) {
    var v = state.verses.filter(function (x) { return x.n === n; })[0];
    if (v) {
      copyText(verseCopyText(v)).then(
        function () { toast('Verse copied — paste it in WhatsApp ✓'); },
        function () { toast('Could not copy. Long-press the verse to copy.'); }
      );
    }
  }
}

function scrollToVerse(n) {
  var el = $('verse-' + n);
  if (!el) return;
  /* v28: reveal the whole verse card (incl. action buttons) above the
     fixed bottom nav and below the sticky header. block:'center' left
     the actions hidden behind the nav on phones. */
  var reveal = function () {
    var rect = el.getBoundingClientRect ? el.getBoundingClientRect() : null;
    if (!rect || !window.innerHeight || typeof window.scrollBy !== 'function') {
      if (el.scrollIntoView) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    var nav = $('bottomNav');
    var navH = nav && nav.getBoundingClientRect ? nav.getBoundingClientRect().height : 0;
    var header = document.querySelector ? document.querySelector('.app-header') : null;
    var topLimit = (header && header.getBoundingClientRect
      ? header.getBoundingClientRect().height : 0) + 8;
    var bottomLimit = window.innerHeight - navH - 12;
    var dy = 0;
    if (rect.bottom > bottomLimit) dy = rect.bottom - bottomLimit;
    if (rect.top - dy < topLimit) dy = rect.top - topLimit;
    if (Math.abs(dy) > 4) window.scrollBy({ top: dy, behavior: 'smooth' });
  };
  if (window.requestAnimationFrame) window.requestAnimationFrame(reveal);
  else reveal();
}

var loadSeq = 0;
function openChapter(bookId, chapter, verse, opts) {
  if (speechActive && !(opts && opts.keepAudio)) stopReading();
  state.bookId = bookId;
  state.chapter = chapter;
  state.verse = verse || null;
  updateHeader();
  savePrefs();
  setStatus(null);
  var seq = ++loadSeq;

  var cached = readChapterCache(bookId, chapter);
  if (cached) {
    state.verses = cached.verses;
    state.headings = cached.headings || {};
    renderVerses(); markChapterRead(bookId, chapter);
    if (state.verse) scrollToVerse(state.verse);
  } else {
    $('verses').innerHTML = '<p class="loading">Loading… · ಲೋಡ್ ಆಗುತ್ತಿದೆ…</p>';
  }

  return loadChapter(bookId, chapter).then(function (data) {
    if (seq !== loadSeq) return;
    state.verses = data.verses;
    state.headings = data.headings;
    writeChapterCache(bookId, chapter, { verses: data.verses, headings: data.headings });
    markChapterRead(bookId, chapter);
    renderVerses();
    if (state.verse) {
      if (data.verses.some(function (v) { return v.n === state.verse; })) {
        scrollToVerse(state.verse);
      } else {
        toast(book().en + ' ' + chapter + ' has ' + data.verses.length + ' verses');
        state.verse = null; savePrefs();
      }
    }
    if (data.missing && data.missing.length) {
      var missingNames = data.missing.map(function (l) { return LANG_INFO[l].name; }).join(', ');
      setStatus(missingNames + ' text could not be loaded right now. Other selected language is shown — tap Try again.', true);
    }
  }).catch(function () {
    if (seq !== loadSeq) return;
    if (cached) {
      setStatus('You appear to be offline. Showing the saved copy of this chapter.', true);
    } else {
      $('verses').innerHTML = '';
      setStatus('Could not load this chapter. Please check your internet connection and tap Try again. ' +
                'Chapters you open once are saved on your phone for offline reading.', true);
    }
  });
}

function stepChapter(delta) {
  var b = book();
  var idx = BOOKS.indexOf(b);
  var chapter = state.chapter + delta;
  if (chapter < 1) {
    if (idx === 0) return;
    var prev = BOOKS[idx - 1];
    openChapter(prev.id, prev.chapters, null);
  } else if (chapter > b.chapters) {
    if (idx === BOOKS.length - 1) return;
    openChapter(BOOKS[idx + 1].id, 1, null);
  } else {
    openChapter(b.id, chapter, null);
  }
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

/* ---------- book / chapter picker ---------- */

var indexState = { tab: 'books', testament: 'OT', bookId: 'GEN', chapter: 1 };

function openPicker(mode) {
  indexState.bookId = state.bookId;
  indexState.chapter = state.chapter;
  indexState.testament = book().testament;
  $('pickerOverlay').hidden = false;
  setIndexTab(mode === 'chapter' ? 'chapters' : 'books');
}
function openIndex(tab) {
  indexState.bookId = state.bookId;
  indexState.chapter = state.chapter;
  indexState.testament = book().testament;
  $('pickerOverlay').hidden = false;
  setIndexTab(tab || 'books');
}
function closePicker() { $('pickerOverlay').hidden = true; }

function setIndexTab(tab) {
  indexState.tab = tab;
  document.querySelectorAll('[data-index-tab]').forEach(function (btn) {
    btn.classList.toggle('is-active', btn.getAttribute('data-index-tab') === tab);
  });
  document.querySelectorAll('[data-testament]').forEach(function (btn) {
    btn.classList.toggle('is-active', btn.getAttribute('data-testament') === indexState.testament);
  });
  $('bookSearch').style.display = tab === 'books' ? '' : 'none';
  var b = BOOK_BY_ID[indexState.bookId];
  $('pickerTitle').textContent = tab === 'books' ? 'Index · ಸೂಚಿ' :
    b.en + ' · ' + b[secondaryLang()] + (tab === 'verses' ? ' ' + indexState.chapter : '');
  if (tab === 'books') renderBookList($('bookSearch').value || '');
  else if (tab === 'chapters') renderChapterGrid();
  else renderVerseGrid();
}

function renderBookList(query) {
  var q = normalizeText(query);
  var body = $('pickerBody');
  body.innerHTML = '';
  var matched = BOOKS.filter(function (b) {
    if (b.testament !== indexState.testament) return false;
    if (!q) return true;
    return bookNameForms(b).some(function (f) { return f.indexOf(q) !== -1; });
  });
  if (!matched.length) {
    body.innerHTML = '<p class="no-results">No book found. Try “John”, “ಯೋಹಾನ”, “యోహాను” or “யோவான்”.</p>';
    return;
  }
  var list = document.createElement('div');
  list.className = 'book-list';
  matched.forEach(function (b) {
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'book-item' + (b.id === indexState.bookId ? ' is-current' : '');
    var en = document.createElement('span');
    en.className = 'book-en'; en.textContent = b.en;
    var kn = document.createElement('span');
    kn.className = 'book-kn'; kn.lang = secondaryLang(); kn.textContent = b[secondaryLang()];
    btn.appendChild(en); btn.appendChild(kn);
    btn.addEventListener('click', function () {
      indexState.bookId = b.id;
      indexState.chapter = 1;
      setIndexTab('chapters');
    });
    list.appendChild(btn);
  });
  body.appendChild(list);
}

function renderChapterGrid() {
  var b = BOOK_BY_ID[indexState.bookId];
  var body = $('pickerBody');
  body.innerHTML = '';
  var grid = document.createElement('div');
  grid.className = 'chapter-grid';
  for (var c = 1; c <= b.chapters; c++) {
    (function (chapter) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'chapter-cell' + (chapter === indexState.chapter ? ' is-current' : '');
      btn.textContent = chapter;
      btn.addEventListener('click', function () {
        indexState.chapter = chapter;
        setIndexTab('verses');
      });
      grid.appendChild(btn);
    })(c);
  }
  body.appendChild(grid);
  var openBtn = document.createElement('button');
  openBtn.type = 'button'; openBtn.className = 'primary-wide'; openBtn.style.marginTop = '14px';
  openBtn.textContent = 'Open chapter · ಅಧ್ಯಾಯ ತೆರೆಯಿರಿ';
  openBtn.addEventListener('click', function () {
    closePicker(); showView('bible');
    openChapter(indexState.bookId, indexState.chapter, null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
  body.appendChild(openBtn);
}

function renderVerseGrid() {
  var b = BOOK_BY_ID[indexState.bookId];
  var body = $('pickerBody');
  body.innerHTML = '<p class="loading">Loading verses… · ವಚನಗಳು…</p>';
  var cached = readChapterCache(b.id, indexState.chapter);
  var draw = function (verses) {
    if (indexState.tab !== 'verses') return;
    body.innerHTML = '';
    var grid = document.createElement('div');
    grid.className = 'chapter-grid';
    verses.forEach(function (v) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'chapter-cell' +
        (b.id === state.bookId && indexState.chapter === state.chapter && v.n === state.verse ? ' is-current' : '');
      btn.textContent = v.n;
      btn.addEventListener('click', function () {
        closePicker(); showView('bible');
        openChapter(b.id, indexState.chapter, v.n);
      });
      grid.appendChild(btn);
    });
    body.appendChild(grid);
  };
  if (cached) { draw(cached.verses); return; }
  loadChapter(b.id, indexState.chapter).then(function (data) {
    writeChapterCache(b.id, indexState.chapter, { verses: data.verses, headings: data.headings });
    draw(data.verses);
  }).catch(function () {
    body.innerHTML = '<p class="no-results">Could not load verses. Check internet and try again.</p>';
  });
}

function setupIndex() {
  document.querySelectorAll('[data-index-tab]').forEach(function (btn) {
    btn.addEventListener('click', function () { setIndexTab(btn.getAttribute('data-index-tab')); });
  });
  document.querySelectorAll('[data-testament]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      indexState.testament = btn.getAttribute('data-testament');
      setIndexTab('books');
    });
  });
}

/* ---------- search + voice ---------- */

/* × clear button: visible only while the search box has text
   (typed, dictated, or left over after a search). */
function syncClearSearchBtn() {
  var btn = $('clearSearchBtn');
  if (btn) btn.hidden = !$('searchInput').value;
}

/* Clear search text + status/voice message only; the chapter/verse
   on screen stays as it is. Refocus so the keyboard stays open. */
function clearSearch() {
  var input = $('searchInput');
  input.value = '';
  $('searchStatus').textContent = '';
  var note = $('voiceNote');
  note.textContent = '';
  note.hidden = true;
  syncClearSearchBtn();
  input.focus();
}

function setupSearchClear() {
  var input = $('searchInput');
  input.addEventListener('input', syncClearSearchBtn);
  input.addEventListener('search', syncClearSearchBtn);
  input.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && input.value) {
      e.preventDefault();
      clearSearch();
    }
  });
  $('clearSearchBtn').addEventListener('click', clearSearch);
  syncClearSearchBtn();
}

function doSearch(text) {
  syncClearSearchBtn();
  var ref = parseReference(text);
  var status = $('searchStatus');
  if (!ref) {
    status.textContent = 'Could not understand “' + text + '”. Try “Luke 19:10” or “ಲೂಕ 19:10”.';
    return;
  }
  var b = BOOK_BY_ID[ref.bookId];
  status.textContent = 'Opening ' + refLabel(ref.bookId, ref.chapter, ref.verse);
  showView('bible');
  openChapter(ref.bookId, ref.chapter, ref.verse);
}

function setupVoice() {
  var micBtn = $('micBtn');
  var note = $('voiceNote');
  var Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  var isIOS = /iPhone|iPad|iPod/i.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

  /* Fallback when SpeechRecognition is missing or fails (common on
     iPhone Safari / installed PWA): focus the search box so the
     keyboard opens, and tell the user to dictate with the keyboard mic. */
  function showDictationHelp() {
    var input = $('searchInput');
    var msg = isIOS
      ? '🎤 On iPhone: tap the search box, tap 🎤 on the keyboard, ' +
        'and speak “Luke 19:10” / “ಲೂಕ 19:10”, then tap Go. ' +
        'ಐಫೋನ್‌ನಲ್ಲಿ: ಹುಡುಕಾಟ ಪೆಟ್ಟಿಗೆ ಒತ್ತಿ, ಕೀಬೋರ್ಡ್‌ನ 🎤 ಒತ್ತಿ ಮಾತನಾಡಿ.'
      : '🎤 Tap the search box, tap 🎤 on your keyboard, ' +
        'and speak “Luke 19:10” / “ಲೂಕ 19:10”, then tap Go. ' +
        'ಹುಡುಕಾಟ ಪೆಟ್ಟಿಗೆ ಒತ್ತಿ, ಕೀಬೋರ್ಡ್‌ನ 🎤 ಒತ್ತಿ ಮಾತನಾಡಿ.';
    note.hidden = false;
    note.textContent = msg;
    $('searchStatus').textContent = '';
    input.focus();
    try { input.setSelectionRange(input.value.length, input.value.length); } catch (e) { /* ignore */ }
  }

  if (!Recognition) {
    micBtn.title = 'Voice search — use keyboard microphone';
    note.hidden = false;
    note.textContent = isIOS
      ? '🎤 On iPhone: tap the mic, then tap 🎤 on the keyboard and speak “Luke 19:10” / “ಲೂಕ 19:10”.'
      : '🎤 Tap the mic, then use the 🎤 on your keyboard to speak “Luke 19:10” / “ಲೂಕ 19:10”.';
    micBtn.addEventListener('click', showDictationHelp);
    return;
  }
  var recognition = null;
  var listening = false;

  micBtn.addEventListener('click', function () {
    if (listening && recognition) { recognition.stop(); return; }
    recognition = new Recognition();
    recognition.lang = LANG_INFO[secondaryLang()].speech;
    recognition.interimResults = false;
    recognition.maxAlternatives = 3;
    recognition.onstart = function () {
      listening = true;
      micBtn.classList.add('is-listening');
      $('searchStatus').textContent =
        '🎤 Listening… say book, chapter and verse, e.g. “John chapter 10 verse 11”';
    };
    recognition.onresult = function (event) {
      var heard = [];
      for (var i = 0; i < event.results[0].length; i++) {
        heard.push(event.results[0][i].transcript);
      }
      var best = heard[0];
      for (var j = 0; j < heard.length; j++) {
        if (parseReference(heard[j])) { best = heard[j]; break; }
      }
      $('searchInput').value = best;
      syncClearSearchBtn();
      doSearch(best);
    };
    recognition.onerror = function (event) {
      if (event.error === 'no-speech') {
        $('searchStatus').textContent = 'No voice heard. Tap the mic and speak again.';
        return;
      }
      /* Unsupported/blocked/failed (e.g. iPhone Safari): fall back to
         keyboard dictation instead of a dead-end error. */
      showDictationHelp();
    };
    recognition.onend = function () {
      listening = false;
      micBtn.classList.remove('is-listening');
    };
    try { recognition.start(); }
    catch (e) { showDictationHelp(); }
  });
}

/* ---------- read aloud (text-to-speech) ---------- */

var speechQueue = [];
var speechActive = false;
var speechPaused = false;
var speechRate = 0.9; /* default reading rate (Zepto AI-call style) */
var speechOnDone = null;
var currentUtterance = null; /* keep ref: iOS Safari GC bug */

/* Voice gender choice: 'auto' | 'male' | 'female'. Browsers do not
   expose voice gender directly, so it is guessed from known voice
   names; availability depends on the voices installed on the phone. */
function normalizeVoiceGender(g) {
  return (g === 'male' || g === 'female') ? g : 'auto';
}
function normalizeVoiceEngine(e) {
  /* 'phone' = free AI voice (best natural voice on the phone, like
     Zepto AI calls; no setup). 'ai' = optional Google Cloud voice.
     Default for new users is the free voice; a saved choice is kept. */
  return e === 'ai' ? 'ai' : 'phone';
}
/* AI natural voice: audio fetched verse-by-verse from the Apps Script
   backend (action 'tts'), cached in memory for this session. Any
   backend error / not-configured response falls back to phone voice
   for the rest of the session (re-selecting AI or Test voice retries). */
var aiAudioCache = {};
var aiAudioCacheKeys = [];
var aiAudioPromises = {};
var aiFallbackSession = false;
var aiFallbackNoted = false;
var currentAudio = null;
var currentItemLang = null;
var speechGeneration = 0;
function aiCacheKey(item) {
  return item.lang + '|' + normalizeVoiceGender(state.voiceGender) + '|' + item.text;
}
function splitTextForTts(text, maxLen) {
  maxLen = maxLen || 4500;
  text = String(text || '');
  if (text.length <= maxLen) return text ? [text] : [];
  var chunks = [], rest = text;
  while (rest.length > maxLen) {
    var cut = rest.lastIndexOf('. ', maxLen);
    if (cut < maxLen * 0.4) cut = rest.lastIndexOf(' ', maxLen);
    if (cut <= 0) cut = maxLen;
    chunks.push(rest.slice(0, cut + 1).trim());
    rest = rest.slice(cut + 1).trim();
  }
  if (rest) chunks.push(rest);
  return chunks.filter(Boolean);
}
function expandSpeechItems(items) {
  var out = [];
  (items || []).forEach(function (item) {
    splitTextForTts(item.text, 4500).forEach(function (chunk) {
      out.push({ text: chunk, lang: item.lang });
    });
  });
  return out;
}
function fetchAiAudio(item) {
  var key = aiCacheKey(item);
  if (aiAudioCache[key]) return Promise.resolve(aiAudioCache[key]);
  if (aiAudioPromises[key]) return aiAudioPromises[key];
  if (!REGISTER_API_URL) return Promise.reject(new Error('TTS_NOT_CONFIGURED'));
  var promise = registerApi({
    action: 'tts', text: item.text, lang: item.lang,
    gender: normalizeVoiceGender(state.voiceGender)
  }).then(function (res) {
    delete aiAudioPromises[key];
    if (!res || !res.ok || !res.audioBase64) {
      throw new Error((res && (res.code || res.error)) || 'TTS_ERROR');
    }
    var src = 'data:' + (res.mime || 'audio/mpeg') + ';base64,' + res.audioBase64;
    aiAudioCache[key] = src;
    aiAudioCacheKeys.push(key);
    while (aiAudioCacheKeys.length > 80) {
      delete aiAudioCache[aiAudioCacheKeys.shift()];
    }
    return src;
  }, function (err) {
    delete aiAudioPromises[key];
    throw err;
  });
  aiAudioPromises[key] = promise;
  return promise;
}
function noteAiFallback() {
  aiFallbackSession = true;
  refreshVoiceGenderNote();
  if (!aiFallbackNoted) {
    aiFallbackNoted = true;
    toast('Google AI voice not available yet — using free AI voice. ಉಚಿತ AI ಧ್ವನಿ ಬಳಸಲಾಗುತ್ತಿದೆ.');
  }
}
var FEMALE_VOICE_NAMES = ('female woman zira samantha karen moira tessa veena lekha priya heera kalpana swara ananya ' +
  'fiona serena allison ava susan catherine joana aditi ishita kavya meera neha pooja shruti sita aisha divya ' +
  'gayatri indira janani lata manjula nandini padma radha rani rekha sarita shanti uma vani vidya yamini amala ' +
  'asha deepa geeta hema jaya kamala kirti lakshmi mala nisha pallavi rashmi ritu sapna seema shreya simran ' +
  'sonia sunita tara usha varsha vijaya aarohi ahana amara anika arya avni diya gauri ira jhanvi kiara myra ' +
  'navya pari riya sanya sia vaishnavi zoya').split(' ');
var MALE_VOICE_NAMES = ('male man david daniel alex rishi ravi hemant prabhat arjun fred thomas oliver arthur george ' +
  'james john michael william raj rahul rohit amit anil arun ashok deepak gaurav harish karan krishna manish ' +
  'mohan nikhil prasad rajesh rakesh ramesh sanjay satish shankar suresh varun vijay vikram vinod vivek aarav ' +
  'aditya akash aman anand ankit ansh ayush dev dhruv gopal hari ishan kabir kartik lakshman madhav nakul om ' +
  'parth raghav ram rana rudra sahil samarth shiva siddharth soham tejas uday ved veer vihaan yash').split(' ');
function classifyVoiceGender(voice) {
  if (!voice) return null;
  var name = String((voice.name || '') + ' ' + (voice.voiceURI || '')).toLowerCase();
  if (name.indexOf('female') !== -1 || name.indexOf('woman') !== -1) return 'female';
  if (/(^|[^a-z])male([^a-z]|$)/.test(name)) return 'male';
  var tokens = name.split(/[^a-z]+/).filter(Boolean);
  var i;
  for (i = 0; i < tokens.length; i++) {
    if (FEMALE_VOICE_NAMES.indexOf(tokens[i]) !== -1) return 'female';
  }
  for (i = 0; i < tokens.length; i++) {
    if (MALE_VOICE_NAMES.indexOf(tokens[i]) !== -1) return 'male';
  }
  return null;
}
function voiceLangNorm(v) {
  return String((v && v.lang) || '').toLowerCase().replace(/_/g, '-');
}
/* Voice quality score, matching Zepto Supply 360 AI calling voicePick:
   Premium/Enhanced/Natural/Neural +4, Google +2, online voice
   (localService === false) +1. Highest score wins. */
function voiceScore(voice) {
  if (!voice) return 0;
  var name = String((voice.name || '') + ' ' + (voice.voiceURI || '')).toLowerCase();
  var score = 0;
  if (/premium|enhanced|natural|neural/.test(name)) score += 4;
  if (name.indexOf('google') !== -1) score += 2;
  if (voice.localService === false) score += 1;
  return score;
}
function bestVoiceIn(list) {
  if (!list.length) return null;
  var best = null, bestScore = -1;
  list.forEach(function (v) {
    var score = voiceScore(v);
    if (score > bestScore || (score === bestScore && v.default && !(best && best.default))) {
      best = v; bestScore = score;
    }
  });
  return best;
}
/* Pure selection logic (voices passed in) so it can be unit-tested.
   Within Male/Female, the highest-scored gender match wins (exact
   language first, then same language); Auto picks the highest-scored
   voice overall for the language. */
function pickVoiceFrom(voices, lang, gender) {
  voices = voices || [];
  var target = String(lang || '').toLowerCase().replace(/_/g, '-');
  var prefix = target.split('-')[0];
  var exact = voices.filter(function (v) { return voiceLangNorm(v) === target; });
  var sameLang = voices.filter(function (v) {
    var l = voiceLangNorm(v);
    return l === prefix || l.indexOf(prefix + '-') === 0;
  });
  gender = normalizeVoiceGender(gender);
  if (gender !== 'auto') {
    var exactGender = exact.filter(function (v) { return classifyVoiceGender(v) === gender; });
    if (exactGender.length) return bestVoiceIn(exactGender);
    var langGender = sameLang.filter(function (v) { return classifyVoiceGender(v) === gender; });
    if (langGender.length) return bestVoiceIn(langGender);
  }
  return bestVoiceIn(exact) || bestVoiceIn(sameLang) || null;
}
function pickVoice(lang) {
  if (!('speechSynthesis' in window)) return null;
  return pickVoiceFrom(window.speechSynthesis.getVoices() || [], lang, state.voiceGender);
}
function refreshVoiceGenderNote() {
  var note = (typeof document !== 'undefined') ? $('voiceGenderNote') : null;
  if (!note) return;
  var base = 'Male/Female voice depends on phone voices. ' +
    'ಪುರುಷ/ಮಹಿಳೆ ಧ್ವನಿ ಫೋನ್‌ನ ಧ್ವನಿಗಳ ಮೇಲೆ ಅವಲಂಬಿತವಾಗಿದೆ.';
  if (normalizeVoiceEngine(state.voiceEngine) === 'ai') {
    note.textContent = aiFallbackSession
      ? 'AI natural voice (Google Cloud) is not set up yet — free AI voice is being used automatically. ' +
        'AI ಸಹಜ ಧ್ವನಿ ಇನ್ನೂ ಸಿದ್ಧವಿಲ್ಲ — ಉಚಿತ AI ಧ್ವನಿ ಬಳಸಲಾಗುತ್ತಿದೆ. ' + base
      : 'AI natural voice (Google Cloud) selected (Male/Female as chosen above). ' +
        'If it is not set up yet, free AI voice will be used automatically. ' +
        'AI ಸಹಜ ಧ್ವನಿ ಆಯ್ಕೆಯಾಗಿದೆ.';
    return;
  }
  var freeNote = 'AI voice (free, like Zepto calls) — best natural voice on this phone, no setup needed. ' +
    'ಉಚಿತ AI ಧ್ವನಿ — ಸೆಟಪ್ ಬೇಡ. ';
  var gender = normalizeVoiceGender(state.voiceGender);
  if (gender === 'auto' || !('speechSynthesis' in window)) { note.textContent = freeNote + base; return; }
  var voices = window.speechSynthesis.getVoices() || [];
  if (!voices.length) { note.textContent = freeNote + base; return; }
  var found = [], missing = [];
  selectedLangs().forEach(function (l) {
    var speech = LANG_INFO[l].speech;
    var prefix = speech.split('-')[0];
    var has = voices.some(function (v) {
      var vl = voiceLangNorm(v);
      return (vl === prefix || vl.indexOf(prefix + '-') === 0) &&
        classifyVoiceGender(v) === gender;
    });
    (has ? found : missing).push(LANG_INFO[l].name);
  });
  var label = gender === 'male' ? 'Male' : 'Female';
  var parts = [];
  if (found.length) parts.push(label + ' voice found for ' + found.join(', ') + '.');
  if (missing.length) {
    parts.push('No labelled ' + label.toLowerCase() + ' voice for ' + missing.join(', ') +
      ' on this phone — best voice will be used.');
  }
  note.textContent = freeNote + base + ' ' + parts.join(' ');
}
var VOICE_TEST_LINES = {
  en: 'Praise the Lord. This is the Calvary Bible reading voice.',
  kn: 'ದೇವರಿಗೆ ಸ್ತೋತ್ರ. ಇದು ಕ್ಯಾಲ್ವರಿ ಬೈಬಲ್ ಓದುವ ಧ್ವನಿ.',
  te: 'ప్రభువుకు స్తోత్రం. ఇది కల్వరి బైబిల్ చదివే స్వరం.',
  ta: 'கர்த்தருக்கு ஸ்தோத்திரம். இது கல்வாரி வேதாகம வாசிப்பு குரல்.'
};
function testVoice() {
  aiFallbackSession = false;
  aiFallbackNoted = false;
  var items = selectedLangs().map(function (l) {
    return { text: VOICE_TEST_LINES[l], lang: LANG_INFO[l].speech };
  });
  speakItems(items);
}

function setSpeakingUI(speaking) {
  speechActive = speaking;
  if (!speaking) speechPaused = false;
  $('stopReadBtn').hidden = !speaking;
  var pauseBtn = $('pauseReadBtn');
  if (pauseBtn) {
    pauseBtn.hidden = !speaking;
    pauseBtn.innerHTML = speechPaused ? '▶ Resume · <span lang="kn">ಮುಂದುವರಿಸಿ</span>'
                                      : '⏸ Pause · <span lang="kn">ವಿರಾಮ</span>';
  }
  $('readVerseBtn').disabled = speaking;
  $('readChapterBtn').disabled = speaking;
}

function stopReading() {
  speechQueue = [];
  speechOnDone = null;
  audioChapterMode = false;
  speechGeneration++;
  if (currentAudio) {
    try { currentAudio.pause(); currentAudio.removeAttribute('src'); currentAudio.load(); } catch (e) {}
    currentAudio = null;
  }
  if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  setSpeakingUI(false);
}
function togglePauseReading() {
  if (!speechActive) return;
  if (speechPaused) {
    speechPaused = false;
    if (currentAudio) {
      var p = currentAudio.play();
      if (p && p.catch) p.catch(function () {});
    } else if ('speechSynthesis' in window) {
      window.speechSynthesis.resume();
    }
  } else {
    speechPaused = true;
    if (currentAudio) currentAudio.pause();
    else if ('speechSynthesis' in window) window.speechSynthesis.pause();
  }
  setSpeakingUI(true);
}

function speakPhoneItem(item, advance) {
  if (!('speechSynthesis' in window)) { advance(); return; }
  var utter = new SpeechSynthesisUtterance(item.text);
  utter.lang = item.lang;
  var voice = pickVoice(item.lang);
  if (voice) utter.voice = voice;
  utter.rate = speechRate; /* default 0.9, user speed choice overrides */
  currentUtterance = utter;
  utter.onend = advance;
  utter.onerror = advance;
  window.speechSynthesis.speak(utter);
  /* iOS Safari sometimes starts paused */
  if (window.speechSynthesis.paused && !speechPaused) window.speechSynthesis.resume();
}
function speakAiItem(item, advance, generation) {
  fetchAiAudio(item).then(function (src) {
    if (generation !== speechGeneration || !speechActive) return;
    var audio = new Audio(src);
    currentAudio = audio;
    currentItemLang = item.lang;
    audio.playbackRate = speechRate;
    audio.onended = function () {
      if (currentAudio === audio) currentAudio = null;
      advance();
    };
    audio.onerror = function () {
      if (currentAudio === audio) currentAudio = null;
      if (generation !== speechGeneration) return;
      noteAiFallback();
      speakPhoneItem(item, advance);
    };
    /* Prefetch the next verse while this one plays (chapter continuity). */
    if (speechQueue.length && !aiFallbackSession) {
      fetchAiAudio(speechQueue[0]).catch(function () {});
    }
    if (!speechPaused) {
      var p = audio.play();
      if (p && p.catch) {
        p.catch(function () {
          if (generation !== speechGeneration || speechPaused) return;
          if (currentAudio === audio) currentAudio = null;
          noteAiFallback();
          speakPhoneItem(item, advance);
        });
      }
    }
  }, function () {
    if (generation !== speechGeneration || !speechActive) return;
    noteAiFallback();
    speakPhoneItem(item, advance);
  });
}
function speakNext() {
  if (!speechQueue.length) {
    var done = speechOnDone; speechOnDone = null;
    currentAudio = null;
    setSpeakingUI(false);
    if (done) done();
    return;
  }
  var item = speechQueue.shift();
  currentItemLang = item.lang;
  var advanced = false;
  var advance = function () {
    if (advanced) return;
    advanced = true;
    speakNext();
  };
  if (normalizeVoiceEngine(state.voiceEngine) === 'ai' && !aiFallbackSession) {
    speakAiItem(item, advance, speechGeneration);
  } else {
    speakPhoneItem(item, advance);
  }
}

function speakItems(items, opts) {
  speechOnDone = (opts && opts.onDone) || null;
  items = expandSpeechItems(items);
  var useAi = normalizeVoiceEngine(state.voiceEngine) === 'ai' && !aiFallbackSession;
  if (!useAi && !('speechSynthesis' in window)) {
    speechOnDone = null;
    toast('Read aloud is not supported in this browser. ಓದುವ ಸೌಲಭ್ಯ ಇಲ್ಲ.');
    return;
  }
  if (!items.length) {
    speechOnDone = null;
    toast('Nothing to read yet — wait for the chapter to load.');
    return;
  }
  speechGeneration++;
  if (currentAudio) {
    try { currentAudio.pause(); currentAudio.removeAttribute('src'); currentAudio.load(); } catch (e) {}
    currentAudio = null;
  }
  if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  speechPaused = false;
  speechQueue = items.slice();
  setSpeakingUI(true);
  if (!useAi) {
    /* Warn if a selected language voice is missing, but still try it */
    var missingVoice = LANG_ORDER.filter(function (l) {
      return l !== 'en' && items.some(function (i) { return i.lang === LANG_INFO[l].speech; }) &&
        !pickVoice(LANG_INFO[l].speech);
    });
    if (missingVoice.length) {
      toast('No ' + missingVoice.map(function (l) { return LANG_INFO[l].name; }).join('/') +
        ' voice on this phone — trying anyway.');
    }
  }
  speakNext();
}

function verseSpeechItems(v) {
  var items = [];
  selectedLangs().forEach(function (lang) {
    if (v[lang]) items.push({ text: v[lang], lang: LANG_INFO[lang].speech });
  });
  return items;
}

function setupReadAloud() {
  if ('speechSynthesis' in window) {
    window.speechSynthesis.getVoices();
    window.speechSynthesis.onvoiceschanged = function () {
      window.speechSynthesis.getVoices();
      refreshVoiceGenderNote();
    };
  }
  var engineSel = $('voiceEngine');
  if (engineSel) {
    engineSel.value = normalizeVoiceEngine(state.voiceEngine);
    engineSel.addEventListener('change', function () {
      state.voiceEngine = normalizeVoiceEngine(engineSel.value);
      if (state.voiceEngine === 'ai') {
        aiFallbackSession = false;
        aiFallbackNoted = false;
      }
      savePrefs();
      refreshVoiceGenderNote();
      toast(state.voiceEngine === 'ai'
        ? 'Voice engine: AI natural voice (Google Cloud) · AI ಸಹಜ ಧ್ವನಿ'
        : 'Voice engine: AI voice (free, like Zepto calls) · ಉಚಿತ AI ಧ್ವನಿ');
    });
  }
  var genderSel = $('voiceGender');
  if (genderSel) {
    genderSel.value = normalizeVoiceGender(state.voiceGender);
    genderSel.addEventListener('change', function () {
      state.voiceGender = normalizeVoiceGender(genderSel.value);
      savePrefs();
      refreshVoiceGenderNote();
      toast('Reading voice: ' + (state.voiceGender === 'auto' ? 'Auto' :
        state.voiceGender === 'male' ? 'Male · ಪುರುಷ' : 'Female · ಮಹಿಳೆ') +
        ' (applies from next verse)');
    });
  }
  var testBtn = $('testVoiceBtn');
  if (testBtn) testBtn.addEventListener('click', testVoice);
  refreshVoiceGenderNote();
  $('readVerseBtn').addEventListener('click', function () {
    if (!state.verses.length) { toast('Chapter is still loading…'); return; }
    var n = state.verse || state.verses[0].n;
    if (!state.verse) selectVerse(n, false);
    var v = state.verses.filter(function (x) { return x.n === n; })[0];
    if (!v) return;
    scrollToVerse(n);
    speakItems(verseSpeechItems(v));
  });
  $('readChapterBtn').addEventListener('click', function () { playChapterAudio(); });
  $('stopReadBtn').addEventListener('click', stopReading);
  var pauseBtn = $('pauseReadBtn');
  if (pauseBtn) pauseBtn.addEventListener('click', togglePauseReading);
  var speedSel = $('audioSpeed');
  if (speedSel) speechRate = Number(speedSel.value) || 0.9;
  if (speedSel) speedSel.addEventListener('change', function () {
    speechRate = Number(speedSel.value) || 1;
    if (currentAudio) currentAudio.playbackRate = speechRate;
    toast('Reading speed ' + speedSel.value + '×');
  });
}

/* ---------- install prompt ---------- */

function setupInstall() {
  var deferredPrompt = null;
  var installBtn = $('installBtn');
  var isStandalone = window.matchMedia('(display-mode: standalone)').matches ||
    window.navigator.standalone === true;
  if (isStandalone) return;

  window.addEventListener('beforeinstallprompt', function (event) {
    event.preventDefault();
    deferredPrompt = event;
    installBtn.hidden = false;
  });
  installBtn.addEventListener('click', function () {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    deferredPrompt.userChoice.then(function (choice) {
      if (choice.outcome === 'accepted') installBtn.hidden = true;
      deferredPrompt = null;
    });
  });
  window.addEventListener('appinstalled', function () {
    installBtn.hidden = true;
    try { lsSet('calvaryBible.installed', true); } catch (e) {}
    if (typeof pingApp === 'function') pingApp();
    toast('Calvary Bible installed ✓');
  });
}


/* ---------- believer registration + email OTP ---------- */

var regState = { token: null, verifiedEmail: '', resendUntil: 0, timer: null, busy: false };

function regStatus(msg, isError) {
  var el = $('registerStatus');
  el.textContent = msg || '';
  el.classList.toggle('is-error', !!isError);
  el.classList.toggle('is-ok', !!msg && !isError);
}
function validEmail(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(v || '').trim()); }
function normMobile(v) {
  var d = String(v || '').replace(/\D/g, '');
  if (d.length === 12 && d.indexOf('91') === 0) d = d.slice(2);
  if (d.length === 11 && d.charAt(0) === '0') d = d.slice(1);
  return d;
}
function validMobile(v) { return /^[6-9]\d{9}$/.test(normMobile(v)); }

function registerApi(payload) {
  return fetch(REGISTER_API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(payload)
  }).then(function (res) { return res.json(); });
}

function setRegBusy(busy) {
  regState.busy = busy;
  ['sendOtpBtn','verifyOtpBtn','registerSubmit'].forEach(function (id) {
    var el = $(id); if (el) el.disabled = busy || (id === 'registerSubmit' && !regState.token);
  });
  if (!busy) updateResendTimer();
}
function updateResendTimer() {
  var btn = $('sendOtpBtn'), note = $('otpTimer');
  var left = Math.ceil((regState.resendUntil - Date.now()) / 1000);
  if (left > 0) {
    btn.disabled = true;
    note.textContent = 'Resend OTP in ' + left + 's';
    clearTimeout(regState.timer);
    regState.timer = setTimeout(updateResendTimer, 500);
  } else {
    btn.disabled = regState.busy || !REGISTER_API_URL;
    btn.innerHTML = 'Send OTP · <span lang="kn">OTP ಕಳುಹಿಸಿ</span>';
    note.textContent = '';
  }
}
function resetEmailVerification() {
  regState.token = null; regState.verifiedEmail = '';
  $('emailVerifiedNote').hidden = true;
  $('registerSubmit').disabled = true;
}

function setupRegister() {
  var toggle = $('registerToggle'), form = $('registerForm');
  if (!toggle || !form) return;
  toggle.addEventListener('click', function () {
    var open = form.hidden;
    form.hidden = !open;
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open) form.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  if (!REGISTER_API_URL) {
    $('registerSoon').hidden = false;
    $('sendOtpBtn').disabled = true;
    regStatus('Registration opening soon · ನೋಂದಣಿ ಶೀಘ್ರದಲ್ಲೇ ಆರಂಭವಾಗುತ್ತದೆ', false);
  }
  $('regBaptism').addEventListener('change', function (e) {
    $('baptismDateWrap').hidden = e.target.value !== 'Yes';
  });
  $('regEmail').addEventListener('input', function () {
    if (regState.verifiedEmail &&
        $('regEmail').value.trim().toLowerCase() !== regState.verifiedEmail) {
      resetEmailVerification();
      regStatus('Email changed. Please verify OTP again. · ಇಮೇಲ್ ಬದಲಾಗಿದೆ, ಮತ್ತೆ OTP ಪರಿಶೀಲಿಸಿ.', true);
    }
  });

  $('sendOtpBtn').addEventListener('click', function () {
    var email = $('regEmail').value.trim().toLowerCase();
    if (!validEmail(email)) { regStatus('Enter a correct email ID. · ಸರಿಯಾದ ಇಮೇಲ್ ನಮೂದಿಸಿ.', true); $('regEmail').focus(); return; }
    setRegBusy(true); regStatus('Sending OTP to your email… · OTP ಕಳುಹಿಸಲಾಗುತ್ತಿದೆ…');
    registerApi({ action: 'sendOtp', email: email }).then(function (r) {
      setRegBusy(false);
      if (r && r.ok) {
        $('otpBlock').hidden = false;
        regState.resendUntil = Date.now() + 60000; updateResendTimer();
        regStatus('OTP sent to ' + email + '. Check inbox/spam. · ನಿಮ್ಮ ಇಮೇಲ್‌ಗೆ OTP ಕಳುಹಿಸಲಾಗಿದೆ.', false);
        $('regOtp').focus();
      } else {
        regStatus((r && r.error) || 'Could not send OTP. Try again.', true);
        if (r && r.retryAfterSeconds) { regState.resendUntil = Date.now() + r.retryAfterSeconds * 1000; updateResendTimer(); }
      }
    }).catch(function () { setRegBusy(false); regStatus('Network error. Check internet and try again. · ಇಂಟರ್ನೆಟ್ ಪರಿಶೀಲಿಸಿ.', true); });
  });

  $('verifyOtpBtn').addEventListener('click', function () {
    var email = $('regEmail').value.trim().toLowerCase();
    var otp = $('regOtp').value.replace(/\D/g, '');
    if (!validEmail(email)) { regStatus('Enter a correct email ID. · ಸರಿಯಾದ ಇಮೇಲ್ ನಮೂದಿಸಿ.', true); return; }
    if (otp.length !== 6) { regStatus('Enter the 6-digit OTP. · 6 ಅಂಕಿಯ OTP ನಮೂದಿಸಿ.', true); $('regOtp').focus(); return; }
    setRegBusy(true); regStatus('Verifying OTP…');
    registerApi({ action: 'verifyOtp', email: email, otp: otp }).then(function (r) {
      setRegBusy(false);
      if (r && r.ok && r.verificationToken) {
        regState.token = r.verificationToken; regState.verifiedEmail = email;
        $('emailVerifiedNote').hidden = false;
        $('registerSubmit').disabled = false;
        regStatus('✓ Email verified. Now submit registration. · ಇಮೇಲ್ ಪರಿಶೀಲಿಸಲಾಗಿದೆ.', false);
      } else {
        resetEmailVerification();
        regStatus((r && r.error) || 'Wrong OTP. Try again. · ತಪ್ಪು OTP.', true);
      }
    }).catch(function () { setRegBusy(false); regStatus('Network error. Try again.', true); });
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var name = $('regName').value.trim();
    var mobile = normMobile($('regMobile').value);
    var email = $('regEmail').value.trim().toLowerCase();
    if (name.length < 2) { regStatus('Enter your full name. · ಹೆಸರು ನಮೂದಿಸಿ.', true); $('regName').focus(); return; }
    if (!validMobile(mobile)) { regStatus('Enter correct 10-digit mobile number. · ಸರಿಯಾದ 10 ಅಂಕಿಯ ಮೊಬೈಲ್ ಸಂಖ್ಯೆ ನಮೂದಿಸಿ.', true); $('regMobile').focus(); return; }
    if (!validEmail(email)) { regStatus('Enter a correct email ID.', true); return; }
    if (!regState.token || email !== regState.verifiedEmail) {
      regStatus('Please verify email OTP first. · ಮೊದಲು ಇಮೇಲ್ OTP ಪರಿಶೀಲಿಸಿ.', true); return;
    }
    var age = $('regAge').value ? Number($('regAge').value) : '';
    if (age !== '' && (age < 1 || age > 120)) { regStatus('Enter correct age.', true); return; }
    var dob = $('regDob') ? $('regDob').value : '';
    if (dob && new Date(dob + 'T00:00:00') > new Date()) {
      regStatus('Date of birth cannot be in the future. · ಜನ್ಮ ದಿನಾಂಕ ಪರಿಶೀಲಿಸಿ.', true); return;
    }
    var fam = $('regFamilyCount').value ? Number($('regFamilyCount').value) : '';
    if (fam !== '' && (fam < 1 || fam > 30)) { regStatus('Enter correct family members number.', true); return; }
    setRegBusy(true); regStatus('Submitting registration… · ನೋಂದಾಯಿಸಲಾಗುತ್ತಿದೆ…');
    registerApi({
      action: 'register', name: name, mobile: mobile, email: email,
      address: $('regAddress').value.trim(), age: age, dob: dob,
      baptism: $('regBaptism').value, baptismDate: $('regBaptismDate').value.trim(),
      familyCount: fam, familyNames: $('regFamilyNames').value.trim(),
      prayer: $('regPrayer').value.trim(), verificationToken: regState.token
    }).then(function (r) {
      setRegBusy(false);
      if (r && r.ok) {
        form.reset(); resetEmailVerification(); $('otpBlock').hidden = true; $('baptismDateWrap').hidden = true;
        regStatus('✓ Registration successful. God bless you! Now login with your email OTP. · ನೋಂದಣಿ ಯಶಸ್ವಿಯಾಗಿದೆ. ಈಗ ಲಾಗಿನ್ ಮಾಡಿ.', false);
        toast('Registration successful ✓');
        if ($('loginEmail')) $('loginEmail').value = email;
        setTimeout(function () { closeRegisterOverlay(); applyAuthGate(); openOverlay('loginOverlay'); }, 900);
      } else {
        regStatus((r && r.error) || 'Registration failed. Try again.', true);
      }
    }).catch(function () { setRegBusy(false); regStatus('Network error. Try again.', true); });
  });
}



/* ---------- v21: notifications, believer login, install/usage ping ----------
   In-app notification centre (church notices from admin, fetched on open
   and every 5 minutes). This is NOT Web Push: notices show when the app
   is opened, not when the phone is closed/locked.
   Believer login: registered email + email OTP (same OTP flow as
   registration). Login STAYS on this device (1-year session, refreshed
   on use, survives app close/reopen and updates) — no repeated OTP.
   OTP again only after explicit Logout or session revoked/expired.
   If offline on open, the saved login is kept (not cleared).
   Install/usage: anonymous random device id pinged on open so admin can
   count installed devices and active users. No name/location sent. */
var accountState = { notices: [], session: null, loginBusy: false };
function escapeHtml(v) {
  return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}

function deviceId() {
  var id = lsGet('calvaryBible.deviceId', '');
  if (!id) {
    id = 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 12) +
         Math.random().toString(36).slice(2, 8);
    lsSet('calvaryBible.deviceId', id);
  }
  return id;
}
function isInstalledApp() {
  return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
    window.navigator.standalone === true ||
    lsGet('calvaryBible.installed', false) === true;
}
function friendlyPlatform() {
  var ua = navigator.userAgent || '';
  if (/iPhone/i.test(ua)) return 'iPhone';
  if (/iPad/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) return 'iPad';
  if (/Android/i.test(ua)) return 'Android phone';
  if (/Windows/i.test(ua)) return 'Windows computer';
  if (/Macintosh|Mac OS/i.test(ua)) return 'Mac computer';
  return navigator.platform || 'Unknown device';
}
function friendlyBrowser() {
  var ua = navigator.userAgent || '';
  if (/Edg\//i.test(ua)) return 'Edge';
  if (/OPR\/|Opera/i.test(ua)) return 'Opera';
  if (/SamsungBrowser/i.test(ua)) return 'Samsung Internet';
  if (/CriOS|Chrome\//i.test(ua)) return 'Chrome';
  if (/FxiOS|Firefox\//i.test(ua)) return 'Firefox';
  if (/Safari\//i.test(ua)) return 'Safari';
  return 'Browser';
}
function pingApp(countOpen) {
  if (!REGISTER_API_URL) return;
  var profile = accountState.session && accountState.session.profile;
  registerApi({ action: 'appPing', deviceId: deviceId(),
    installed: isInstalledApp(),
    platform: friendlyPlatform(), browser: friendlyBrowser(),
    email: profile ? profile.email : '',
    name: profile ? profile.name : '',
    countOpen: countOpen !== false }).catch(function () {});
}
function readNoticeIds() { return lsGet('calvaryBible.readNotices', []) || []; }
function unreadNoticeCount() {
  var read = readNoticeIds();
  return accountState.notices.filter(function (n) { return read.indexOf(n.id) === -1; }).length;
}
function renderBell() {
  var badge = $('bellBadge'); if (!badge) return;
  var n = unreadNoticeCount();
  badge.hidden = n === 0;
  badge.textContent = n > 99 ? '99+' : String(n);
}
function renderNotices() {
  var box = $('notifList'); if (!box) return;
  var read = readNoticeIds();
  if (!accountState.notices.length) {
    box.innerHTML = '<p class="account-note">No notifications yet. Church notices will appear here. · <span lang="kn">ಇನ್ನೂ ಸೂಚನೆಗಳಿಲ್ಲ.</span></p>';
    return;
  }
  box.innerHTML = accountState.notices.map(function (n) {
    var unread = read.indexOf(n.id) === -1;
    return '<article class="notice-item' + (unread ? ' is-unread' : '') + '">' +
      '<h3>' + escapeHtml(n.title || 'Church notice') + (unread ? ' •' : '') + '</h3>' +
      '<p class="notice-date">' + escapeHtml(n.date || '') + '</p>' +
      '<p>' + escapeHtml(n.message || '') + '</p></article>';
  }).join('');
}
function fetchNotices() {
  if (!REGISTER_API_URL || !hasBelieverSession()) return Promise.resolve();
  return registerApi({ action: 'listNotices' }).then(function (r) {
    if (r && r.ok && Array.isArray(r.notices)) {
      accountState.notices = r.notices;
      renderBell(); renderNotices();
    }
  }).catch(function () {});
}
function markNoticesRead() {
  var ids = accountState.notices.map(function (n) { return n.id; });
  lsSet('calvaryBible.readNotices', ids.slice(0, 100));
  renderBell();
}
function loginStatus(msg, isError) {
  var el = $('loginStatus'); if (!el) return;
  el.textContent = msg || '';
  el.classList.toggle('is-error', !!isError);
  el.classList.toggle('is-ok', !!msg && !isError);
}
function renderAccount() {
  var s = accountState.session;
  var btnText = $('loginBtnText');
  if (btnText) btnText.textContent = s && s.profile && s.profile.name
    ? s.profile.name.split(' ')[0] : 'Believer Login';
  var formBox = $('loginFormBox'), profileBox = $('profileBox');
  if (!formBox || !profileBox) return;
  if (s && s.profile) {
    formBox.hidden = true; profileBox.hidden = false;
    $('profileName').textContent = s.profile.name || '';
    function row(label, v) {
      return v ? '<p><span class="label">' + label + ':</span> ' + escapeHtml(v) + '</p>' : '';
    }
    $('profileDetails').innerHTML =
      row('Email', s.profile.email) + row('Mobile', s.profile.mobile) +
      row('Address', s.profile.address) + row('Age', s.profile.age) +
      row('Baptism', s.profile.baptism) +
      row('Family members', s.profile.familyCount) +
      row('Registered', s.profile.registeredDate);
  } else {
    formBox.hidden = false; profileBox.hidden = true;
  }
}
function openOverlay(id) {
  var el = $(id); if (!el) return;
  el.hidden = false;
  /* v25: auth sheets open scrolled to top so first field is visible */
  var body = el.querySelector('.sheet-body');
  if (body) body.scrollTop = 0;
}
function closeOverlay(id) { var el = $(id); if (el) el.hidden = true; }

function hasBelieverSession() {
  return !!(accountState.session && accountState.session.token &&
    accountState.session.profile);
}
function applyAuthGate() {
  var locked = !hasBelieverSession();
  document.body.classList.toggle('auth-locked', locked);
  var note = $('gateOfflineNote');
  if (note) note.hidden = !(locked && navigator.onLine === false);
  if (!locked) { closeOverlay('loginOverlay'); closeRegisterOverlay(); }
  return !locked;
}
function openRegisterOverlay() {
  var card = $('registerCard'), body = $('registerOverlayBody');
  if (card && body && card.parentNode !== body) body.appendChild(card);
  var form = $('registerForm'), toggle = $('registerToggle');
  if (form) form.hidden = false;
  if (toggle) toggle.setAttribute('aria-expanded', 'true');
  openOverlay('registerOverlay');
}
function closeRegisterOverlay() {
  closeOverlay('registerOverlay');
  var card = $('registerCard'), home = $('registerCardHome');
  if (card && home && card.parentNode !== home.parentNode) {
    home.parentNode.insertBefore(card, home.nextSibling);
  }
}
function setupAccount() {
  accountState.session = lsGet('calvaryBible.session', null);
  renderAccount(); renderBell(); applyAuthGate();
  if ($('gateRegisterBtn')) $('gateRegisterBtn').addEventListener('click', openRegisterOverlay);
  if ($('gateLoginBtn')) $('gateLoginBtn').addEventListener('click', function () { renderAccount(); openOverlay('loginOverlay'); });
  if ($('registerClose')) $('registerClose').addEventListener('click', closeRegisterOverlay);
  if ($('registerOverlay')) $('registerOverlay').addEventListener('click', function (e) { if (e.target === $('registerOverlay')) closeRegisterOverlay(); });
  window.addEventListener('online', applyAuthGate);
  window.addEventListener('offline', applyAuthGate);
  var bell = $('bellBtn');
  if (bell) bell.addEventListener('click', function () {
    openOverlay('notifOverlay');
    fetchNotices().then(function () { renderNotices(); markNoticesRead(); });
  });
  if ($('notifClose')) $('notifClose').addEventListener('click', function () { closeOverlay('notifOverlay'); });
  if ($('notifOverlay')) $('notifOverlay').addEventListener('click', function (e) {
    if (e.target === $('notifOverlay')) closeOverlay('notifOverlay');
  });
  if ($('loginBtn')) $('loginBtn').addEventListener('click', function () {
    renderAccount(); openOverlay('loginOverlay');
  });
  if ($('loginClose')) $('loginClose').addEventListener('click', function () { closeOverlay('loginOverlay'); });
  if ($('loginOverlay')) $('loginOverlay').addEventListener('click', function (e) {
    if (e.target === $('loginOverlay')) closeOverlay('loginOverlay');
  });
  if ($('loginSendOtpBtn')) $('loginSendOtpBtn').addEventListener('click', function () {
    var email = $('loginEmail').value.trim().toLowerCase();
    if (!validEmail(email)) { loginStatus('Enter a correct email ID. · ಸರಿಯಾದ ಇಮೇಲ್ ನಮೂದಿಸಿ.', true); return; }
    if (accountState.loginBusy) return;
    accountState.loginBusy = true; loginStatus('Sending OTP to your email…');
    registerApi({ action: 'loginSendOtp', email: email }).then(function (r) {
      accountState.loginBusy = false;
      if (r && r.ok) {
        $('loginOtpBlock').hidden = false;
        loginStatus('OTP sent to ' + email + '. Check inbox/spam.', false);
        $('loginOtp').focus();
      } else {
        loginStatus((r && r.error) || 'Could not send OTP. Try again.', true);
      }
    }).catch(function () { accountState.loginBusy = false; loginStatus('Network error. Try again.', true); });
  });
  if ($('loginForm')) $('loginForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var email = $('loginEmail').value.trim().toLowerCase();
    var otp = $('loginOtp').value.replace(/\D/g, '');
    if (!validEmail(email)) { loginStatus('Enter a correct email ID.', true); return; }
    if (otp.length !== 6) { loginStatus('Enter the 6-digit OTP. · 6 ಅಂಕಿಯ OTP ನಮೂದಿಸಿ.', true); return; }
    if (accountState.loginBusy) return;
    accountState.loginBusy = true; loginStatus('Logging in…');
    registerApi({ action: 'loginVerify', email: email, otp: otp, deviceId: deviceId() }).then(function (r) {
      accountState.loginBusy = false;
      if (r && r.ok && r.profile) {
        accountState.session = { token: r.sessionToken, profile: r.profile };
        lsSet('calvaryBible.session', accountState.session);
        renderAccount(); applyAuthGate(); pingApp(); fetchNotices();
        loginStatus('✓ Login successful. God bless you!', false);
        toast('Welcome, ' + (r.profile.name || '') + ' 🙏');
      } else {
        loginStatus((r && r.error) || 'Login failed. Try again.', true);
      }
    }).catch(function () { accountState.loginBusy = false; loginStatus('Network error. Try again.', true); });
  });
  if ($('logoutBtn')) $('logoutBtn').addEventListener('click', function () {
    var tok = accountState.session && accountState.session.token;
    if (tok) registerApi({ action: 'logoutSession', sessionToken: tok }).catch(function () {});
    accountState.session = null;
    try { localStorage.removeItem('calvaryBible.session'); } catch (e) {}
    renderAccount(); closeOverlay('loginOverlay'); applyAuthGate(); loginStatus('Logged out.', false);
  });
  /* Auto-login: silently validate the saved device session on open.
     Network failure keeps the login (offline); only a clear server
     rejection (revoked/expired) clears it and asks OTP again. */
  if (accountState.session && accountState.session.token) {
    registerApi({ action: 'validateSession',
      sessionToken: accountState.session.token }).then(function (r) {
      if (r && r.ok && r.profile) {
        accountState.session.profile = r.profile;
        lsSet('calvaryBible.session', accountState.session);
        renderAccount(); applyAuthGate();
      } else if (r && !r.ok) {
        accountState.session = null;
        try { localStorage.removeItem('calvaryBible.session'); } catch (e) {}
        renderAccount(); applyAuthGate();
      }
    }).catch(function () { /* offline: stay logged in */ applyAuthGate(); });
  }
  pingApp();
  fetchNotices();
  setInterval(fetchNotices, 5 * 60 * 1000);
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) { fetchNotices(); pingApp(false); }
  });
}

/* ---------- splash, views, home, plans, more, saved verses ---------- */

/* Built-in splash verses (WEB + Kannada/Telugu/Tamil IRV) so the opening
   page shows a verse instantly/offline, with no network wait. */
var SPLASH_VERSES = [
  { bookId: 'PSA', chapter: 118, verse: 24,
    en: 'This is the day that the LORD has made. We will rejoice and be glad in it!',
    kn: 'ಈ ದಿನವು ಯೆಹೋವನಿಂದಲೇ ನೇಮಕವಾದದ್ದು; ಇದರಲ್ಲಿ ನಾವು ಉಲ್ಲಾಸದಿಂದ ಆನಂದಿಸೋಣ.',
    te: 'ఇది యెహోవా ఏర్పాటు చేసిన దినం. దీనిలో మనం ఉప్పొంగిపోతూ ఆనందించుదాము.',
    ta: 'இது யெகோவா உண்டாக்கின நாள்; இதிலே சந்தோஷப்பட்டு மகிழ்வோம்.' },
  { bookId: 'PHP', chapter: 4, verse: 13,
    en: 'I can do all things through Christ who strengthens me.',
    kn: 'ನನ್ನನ್ನು ಬಲಪಡಿಸುವವನ ಮುಖಾಂತರ ನಾನು ಎಲ್ಲವನ್ನೂ ಮಾಡಲು ಶಕ್ತನಾಗಿದ್ದೇನೆ.',
    te: 'నన్ను బలపరచే వాడి ద్వారా నేను సమస్తాన్నీ చేయగలను.',
    ta: 'என்னைப் பெலப்படுத்துகிற கிறிஸ்துவினாலே எல்லாவற்றையும் செய்ய எனக்குப் பெலன் உண்டு.' },
  { bookId: 'PSA', chapter: 23, verse: 1,
    en: 'The LORD is my shepherd; I shall lack nothing.',
    kn: 'ಯೆಹೋವನು ನನಗೆ ಕುರುಬನು; ಕೊರತೆಪಡೆನು.',
    te: 'యెహోవా నా కాపరి. నాకు ఏ లోటూ లేదు.',
    ta: 'யெகோவா என் மேய்ப்பராக இருக்கிறார்; நான் தாழ்ச்சி அடையமாட்டேன்.' },
  { bookId: 'PRO', chapter: 3, verse: 5,
    en: 'Trust in the LORD with all your heart, and don’t lean on your own understanding.',
    kn: 'ಸ್ವಬುದ್ಧಿಯನ್ನೇ ಆಧಾರಮಾಡಿಕೊಳ್ಳದೆ ಪೂರ್ಣಮನಸ್ಸಿನಿಂದ ಯೆಹೋವನಲ್ಲಿ ಭರವಸವಿಡು.',
    te: 'నీ స్వంత తెలివితేటలపై ఆధారపడకుండా మనస్ఫూర్తిగా యెహోవాను నమ్ముకో.',
    ta: 'உன்னுடைய சுயபுத்தியின்மேல் சாயாமல், உன்னுடைய முழு இருதயத்தோடும் கர்த்தரில் நம்பிக்கையாக இருந்து,' },
  { bookId: 'PSA', chapter: 46, verse: 1,
    en: 'God is our refuge and strength, a very present help in trouble.',
    kn: 'ದೇವರು ನಮಗೆ ಆಶ್ರಯದುರ್ಗವಾಗಿದ್ದಾನೆ; ಆತನು ಇಕ್ಕಟ್ಟಿನಲ್ಲಿ ನಮಗೆ ವಿಶೇಷ ಸಹಾಯಕನು.',
    te: 'దేవుడు మన ఆశ్రయం. మన బలం. సమస్యల్లో మన తక్షణ సహాయం.',
    ta: 'தேவன் நமக்கு அடைக்கலமும் பெலனும், ஆபத்துக்காலத்தில் அனுகூலமான துணையுமானவர்.' },
  { bookId: 'MAT', chapter: 11, verse: 28,
    en: '“Come to me, all you who labor and are heavily burdened, and I will give you rest.',
    kn: '“ಎಲೈ ಕಷ್ಟಪಡುವವರೇ, ಹೊರೆಹೊತ್ತವರೇ, ನೀವೆಲ್ಲರೂ ನನ್ನ ಬಳಿಗೆ ಬನ್ನಿರಿ ನಾನು ನಿಮಗೆ ವಿಶ್ರಾಂತಿ ಕೊಡುವೆನು.',
    te: '“మోయలేని బరువు మోస్తూ అలిసిపోయిన మీరంతా నా దగ్గరికి రండి. నేను మీకు విశ్రాంతి నిస్తాను.',
    ta: 'வருத்தப்பட்டுப் பாரஞ்சுமக்கிறவர்களே! நீங்கள் எல்லோரும் என்னிடத்தில் வாருங்கள்; நான் உங்களுக்கு இளைப்பாறுதல் தருவேன்.' },
  { bookId: 'PSA', chapter: 121, verse: 2,
    en: 'My help comes from the LORD, who made heaven and earth.',
    kn: 'ಭೂಮಿ, ಆಕಾಶಗಳನ್ನು ನಿರ್ಮಿಸಿದ ಯೆಹೋವನಿಂದಲೇ, ನನ್ನ ಸಹಾಯವು ಬರುತ್ತದೆ.',
    te: 'యెహోవాయే నాకు సహాయం చేస్తాడు. భూమిని, ఆకాశాలను సృష్టించింది ఆయనే.',
    ta: 'வானத்தையும் பூமியையும் உண்டாக்கின யெகோவாவிடத்திலிருந்து எனக்கு உதவி வரும்.' },
  { bookId: 'HEB', chapter: 11, verse: 1,
    en: 'Now faith is assurance of things hoped for, proof of things not seen.',
    kn: 'ನಂಬಿಕೆಯೋ ನಾವು ನಿರೀಕ್ಷಿಸುವಂಥವುಗಳ ಭರವಸೆಯೂ, ಇನ್ನೂ ಕಣ್ಣಿಗೆ ಕಾಣದವುಗಳ ಮೇಲಿನ ನಿಶ್ಚಯವೂ ಆಗಿದೆ.',
    te: 'విశ్వాసం అంటే ఒక వ్యక్తి నమ్మకంగా ఎదురు చూసే వాటిని గూర్చిన నిశ్చయత. కంటికి కనిపించని వాటి ఉనికి గూర్చిన నమ్మకం.',
    ta: 'விசுவாசமானது நம்பப்படுகிறவைகளின் உறுதியும், காணப்படாதவைகளின் நிச்சயமுமாக இருக்கிறது.' },
  { bookId: 'PSA', chapter: 19, verse: 14,
    en: 'Let the words of my mouth and the meditation of my heart be acceptable in your sight, LORD, my rock, and my redeemer.',
    kn: 'ಯೆಹೋವನೇ ನನ್ನ ಶರಣನೇ, ನನ್ನ ವಿಮೋಚಕನೇ, ನನ್ನ ಮಾತುಗಳೂ ಮತ್ತು ನನ್ನ ಹೃದಯದ ಧ್ಯಾನವೂ ನಿನಗೆ ಸಮರ್ಪಕವಾಗಿರಲಿ.',
    te: 'యెహోవా, నా ఆశ్రయశిలా, నా విమోచకా, నా నోటి మాటలు, నా హృదయ ధ్యానాలు నీ దృష్టికి అంగీకారం అవుతాయి గాక.',
    ta: 'என் கன்மலையும் என் மீட்பருமாகிய யெகோவாவே, என் வாயின் வார்த்தைகளும், என் இருதயத்தின் தியானமும், உமது சமுகத்திற்குப் பிரியமாக இருப்பதாக.' },
  { bookId: 'ISA', chapter: 40, verse: 31,
    en: 'But those who wait for the LORD will renew their strength. They will mount up with wings like eagles. They will run, and not be weary. They will walk, and not faint.',
    kn: 'ಯೆಹೋವನನ್ನು ನಿರೀಕ್ಷಿಸುವವರೋ ಹೊಸ ಬಲವನ್ನು ಹೊಂದುವರು; ಅವರು ಹದ್ದುಗಳಂತೆ ರೆಕ್ಕೆಗಳನ್ನು ಚಾಚಿಕೊಂಡು ಏರುವರು; ಅವರು ಓಡಿ ದಣಿಯರು, ನಡೆದು ಬಳಲರು.',
    te: 'అయితే యెహోవా కోసం కనిపెట్టే వారు నూతన బలం పొందుతారు. వారు పక్షిరాజుల్లాగా రెక్కలు చాపి పైకి ఎగురుతారు. అలసిపోకుండా పరుగెత్తుతారు, సోలిపోకుండా నడిచిపోతారు.',
    ta: 'யெகோவாவுக்குக் காத்திருக்கிறவர்களோ புதுப்பெலன் அடைந்து, கழுகுகளைப்போலச் இறக்கைகளை அடித்து எழும்புவார்கள்; அவர்கள் ஓடினாலும் இளைப்படையமாட்டார்கள், நடந்தாலும் சோர்வடையமாட்டார்கள்.' },
  { bookId: 'PSA', chapter: 27, verse: 1,
    en: 'The LORD is my light and my salvation. Whom shall I fear? The LORD is the strength of my life. Of whom shall I be afraid?',
    kn: 'ಯೆಹೋವನು ನನಗೆ ಬೆಳಕೂ, ರಕ್ಷಕನೂ ಆಗಿದ್ದಾನೆ; ನಾನು ಯಾರಿಗೆ ಭಯಪಟ್ಟೆನು? ಯೆಹೋವನು ನನ್ನ ಪ್ರಾಣದ ಆಧಾರವು; ನಾನು ಯಾರಿಗೆ ಹೆದರೇನು?',
    te: 'యెహోవా నాకు వెలుగు, నాకు రక్షణ. నేను ఎవరికి భయపడాలి? యెహోవా నా ప్రాణానికి ఆశ్రయం, నేను ఎవరికి బెదరాలి?',
    ta: 'யெகோவா என் வெளிச்சமும் என் இரட்சிப்புமானவர், யாருக்குப் பயப்படுவேன்? யெகோவா என் வாழ்வின் அடைக்கலமானவர், யாருக்கு பயப்படுவேன்?' },
  { bookId: 'LAM', chapter: 3, verse: 22,
    en: 'It is because of the LORD’s loving kindnesses that we are not consumed, because his mercies don’t fail.',
    kn: 'ನಾನು ಉಳಿದಿರುವುದು ಒಡಂಬಡಿಕೆಗೆ ಬದ್ಧವಾಗಿರುವ ಆತನ ನಂಬಿಗಸ್ತಿಕೆಯಿಂದಲೇ; ಯೆಹೋವನ ಕೃಪಾವರಗಳ ಕಾರ್ಯಗಳು ನಿಂತುಹೋಗವು.',
    te: 'యెహోవా కృప గలవాడు. ఆయన నిబంధన నమ్మకత్వాన్ని బట్టి మనం ఇంకా పూర్తిగా నాశనం కాలేదు.',
    ta: 'நாம் அழிந்துபோகாமலிருக்கிறது யெகோவாவுடைய கிருபையே, அவருடைய இரக்கங்களுக்கு முடிவில்லை.' }
];

/* v29: the fx canvas starts INSIDE the opaque splash (above its solid
   background, below the splash frame/text) so snow/fireworks show on the
   opening page without Home bleeding through a translucent splash.
   When the splash closes the canvas moves back to <body>, where it sits
   fixed behind app content as before. */
function moveFestivalFxOutOfSplash() {
  if (typeof document === 'undefined' || !document.body) return null;
  var canvas = $('festivalFx');
  if (!canvas) return null;
  if (canvas.parentNode !== document.body) {
    document.body.insertBefore(canvas, document.body.firstChild);
  }
  if (canvas.classList) canvas.classList.remove('in-splash');
  return canvas;
}

function setupSplash() {
  var splash = $('splash');
  if (!splash) return;
  /* One Bible line per opening: random pick, never the same as last time. */
  var lastSplash = lsGet('calvaryBible.lastSplashVerse', -1);
  var splashIdx = Math.floor(Math.random() * SPLASH_VERSES.length);
  if (SPLASH_VERSES.length > 1 && splashIdx === lastSplash) {
    splashIdx = (splashIdx + 1 + Math.floor(Math.random() * (SPLASH_VERSES.length - 1))) % SPLASH_VERSES.length;
  }
  lsSet('calvaryBible.lastSplashVerse', splashIdx);
  var sv = SPLASH_VERSES[splashIdx];
  var fest = currentFestival();
  if (fest) sv = { bookId: fest.festival.bookId, chapter: fest.festival.chapter,
    verse: fest.festival.verse, en: fest.festival.en, kn: fest.festival.kn };
  var splashLang = secondaryLang(); /* English + chosen language */
  if ($('splashVerseEn')) $('splashVerseEn').textContent = sv.en;
  if ($('splashVerseKn')) {
    $('splashVerseKn').textContent = sv[splashLang] || sv.kn;
    $('splashVerseKn').lang = splashLang;
  }
  if ($('splashVerseRef')) {
    $('splashVerseRef').textContent =
      refLabelFor(sv.bookId, sv.chapter, sv.verse, ['en', splashLang]);
  }
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hidden = false;
  function hide() {
    if (hidden) return;
    hidden = true;
    moveFestivalFxOutOfSplash();
    splash.classList.add('is-hidden');
    splash.setAttribute('aria-hidden', 'true');
    setTimeout(function () { splash.style.display = 'none'; }, reduced ? 30 : 520);
    document.removeEventListener('keydown', hide, true);
  }
  splash.addEventListener('click', hide);
  splash.addEventListener('touchstart', hide, { passive: true });
  document.addEventListener('keydown', hide, true);
  setTimeout(hide, 4500); /* time to read the verse; tap/key skips */
  setTimeout(hide, 6500); /* fallback: never block the app */
}

var currentView = 'home';
function showView(name, skipScroll) {
  currentView = name;
  document.body.setAttribute('data-view', name);
  ['home', 'plan', 'more'].forEach(function (v) {
    var el = $('view' + v.charAt(0).toUpperCase() + v.slice(1));
    if (el) el.hidden = v !== name;
  });
  document.querySelectorAll('#bottomNav button').forEach(function (btn) {
    btn.classList.toggle('is-active', btn.getAttribute('data-view') === name);
  });
  if (name === 'plan') renderPlans();
  if (name === 'more') { renderProgress(); renderSaved(); renderFeatures(); }
  if (!skipScroll) window.scrollTo({ top: 0, behavior: 'smooth' });
}
function openRegister() {
  if (!hasBelieverSession()) { openRegisterOverlay(); return; }
  closeRegisterOverlay();
  /* Register form lives at the bottom of the Bible view; expand + scroll to it
     (register-card has scroll-margin-top for the frozen header). */
  if (currentView !== 'bible') showView('bible', true);
  var form = $('registerForm'), toggle = $('registerToggle'), card = $('registerCard');
  if (form && form.hidden) {
    form.hidden = false;
    if (toggle) toggle.setAttribute('aria-expanded', 'true');
  }
  requestAnimationFrame(function () {
    (card || form).scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  /* Focus name only on desktop, so phones don't pop the keyboard over the form. */
  if (window.matchMedia && window.matchMedia('(hover:hover) and (pointer:fine) and (min-width:768px)').matches) {
    setTimeout(function () {
      var name = $('regName');
      if (name) name.focus({ preventScroll: true });
    }, 550);
  }
}
function setupViews() {
  document.querySelectorAll('#bottomNav button').forEach(function (btn) {
    btn.addEventListener('click', function () { showView(btn.getAttribute('data-view')); });
  });
  document.querySelectorAll('[data-goto]').forEach(function (btn) {
    btn.addEventListener('click', function () { showView(btn.getAttribute('data-goto')); });
  });
  document.querySelectorAll('[data-more-target]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      showView('more', true);
      var target = $(btn.getAttribute('data-more-target'));
      if (target) requestAnimationFrame(function () {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });
  });
  var reg = $('homeRegister');
  if (reg) reg.addEventListener('click', openRegister);
  var headerReg = $('headerRegisterBtn');
  if (headerReg) headerReg.addEventListener('click', openRegister);
  showView('home');
}
function openRef(bookId, chapter, verse) {
  showView('bible');
  openChapter(bookId, chapter, verse || null);
}
function refLabelFor(bookId, chapter, verse, langs) {
  var b = BOOK_BY_ID[bookId];
  return langs.map(function (l) {
    return b[l] + ' ' + chapter + (verse ? ':' + verse : '');
  }).join(' · ');
}
function refLabel(bookId, chapter, verse) {
  /* English + chosen second language (all-4 mode: English + Kannada ref,
     verse texts themselves show all four). */
  var langs = selectedLangs();
  if (langs.length > 2) langs = ['en', secondaryLang()];
  return refLabelFor(bookId, chapter, verse, langs);
}

/* saved verses: bookmarks / highlights / notes */
function savedKey() { return 'calvaryBible.savedVerses'; }
function loadSaved() { return lsGet(savedKey(), {}); }
function storeSaved(obj) { lsSet(savedKey(), obj); }
function verseKey(bookId, chapter, verse) { return bookId + '|' + chapter + '|' + verse; }
function verseMarks(bookId, chapter, verse) {
  var all = loadSaved();
  return all[verseKey(bookId, chapter, verse)] || {};
}
function updateSaved(bookId, chapter, verse, patch, verseObj) {
  var all = loadSaved();
  var key = verseKey(bookId, chapter, verse);
  var cur = all[key] || { bookId: bookId, chapter: chapter, verse: verse, en: '', kn: '', te: '', ta: '' };
  if (verseObj) { LANG_ORDER.forEach(function (l) { cur[l] = verseObj[l] || cur[l] || ''; }); }
  Object.keys(patch).forEach(function (k) { cur[k] = patch[k]; });
  cur.ts = Date.now();
  if (!cur.bookmark && !cur.highlight && !cur.note) delete all[key];
  else all[key] = cur;
  storeSaved(all);
  return all[key] || {};
}
function verseActions(v, marks) {
  var bar = document.createElement('div');
  bar.className = 'verse-actions';
  function btn(label, on, fn) {
    var b = document.createElement('button');
    b.type = 'button'; b.innerHTML = label;
    if (on) b.className = 'is-on';
    b.addEventListener('click', function (e) { e.stopPropagation(); fn(); });
    bar.appendChild(b);
    return b;
  }
  btn('⧉ Copy · ನಕಲಿಸಿ', false, function () {
    copyText(verseCopyText(v)).then(
      function () { toast('Verse copied — paste it in WhatsApp ✓'); },
      function () { toast('Could not copy.'); });
  });
  btn((marks.bookmark ? '🔖 Bookmarked' : '🔖 Bookmark') + ' · ಗುರುತು', !!marks.bookmark, function () {
    var now = updateSaved(state.bookId, state.chapter, v.n, { bookmark: !marks.bookmark }, v);
    toast(now.bookmark ? 'Bookmarked ✓' : 'Bookmark removed');
    renderVerses(); scrollToVerse(v.n);
  });
  btn((marks.highlight ? '🖍 Highlighted' : '🖍 Highlight') + ' · ಹೈಲೈಟ್', !!marks.highlight, function () {
    updateSaved(state.bookId, state.chapter, v.n, { highlight: !marks.highlight }, v);
    renderVerses(); scrollToVerse(v.n);
  });
  btn('📝 Note · ಟಿಪ್ಪಣಿ', !!marks.note, function () {
    var text = window.prompt('Note for ' + refLabel(state.bookId, state.chapter, v.n) +
      '\nಟಿಪ್ಪಣಿ ಬರೆಯಿರಿ (empty = delete):', marks.note || '');
    if (text === null) return;
    updateSaved(state.bookId, state.chapter, v.n, { note: text.trim() }, v);
    toast(text.trim() ? 'Note saved ✓' : 'Note deleted');
    renderVerses(); scrollToVerse(v.n);
  });
  btn('🔊 Read · ಓದಿ', false, function () { speakItems(verseSpeechItems(v)); });
  btn('🖼 Image · ಚಿತ್ರ', false, function () {
    shareVerseImage({ bookId: state.bookId, chapter: state.chapter, verse: v.n,
                      en: v.en, kn: v.kn, te: v.te, ta: v.ta });
  });
  return bar;
}

/* study progress */
function todayKey(d) {
  d = d || new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
function markChapterRead(bookId, chapter) {
  var p = lsGet('calvaryBible.progress', { chapters: {}, days: {} });
  p.chapters[bookId + '|' + chapter] = true;
  p.days[todayKey()] = true;
  lsSet('calvaryBible.progress', p);
}
function studyStats() {
  var p = lsGet('calvaryBible.progress', { chapters: {}, days: {} });
  var streak = 0;
  var d = new Date();
  if (!p.days[todayKey(d)]) d.setDate(d.getDate() - 1);
  while (p.days[todayKey(d)]) { streak++; d.setDate(d.getDate() - 1); }
  return { chapters: Object.keys(p.chapters).length, days: Object.keys(p.days).length, streak: streak };
}
function renderProgress() {
  var el = $('progressBox');
  if (!el) return;
  var s = studyStats();
  el.innerHTML = '<div class="stat-grid">' +
    '<div><strong>' + s.chapters + '</strong><span>Chapters read<br>ಓದಿದ ಅಧ್ಯಾಯಗಳು</span></div>' +
    '<div><strong>' + s.streak + '</strong><span>Day streak<br>ದಿನಗಳ ಸರಣಿ</span></div>' +
    '<div><strong>' + s.days + '</strong><span>Reading days<br>ಓದಿದ ದಿನಗಳು</span></div></div>' +
    '<p>Keep reading daily. God bless you! · ಪ್ರತಿದಿನ ಓದುತ್ತಿರಿ. ದೇವರು ಆಶೀರ್ವದಿಸಲಿ!</p>';
}

/* Promise Word of 2027 (given 2027-01-01) */
var PROMISE_2027 = {
  year: 2027, bookId: 'JOB', chapter: 42, verse: 12,
  refEn: 'Job 42:12', refKn: 'ಯೋಬ 42:12',
  en: 'So the LORD blessed the latter end of Job more than his beginning. He had fourteen thousand sheep, six thousand camels, one thousand yoke of oxen, and a thousand female donkeys.',
  kn: 'ಯೆಹೋವನು ಯೋಬನ ಮೊದಲನೆಯ ಸ್ಥಿತಿಗಿಂತಲೂ ಅವನ ಕಡೆಯ ಸ್ಥಿತಿಯನ್ನು ಹೀಗೆ ಹೆಚ್ಚಾಗಿ ಆಶೀರ್ವದಿಸಿದನು. ಅವನಿಗೆ ಹದಿನಾಲ್ಕು ಸಾವಿರ ಕುರಿಗಳೂ, ಆರು ಸಾವಿರ ಒಂಟೆಗಳೂ, ಒಂದು ಸಾವಿರ ಜೋಡಿ ಎತ್ತುಗಳೂ, ಒಂದು ಸಾವಿರ ಹೆಣ್ಣುಕತ್ತೆಗಳೂ ಉಂಟಾದವು.',
  church: 'Calvary AG Church, Hoskote'
};
function promise2027Text() {
  return '✦ Promise Word of 2027 · 2027ರ ವಾಗ್ದಾನ ವಾಕ್ಯ ✦\n' +
    '📖 ' + PROMISE_2027.refEn + ' · ' + PROMISE_2027.refKn + '\n' +
    PROMISE_2027.en + '\n' + PROMISE_2027.kn + '\n' +
    '— ' + PROMISE_2027.church;
}
function setupPromise2027() {
  var open = function () { openRef(PROMISE_2027.bookId, PROMISE_2027.chapter, PROMISE_2027.verse); };
  var copy = function () {
    copyText(promise2027Text()).then(
      function () { toast('Promise Word copied ✓'); },
      function () { toast('Could not copy.'); });
  };
  ['promiseOpen', 'promiseOpenMore'].forEach(function (id) {
    if ($(id)) $(id).addEventListener('click', open);
  });
  ['promiseCopy', 'promiseCopyMore'].forEach(function (id) {
    if ($(id)) $(id).addEventListener('click', copy);
  });
  if ($('promiseShare')) $('promiseShare').addEventListener('click', function () {
    if (navigator.share) {
      navigator.share({ title: 'Promise Word of 2027 — Job 42:12', text: promise2027Text() }).catch(function () {});
    } else copy();
  });
  /* Tapping the Home card itself (outside its buttons) also opens Job 42. */
  var card = $('promise2027Card');
  if (card) card.addEventListener('click', function (e) {
    if (e.target && e.target.closest && e.target.closest('button')) return;
    open();
  });
}

/* home: daily verse + morning prayer */
var DAILY_VERSES = [
  ['PSA',118,24],['JHN',3,16],['PHP',4,13],['ISA',41,10],['JER',29,11],
  ['PSA',23,1],['PRO',3,5],['ROM',8,28],['JOS',1,9],['PSA',46,1],
  ['MAT',11,28],['JHN',14,27],['PSA',121,2],['LAM',3,22],['HEB',11,1],
  ['GAL',5,22],['EPH',2,8],['PSA',19,14],['ISA',40,31],['MIC',6,8],
  ['JHN',15,5],['ROM',15,13],['PSA',27,1],['DEU',31,8],['MAT',6,33],
  ['PHP',4,6],['PSA',90,12],['1CO',13,4],['JAS',1,5],['PSA',37,5],['REV',21,4]
];
var dailyVerse = null;
var dailyRefParts = null;
function renderDaily() {
  if (!dailyRefParts) return;
  $('dailyRef').textContent = refLabel(dailyRefParts[0], dailyRefParts[1], dailyRefParts[2]);
  LANG_ORDER.forEach(function (lang) {
    var el = $('daily' + lang.charAt(0).toUpperCase() + lang.slice(1));
    if (!el) return;
    var show = dailyVerse && selectedLangs().indexOf(lang) !== -1 && dailyVerse[lang];
    el.hidden = !show;
    el.textContent = show ? dailyVerse[lang] : '';
  });
}
function refreshDaily() {
  if (!dailyRefParts) return;
  var ref = dailyRefParts;
  var cached = readChapterCache(ref[0], ref[1]);
  var show = function (verses) {
    var v = verses.filter(function (x) { return x.n === ref[2]; })[0];
    if (!v) return;
    dailyVerse = { bookId: ref[0], chapter: ref[1], verse: ref[2],
                   en: v.en || '', kn: v.kn || '', te: v.te || '', ta: v.ta || '' };
    renderDaily();
  };
  if (cached) show(cached.verses);
  /* Fetch if any selected language is missing from what we have. */
  var missing = !dailyVerse || selectedLangs().some(function (l) { return !dailyVerse[l]; });
  if (!missing) { renderDaily(); return; }
  loadChapter(ref[0], ref[1]).then(function (data) {
    writeChapterCache(ref[0], ref[1], { verses: data.verses, headings: data.headings });
    /* merge fetched langs into cached verse texts */
    var merged = readChapterCache(ref[0], ref[1]);
    show(merged ? merged.verses : data.verses);
  }).catch(function () {
    if (!dailyVerse) $('dailyEn').textContent = 'Tap Open in Bible to read today’s verse.';
  });
}
function dayOfYear() {
  var now = new Date();
  var start = new Date(now.getFullYear(), 0, 0);
  return Math.floor((now - start) / 86400000);
}
function setupHome() {
  setupPromise2027();
  var ref = DAILY_VERSES[dayOfYear() % DAILY_VERSES.length];
  dailyRefParts = ref;
  renderDaily();
  refreshDaily();
  $('dailyOpen').addEventListener('click', function () { openRef(ref[0], ref[1], ref[2]); });
  $('dailyRead').addEventListener('click', function () {
    if (!dailyVerse) { openRef(ref[0], ref[1], ref[2]); return; }
    speakItems(verseSpeechItems(dailyVerse));
  });
  function dailyText() {
    if (!dailyVerse) return refLabel(ref[0], ref[1], ref[2]);
    var lines = ['📖 ' + refLabel(ref[0], ref[1], ref[2])];
    selectedLangs().forEach(function (lang) {
      if (dailyVerse[lang]) lines.push(dailyVerse[lang]);
    });
    lines.push('— Calvary AG Church, Hoskote');
    return lines.join('\n');
  }
  $('dailyCopy').addEventListener('click', function () {
    copyText(dailyText()).then(function () { toast('Daily verse copied ✓'); });
  });
  $('dailyShare').addEventListener('click', function () {
    if (navigator.share) {
      navigator.share({ title: 'Calvary Bible — Verse of the Day', text: dailyText() }).catch(function () {});
    } else {
      copyText(dailyText()).then(function () { toast('Copied — paste to share ✓'); });
    }
  });
  $('dailyImage').addEventListener('click', function () {
    if (!dailyVerse) { toast('Verse is still loading…'); return; }
    shareVerseImage(dailyVerse);
  });

  renderDailyPrayer();
  $('prayerStart').addEventListener('click', function () {
    $('prayerBody').hidden = false;
    $('prayerBody').scrollIntoView({ behavior: 'smooth', block: 'center' });
  });
  $('prayerRead').addEventListener('click', function () {
    var dp = todaysPrayer();
    speakItems([{ text: dp.morningEn, lang: 'en-IN' }, { text: dp.morningKn, lang: 'kn-IN' }]);
  });
  $('eveningPrayerRead').addEventListener('click', function () {
    var dp = todaysPrayer();
    speakItems([{ text: dp.eveningEn, lang: 'en-IN' }, { text: dp.eveningKn, lang: 'kn-IN' }]);
  });
  $('prayerVerse').addEventListener('click', function () {
    var dp = todaysPrayer();
    if (dp.bookId) openRef(dp.bookId, dp.chapter, dp.verse);
  });
}

/* reading plans */
function planDaysFromRefs(refs) {
  return refs.map(function (r, i) {
    return { day: i + 1, refs: [r] };
  });
}
function chapterList(books) {
  var list = [];
  books.forEach(function (b) {
    for (var c = 1; c <= b.chapters; c++) list.push([b.id, c]);
  });
  return list;
}
function groupedPlanDays(chapters, totalDays) {
  var days = [];
  var per = chapters.length / totalDays;
  for (var d = 0; d < totalDays; d++) {
    var from = Math.floor(d * per);
    var to = Math.floor((d + 1) * per);
    if (to <= from) to = from + 1;
    days.push({ day: d + 1, refs: chapters.slice(from, Math.min(to, chapters.length)) });
  }
  return days.filter(function (d) { return d.refs.length; });
}
var PLANS = [
  { id: 'true-love-7', cat: 'Love', icon: '❤️', title: 'True Love', titleKn: 'ನಿಜವಾದ ಪ್ರೀತಿ',
    desc: '7 days in God’s love for you and your family.', descKn: 'ದೇವರ ಪ್ರೀತಿಯಲ್ಲಿ 7 ದಿನಗಳು.',
    days: planDaysFromRefs([['JHN',3],['1CO',13],['ROM',8],['1JN',4],['PSA',136],['EPH',3],['SNG',2]]) },
  { id: 'family-blessing-7', cat: 'Family', icon: '🏠', title: 'Family Blessing', titleKn: 'ಕುಟುಂಬ ಆಶೀರ್ವಾದ',
    desc: '7 days of blessing, unity and prayer for the home.', descKn: 'ಮನೆಗಾಗಿ ಆಶೀರ್ವಾದ ಮತ್ತು ಪ್ರಾರ್ಥನೆಯ 7 ದಿನಗಳು.',
    days: planDaysFromRefs([['JOS',24],['PSA',127],['PSA',128],['PRO',22],['EPH',5],['COL',3],['DEU',6]]) },
  { id: 'peace-anxiety-7', cat: 'Anxiety', icon: '🕊️', title: 'Peace for Anxiety', titleKn: 'ಚಿಂತೆಗೆ ಶಾಂತಿ',
    desc: '7 days of peace when the heart is worried.', descKn: 'ಹೃದಯ ಚಿಂತೆಯಲ್ಲಿದ್ದಾಗ ಶಾಂತಿಯ 7 ದಿನಗಳು.',
    days: planDaysFromRefs([['PSA',23],['PHP',4],['ISA',41],['MAT',6],['JHN',14],['PSA',46],['1PE',5]]) },
  { id: 'nt-90', cat: 'Whole Bible', icon: '✝', title: 'New Testament in 90 Days', titleKn: '90 ದಿನಗಳಲ್ಲಿ ಹೊಸ ಒಡಂಬಡಿಕೆ',
    desc: 'Read Matthew to Revelation in about 90 days.', descKn: 'ಮತ್ತಾಯದಿಂದ ಪ್ರಕಟನೆಯವರೆಗೆ ಸುಮಾರು 90 ದಿನಗಳಲ್ಲಿ ಓದಿ.',
    days: groupedPlanDays(chapterList(BOOKS.filter(function (b) { return b.testament === 'NT'; })), 90) },
  { id: 'whole-bible-year', cat: 'Whole Bible', icon: '📖', title: 'Whole Bible in a Year', titleKn: 'ಒಂದು ವರ್ಷದಲ್ಲಿ ಸಂಪೂರ್ಣ ಬೈಬಲ್',
    desc: 'Genesis to Revelation in 365 days, a few chapters daily.', descKn: 'ಆದಿಕಾಂಡದಿಂದ ಪ್ರಕಟನೆಯವರೆಗೆ 365 ದಿನಗಳಲ್ಲಿ ಓದಿ.',
    days: groupedPlanDays(chapterList(BOOKS), 365) }
];
var planCat = 'All';
var openPlanId = null;
function planProgress() { return lsGet('calvaryBible.plans', {}); }
function savePlanProgress(p) { lsSet('calvaryBible.plans', p); }
function planStats(plan) {
  var p = planProgress()[plan.id] || {};
  var done = Object.keys(p.done || {}).filter(function (k) { return p.done[k]; }).length;
  return { started: !!p.started, done: done, total: plan.days.length,
           pct: plan.days.length ? Math.round(done * 100 / plan.days.length) : 0 };
}
function planCard(plan) {
  var st = planStats(plan);
  var card = document.createElement('div');
  card.className = 'plan-card';
  card.innerHTML = '<h4></h4><p class="plan-desc"></p>' +
    '<div class="progress-track"><div class="progress-fill" style="width:' + st.pct + '%"></div></div>' +
    '<p>' + plan.days.length + ' days · ದಿನಗಳು · ' + st.done + '/' + st.total +
    ' done · ಮುಗಿದಿದೆ · ' + st.pct + '%</p>';
  card.querySelector('h4').textContent = plan.icon + ' ' + plan.title + ' · ' + plan.titleKn;
  card.querySelector('.plan-desc').textContent = plan.desc + ' ' + plan.descKn;
  var btn = document.createElement('button');
  btn.type = 'button'; btn.className = 'plan-open';
  btn.textContent = (st.started ? 'Continue · ಮುಂದುವರಿಸಿ' : 'Start plan · ಆರಂಭಿಸಿ');
  btn.addEventListener('click', function () {
    var p = planProgress();
    if (!p[plan.id]) p[plan.id] = { started: true, done: {} };
    p[plan.id].started = true;
    savePlanProgress(p);
    openPlanId = plan.id;
    renderPlans();
    $('planDetail').scrollIntoView({ behavior: 'smooth' });
  });
  card.appendChild(btn);
  return card;
}
function renderPlans() {
  var cats = ['All', 'Love', 'Family', 'Anxiety', 'Whole Bible'];
  var catBox = $('planCats');
  catBox.innerHTML = '';
  cats.forEach(function (cat) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'chip' + (planCat === cat ? ' is-active' : '');
    b.textContent = cat;
    b.addEventListener('click', function () { planCat = cat; renderPlans(); });
    catBox.appendChild(b);
  });
  var mine = $('myPlans');
  mine.innerHTML = '';
  var started = PLANS.filter(function (p) { return planStats(p).started; });
  if (!started.length) {
    mine.innerHTML = '<p class="empty-note">No plan started yet. Choose a plan below. · ಇನ್ನೂ ಯೋಜನೆ ಆರಂಭಿಸಿಲ್ಲ.</p>';
  } else {
    started.forEach(function (p) { mine.appendChild(planCard(p)); });
  }
  var list = $('planList');
  list.innerHTML = '';
  PLANS.filter(function (p) { return planCat === 'All' || p.cat === planCat; })
    .forEach(function (p) { list.appendChild(planCard(p)); });
  renderPlanDetail();
}
function renderPlanDetail() {
  var box = $('planDetail');
  box.innerHTML = '';
  if (!openPlanId) return;
  var plan = PLANS.filter(function (p) { return p.id === openPlanId; })[0];
  if (!plan) return;
  var prog = planProgress();
  var done = (prog[plan.id] && prog[plan.id].done) || {};
  var title = document.createElement('h3');
  title.className = 'view-subtitle';
  title.textContent = plan.icon + ' ' + plan.title + ' · ' + plan.titleKn;
  box.appendChild(title);
  plan.days.forEach(function (d) {
    var row = document.createElement('div');
    row.className = 'plan-day' + (done[d.day] ? ' is-done' : '');
    var refsText = d.refs.map(function (r) { return refLabel(r[0], r[1], null); }).join('  •  ');
    row.innerHTML = '<input type="checkbox" aria-label="Mark day complete">' +
      '<div class="day-main"><strong>Day ' + d.day + ' · ದಿನ ' + d.day + '</strong><span></span></div>' +
      '<button type="button">Read · ಓದಿ</button>';
    row.querySelector('span').textContent = refsText;
    var check = row.querySelector('input');
    check.checked = !!done[d.day];
    check.addEventListener('change', function () {
      var p = planProgress();
      if (!p[plan.id]) p[plan.id] = { started: true, done: {} };
      p[plan.id].done[d.day] = check.checked;
      savePlanProgress(p);
      renderPlans();
    });
    row.querySelector('button').addEventListener('click', function () {
      openRef(d.refs[0][0], d.refs[0][1], null);
    });
    box.appendChild(row);
  });
}
function setupPlans() { /* rendered when Plan view opens */ }

/* more: quiz, facts, saved lists */
var QUIZ = [
  { q:'Who built the ark?', qkn:'ನಾವೆಯನ್ನು ಕಟ್ಟಿದವರು ಯಾರು?', o:[['Noah','ನೋಹ'],['Moses','ಮೋಶೆ'],['Abraham','ಅಬ್ರಹಾಮ']], a:0, ref:'Genesis 6 · ಆದಿಕಾಂಡ 6' },
  { q:'Where was Jesus born?', qkn:'ಯೇಸು ಎಲ್ಲಿ ಜನಿಸಿದರು?', o:[['Nazareth','ನಜರೇತ್'],['Bethlehem','ಬೆತ್ಲೆಹೇಮ್'],['Jerusalem','ಯೆರೂಸಲೇಮ್']], a:1, ref:'Matthew 2 · ಮತ್ತಾಯ 2' },
  { q:'How many books are in the Bible?', qkn:'ಬೈಬಲ್‌ನಲ್ಲಿ ಎಷ್ಟು ಪುಸ್ತಕಗಳಿವೆ?', o:[['39','39'],['27','27'],['66','66']], a:2, ref:'39 OT + 27 NT' },
  { q:'Who led Israel out of Egypt?', qkn:'ಇಸ್ರಾಯೇಲರನ್ನು ಐಗುಪ್ತದಿಂದ ಕರೆತಂದವರು ಯಾರು?', o:[['Joshua','ಯೆಹೋಶುವ'],['Moses','ಮೋಶೆ'],['David','ದಾವೀದ']], a:1, ref:'Exodus · ವಿಮೋಚನಕಾಂಡ' },
  { q:'Which king wrote many Psalms?', qkn:'ಅನೇಕ ಕೀರ್ತನೆಗಳನ್ನು ಬರೆದ ಅರಸ ಯಾರು?', o:[['Solomon','ಸೊಲೊಮೋನ'],['Saul','ಸೌಲ'],['David','ದಾವೀದ']], a:2, ref:'Psalms · ಕೀರ್ತನೆಗಳು' },
  { q:'Jesus turned water into what?', qkn:'ಯೇಸು ನೀರನ್ನು ಏನಾಗಿ ಮಾಡಿದರು?', o:[['Wine','ದ್ರಾಕ್ಷಾರಸ'],['Oil','ಎಣ್ಣೆ'],['Milk','ಹಾಲು']], a:0, ref:'John 2 · ಯೋಹಾನ 2' },
  { q:'How many disciples did Jesus choose?', qkn:'ಯೇಸು ಎಷ್ಟು ಶಿಷ್ಯರನ್ನು ಆರಿಸಿದರು?', o:[['10','10'],['12','12'],['7','7']], a:1, ref:'Matthew 10 · ಮತ್ತಾಯ 10' },
  { q:'Who was swallowed by a great fish?', qkn:'ದೊಡ್ಡ ಮೀನು ನುಂಗಿದವರು ಯಾರು?', o:[['Jonah','ಯೋನ'],['Peter','ಪೇತ್ರ'],['Paul','ಪೌಲ']], a:0, ref:'Jonah 1 · ಯೋನ 1' },
  { q:'On which day did Jesus rise?', qkn:'ಯೇಸು ಯಾವ ದಿನ ಎದ್ದರು?', o:[['First day','ಮೊದಲ ದಿನ'],['Second day','ಎರಡನೇ ದಿನ'],['Third day','ಮೂರನೇ ದಿನ']], a:2, ref:'Luke 24 · ಲೂಕ 24' },
  { q:'What is the last book of the Bible?', qkn:'ಬೈಬಲ್‌ನ ಕೊನೆಯ ಪುಸ್ತಕ ಯಾವುದು?', o:[['Jude','ಯೂದನು'],['Revelation','ಪ್ರಕಟನೆ'],['Hebrews','ಇಬ್ರಿಯರಿಗೆ']], a:1, ref:'Revelation · ಪ್ರಕಟನೆ' }
];
var quizState = { i: 0, score: 0, answered: false };
function renderQuiz() {
  var box = $('quizBox');
  box.hidden = false;
  if (quizState.i >= QUIZ.length) {
    box.innerHTML = '<h2>❓ Quiz · ಪ್ರಶ್ನೋತ್ತರ</h2><p><strong>Score: ' + quizState.score + '/' +
      QUIZ.length + '</strong> · ಅಂಕಗಳು</p><p>God bless you! · ದೇವರು ಆಶೀರ್ವದಿಸಲಿ!</p>';
    var again = document.createElement('button');
    again.type = 'button'; again.className = 'primary-wide'; again.textContent = 'Play again · ಮತ್ತೆ ಆಡಿ';
    again.addEventListener('click', function () {
      quizState = { i: 0, score: 0, answered: false }; renderQuiz();
    });
    box.appendChild(again);
    return;
  }
  var item = QUIZ[quizState.i];
  quizState.answered = false;
  box.innerHTML = '<h2>❓ Quiz · ಪ್ರಶ್ನೋತ್ತರ</h2><p>Question ' + (quizState.i + 1) + '/' +
    QUIZ.length + ' · Score ' + quizState.score + '</p><p><strong></strong></p><p lang="kn"></p>' +
    '<div class="quiz-options"></div><p class="quiz-feedback"></p>';
  box.querySelectorAll('p')[1].querySelector('strong').textContent = item.q;
  box.querySelectorAll('p')[2].textContent = item.qkn;
  var opts = box.querySelector('.quiz-options');
  item.o.forEach(function (opt, idx) {
    var b = document.createElement('button');
    b.type = 'button';
    b.textContent = opt[0] + ' · ' + opt[1];
    b.addEventListener('click', function () {
      if (quizState.answered) return;
      quizState.answered = true;
      var correct = idx === item.a;
      if (correct) quizState.score++;
      b.classList.add(correct ? 'is-correct' : 'is-wrong');
      opts.children[item.a].classList.add('is-correct');
      box.querySelector('.quiz-feedback').textContent =
        (correct ? '✓ Correct! · ಸರಿ! ' : '✗ Not correct. · ಸರಿಯಲ್ಲ. ') + item.ref;
      var next = document.createElement('button');
      next.type = 'button'; next.className = 'primary-wide';
      next.textContent = quizState.i === QUIZ.length - 1 ? 'See score · ಅಂಕ ನೋಡಿ' : 'Next · ಮುಂದೆ';
      next.addEventListener('click', function () { quizState.i++; renderQuiz(); });
      box.appendChild(next);
    });
    opts.appendChild(b);
  });
}
var FACTS = [
  ['The Bible has 66 books: 39 in the Old Testament and 27 in the New Testament.','ಬೈಬಲ್‌ನಲ್ಲಿ 66 ಪುಸ್ತಕಗಳಿವೆ: ಹಳೆಯ ಒಡಂಬಡಿಕೆಯಲ್ಲಿ 39, ಹೊಸದರಲ್ಲಿ 27.'],
  ['Psalm 119 is the longest chapter in the Bible, with 176 verses.','ಕೀರ್ತನೆ 119 ಬೈಬಲ್‌ನ ಅತಿ ದೊಡ್ಡ ಅಧ್ಯಾಯ, 176 ವಚನಗಳಿವೆ.'],
  ['The shortest verse in many English Bibles is “Jesus wept” (John 11:35).','“ಯೇಸು ಕಣ್ಣೀರು ಸುರಿಸಿದರು” (ಯೋಹಾನ 11:35) ಅತಿ ಚಿಕ್ಕ ವಚನಗಳಲ್ಲಿ ಒಂದು.'],
  ['Genesis means “beginning”.','ಆದಿಕಾಂಡ ಎಂದರೆ “ಆರಂಭ”.'],
  ['Bethlehem means “house of bread”.','ಬೆತ್ಲೆಹೇಮ್ ಎಂದರೆ “ರೊಟ್ಟಿಯ ಮನೆ”.'],
  ['The Bible was written over about 1,500 years by many authors, led by God.','ಬೈಬಲ್ ಸುಮಾರು 1,500 ವರ್ಷಗಳಲ್ಲಿ ಅನೇಕ ಲೇಖಕರಿಂದ ಬರೆಯಲ್ಪಟ್ಟಿತು.'],
  ['Jesus prayed early in the morning (Mark 1:35).','ಯೇಸು ಬೆಳಗ್ಗೆ ಬೇಗ ಪ್ರಾರ್ಥಿಸಿದರು (ಮಾರ್ಕ 1:35).'],
  ['The first miracle of Jesus was at a wedding in Cana (John 2).','ಯೇಸುವಿನ ಮೊದಲ ಅದ್ಭುತ ಕಾನಾ ಊರಿನ ಮದುವೆಯಲ್ಲಿ ನಡೆಯಿತು (ಯೋಹಾನ 2).'],
  ['David was a shepherd before he became king.','ದಾವೀದ ಅರಸನಾಗುವ ಮೊದಲು ಕುರುಬನಾಗಿದ್ದನು.'],
  ['The book of Acts tells how the church began and grew.','ಅಪೊಸ್ತಲರ ಕೃತ್ಯಗಳು ಸಭೆ ಹೇಗೆ ಆರಂಭವಾಗಿ ಬೆಳೆಯಿತು ಎಂದು ಹೇಳುತ್ತದೆ.'],
  ['“Amen” means “so be it” / truly.','“ಆಮೆನ್” ಎಂದರೆ “ಹಾಗೆಯೇ ಆಗಲಿ”.'],
  ['Mount Ararat is where Noah’s ark rested (Genesis 8:4).','ನೋಹನ ನಾವೆ ಅರಾರತ್ ಬೆಟ್ಟದ ಮೇಲೆ ನಿಂತಿತು (ಆದಿಕಾಂಡ 8:4).'],
  ['Paul wrote many letters to churches in the New Testament.','ಪೌಲನು ಹೊಸ ಒಡಂಬಡಿಕೆಯಲ್ಲಿ ಸಭೆಗಳಿಗೆ ಅನೇಕ ಪತ್ರಗಳನ್ನು ಬರೆದನು.'],
  ['The last word of the Bible is “Amen” (Revelation 22:21).','ಬೈಬಲ್‌ನ ಕೊನೆಯ ಮಾತು “ಆಮೆನ್” (ಪ್ರಕಟನೆ 22:21).']
];
var factIndex = null;
function renderFact() {
  if (factIndex === null) factIndex = dayOfYear() % FACTS.length;
  var f = FACTS[factIndex % FACTS.length];
  var box = $('factBox');
  box.hidden = false;
  box.innerHTML = '<h2>💡 Did You Know? · <span lang="kn">ನಿಮಗೆ ತಿಳಿದಿದೆಯೇ?</span></h2><p></p><p lang="kn"></p>';
  box.querySelectorAll('p')[0].textContent = f[0];
  box.querySelectorAll('p')[1].textContent = f[1];
  var next = document.createElement('button');
  next.type = 'button'; next.className = 'primary-wide'; next.textContent = 'Next fact · ಮುಂದಿನ ವಿಷಯ';
  next.addEventListener('click', function () { factIndex++; renderFact(); });
  box.appendChild(next);
}
var savedTab = 'notes';
function renderSaved() {
  var box = $('savedList');
  if (!box) return;
  document.querySelectorAll('#savedTabs button').forEach(function (b) {
    b.classList.toggle('is-active', b.getAttribute('data-saved') === savedTab);
  });
  var all = loadSaved();
  var items = Object.keys(all).map(function (k) { return all[k]; }).filter(function (x) {
    if (savedTab === 'notes') return !!x.note;
    if (savedTab === 'bookmarks') return !!x.bookmark;
    return !!x.highlight;
  }).sort(function (a, b) { return (b.ts || 0) - (a.ts || 0); });
  box.innerHTML = '';
  if (!items.length) {
    box.innerHTML = '<p class="empty-note">Nothing here yet. Tap a verse in Bible and add ' +
      (savedTab === 'notes' ? 'a note' : savedTab === 'bookmarks' ? 'a bookmark' : 'a highlight') +
      '. · ಇನ್ನೂ ಏನೂ ಇಲ್ಲ.</p>';
    return;
  }
  items.forEach(function (x) {
    var card = document.createElement('div');
    card.className = 'saved-card';
    card.innerHTML = '<h4></h4><div class="saved-texts"></div>' +
      (x.note ? '<p class="verse-note"></p>' : '') +
      '<div class="saved-actions"><button type="button" class="saved-open">Open · ತೆರೆಯಿರಿ</button>' +
      '<button type="button" class="saved-del">Delete · ಅಳಿಸಿ</button></div>';
    card.querySelector('h4').textContent = refLabel(x.bookId, x.chapter, x.verse);
    var savedTexts = card.querySelector('.saved-texts');
    var shown = selectedLangs().filter(function (l) { return x[l]; });
    if (!shown.length) shown = ['en', 'kn'].filter(function (l) { return x[l]; });
    shown.forEach(function (l) {
      var para = document.createElement('p');
      para.className = 'saved-' + l; para.lang = l; para.textContent = x[l];
      savedTexts.appendChild(para);
    });
    if (x.note) card.querySelector('.verse-note').textContent = '📝 ' + x.note;
    card.querySelector('.saved-open').addEventListener('click', function () {
      openRef(x.bookId, x.chapter, x.verse);
    });
    card.querySelector('.saved-del').addEventListener('click', function () {
      var patch = {};
      if (savedTab === 'notes') patch.note = '';
      else if (savedTab === 'bookmarks') patch.bookmark = false;
      else patch.highlight = false;
      updateSaved(x.bookId, x.chapter, x.verse, patch, null);
      renderSaved();
      if (state.bookId === x.bookId && state.chapter === x.chapter) renderVerses();
    });
    box.appendChild(card);
  });
}
function setupMore() {
  $('quizTile').addEventListener('click', function () {
    quizState = { i: 0, score: 0, answered: false };
    renderQuiz();
    $('quizBox').scrollIntoView({ behavior: 'smooth' });
  });
  $('factTile').addEventListener('click', function () {
    renderFact();
    $('factBox').scrollIntoView({ behavior: 'smooth' });
  });
  document.querySelectorAll('#savedTabs button').forEach(function (b) {
    b.addEventListener('click', function () {
      savedTab = b.getAttribute('data-saved');
      renderSaved();
    });
  });
}

/* reader chrome: index/settings/floating, existing theme */
function setupReaderChrome() {
  $('indexBtn').addEventListener('click', function () { openIndex('books'); });
  $('readerBookmark').addEventListener('click', function () {
    if (!state.verses.length) return;
    var n = state.verse || state.verses[0].n;
    var v = state.verses.filter(function (x) { return x.n === n; })[0];
    var marks = verseMarks(state.bookId, state.chapter, n);
    var now = updateSaved(state.bookId, state.chapter, n, { bookmark: !marks.bookmark }, v);
    selectVerse(n, false);
    toast(now.bookmark ? 'Bookmarked ✓' : 'Bookmark removed');
    renderVerses(); scrollToVerse(n);
  });
  var readRow = document.querySelector('.read-row');
  if (readRow) $('settingsRead').appendChild(readRow);
  var fontBox = document.querySelector('.text-size');
  if (fontBox) $('settingsFont').appendChild(fontBox);
  $('settingsBtn').addEventListener('click', function () { $('settingsOverlay').hidden = false; });
  $('settingsClose').addEventListener('click', function () { $('settingsOverlay').hidden = true; });
  $('settingsOverlay').addEventListener('click', function (e) {
    if (e.target === $('settingsOverlay')) $('settingsOverlay').hidden = true;
  });
  /* Hide floating quick actions while inline Prev/Next chapter nav is on
     screen, so they never overlap the Next button or chapter title. */
  var floatBox = document.querySelector('.floating-actions');
  var chapterNavs = document.querySelectorAll('.chapter-nav');
  if (floatBox && chapterNavs.length && 'IntersectionObserver' in window) {
    var navSeen = new Set();
    var navObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) navSeen.add(entry.target);
        else navSeen.delete(entry.target);
      });
      floatBox.classList.toggle('nav-visible', navSeen.size > 0);
    }, { threshold: 0.05 });
    chapterNavs.forEach(function (nav) { navObserver.observe(nav); });
  }
  $('floatPrev').addEventListener('click', function () { stepChapter(-1); });
  $('floatNext').addEventListener('click', function () { stepChapter(1); });
  $('floatListen').addEventListener('click', function () {
    if (speechActive) { togglePauseReading(); return; }
    $('readChapterBtn').click();
  });
}



/* Daily prayers + kids stories (original content, EN + KN) */
// Calvary Bible app (Calvary AG Church, Hoskote Malur) - draft content data.
// Original prayers and original retellings for children, in English and Kannada.
// Parent to integrate; this file only declares the two data arrays below.

var DAILY_PRAYERS = [
  {
    titleEn: 'Thanksgiving',
    titleKn: 'ಕೃತಜ್ಞತಾಸ್ತುತಿ',
    morningEn: 'Lord, thank You for waking me to a new day and for Your mercy that never ends. Fill my heart with praise today, and help me notice Your goodness in every small moment.',
    morningKn: 'ಕರ್ತನೇ, ಹೊಸ ದಿನಕ್ಕೆ ನನ್ನನ್ನು ಎಬ್ಬಿಸಿದ್ದಕ್ಕಾಗಿ ಮತ್ತು ಎಂದಿಗೂ ಕೊನೆಗೊಳ್ಳದ ನಿನ್ನ ಕರುಣೆಗಾಗಿ ನಿನಗೆ ಸ್ತೋತ್ರ. ಇಂದು ನನ್ನ ಹೃದಯವನ್ನು ಸ್ತುತಿಯಿಂದ ತುಂಬು, ಪ್ರತಿಯೊಂದು ಸಣ್ಣ ಕ್ಷಣದಲ್ಲಿಯೂ ನಿನ್ನ ಒಳ್ಳೆಯತನವನ್ನು ಗುರುತಿಸಲು ನನಗೆ ಸಹಾಯ ಮಾಡು.',
    eveningEn: 'Father, thank You for carrying me through this day and for every blessing I received. I place my worries in Your hands and rest tonight with a grateful heart.',
    eveningKn: 'ತಂದೆಯೇ, ಈ ದಿನ ಪೂರ್ತಿ ನನ್ನನ್ನು ಕಾಪಾಡಿದ್ದಕ್ಕಾಗಿ ಮತ್ತು ನಾನು ಪಡೆದ ಪ್ರತಿಯೊಂದು ಆಶೀರ್ವಾದಕ್ಕಾಗಿ ನಿನಗೆ ಸ್ತೋತ್ರ. ನನ್ನ ಚಿಂತೆಗಳನ್ನು ನಿನ್ನ ಕೈಗಳಲ್ಲಿ ಇಟ್ಟು, ಕೃತಜ್ಞತೆಯ ಹೃದಯದಿಂದ ಈ ರಾತ್ರಿ ವಿಶ್ರಾಂತಿ ಪಡೆಯುತ್ತೇನೆ.',
    refEn: 'Psalm 5:3',
    refKn: 'ಕೀರ್ತನೆಗಳು 5:3'
  },
  {
    titleEn: 'Family',
    titleKn: 'ಕುಟುಂಬ',
    morningEn: 'Lord, bless my family today with love, unity and good health. Help us speak kind words, forgive quickly and care for one another in all we do.',
    morningKn: 'ಕರ್ತನೇ, ಇಂದು ನನ್ನ ಕುಟುಂಬವನ್ನು ಪ್ರೀತಿ, ಐಕ್ಯತೆ ಮತ್ತು ಉತ್ತಮ ಆರೋಗ್ಯದಿಂದ ಆಶೀರ್ವದಿಸು. ನಾವು ಕರುಣೆಯ ಮಾತುಗಳನ್ನು ಆಡುವಂತೆಯೂ, ಬೇಗ ಕ್ಷಮಿಸುವಂತೆಯೂ ಮತ್ತು ಎಲ್ಲಾ ಕೆಲಸಗಳಲ್ಲಿ ಒಬ್ಬರನ್ನೊಬ್ಬರು ಕಾಳಜಿ ವಹಿಸುವಂತೆಯೂ ಸಹಾಯ ಮಾಡು.',
    eveningEn: 'Father, thank You for the gift of my family and for keeping us safe today. Heal any hurt among us, and let Your peace fill our home tonight.',
    eveningKn: 'ತಂದೆಯೇ, ನನ್ನ ಕುಟುಂಬ ಎಂಬ ವರಕ್ಕಾಗಿ ಮತ್ತು ಇಂದು ನಮ್ಮನ್ನು ಸುರಕ್ಷಿತವಾಗಿ ಕಾಪಾಡಿದ್ದಕ್ಕಾಗಿ ನಿನಗೆ ಸ್ತೋತ್ರ. ನಮ್ಮ ನಡುವೆ ಇರುವ ಯಾವುದೇ ನೋವನ್ನು ಗುಣಪಡಿಸು, ಈ ರಾತ್ರಿ ನಿನ್ನ ಸಮಾಧಾನ ನಮ್ಮ ಮನೆಯನ್ನು ತುಂಬಲಿ.',
    refEn: 'Joshua 24:15',
    refKn: 'ಯೆಹೋಶುವ 24:15'
  },
  {
    titleEn: 'Work and Studies',
    titleKn: 'ಕೆಲಸ ಮತ್ತು ಓದು',
    morningEn: 'Lord, guide my hands and my mind in my work and studies today. Give me wisdom, honesty and strength to do everything well as unto You.',
    morningKn: 'ಕರ್ತನೇ, ಇಂದು ನನ್ನ ಕೆಲಸ ಮತ್ತು ಓದಿನಲ್ಲಿ ನನ್ನ ಕೈಗಳನ್ನೂ ಮನಸ್ಸನ್ನೂ ನಡೆಸು. ಎಲ್ಲವನ್ನೂ ನಿನಗಾಗಿ ಮಾಡುವಂತೆ ಚೆನ್ನಾಗಿ ಮಾಡಲು ನನಗೆ ಜ್ಞಾನ, ಪ್ರಾಮಾಣಿಕತೆ ಮತ್ತು ಶಕ್ತಿಯನ್ನು ಕೊಡು.',
    eveningEn: 'Father, thank You for helping me through the tasks of this day. Teach me from my mistakes, refresh my mind, and prepare me for tomorrow.',
    eveningKn: 'ತಂದೆಯೇ, ಈ ದಿನದ ಕೆಲಸಗಳಲ್ಲಿ ನನಗೆ ಸಹಾಯ ಮಾಡಿದ್ದಕ್ಕಾಗಿ ನಿನಗೆ ಸ್ತೋತ್ರ. ನನ್ನ ತಪ್ಪುಗಳಿಂದ ನನಗೆ ಕಲಿಸು, ನನ್ನ ಮನಸ್ಸನ್ನು ಚೈತನ್ಯಗೊಳಿಸು ಮತ್ತು ನಾಳೆಗಾಗಿ ನನ್ನನ್ನು ಸಿದ್ಧಪಡಿಸು.',
    refEn: 'Colossians 3:23',
    refKn: 'ಕೊಲೊಸ್ಸೆಯರಿಗೆ 3:23'
  },
  {
    titleEn: 'Health and Healing',
    titleKn: 'ಆರೋಗ್ಯ ಮತ್ತು ಗುಣಪಡಿಸುವಿಕೆ',
    morningEn: 'Lord Jesus, You are our healer, so please touch my body and renew my strength today. Bless those who are sick, and give wisdom to doctors and caregivers.',
    morningKn: 'ಕರ್ತನಾದ ಯೇಸುವೇ, ನೀನೇ ನಮ್ಮ ಗುಣಪಡಿಸುವವನು, ದಯವಿಟ್ಟು ಇಂದು ನನ್ನ ದೇಹವನ್ನು ಸ್ಪರ್ಶಿಸಿ ನನ್ನ ಶಕ್ತಿಯನ್ನು ನವೀಕರಿಸು. ಅಸ್ವಸ್ಥರಾಗಿರುವವರನ್ನು ಆಶೀರ್ವದಿಸು, ವೈದ್ಯರಿಗೆ ಮತ್ತು ಆರೈಕೆ ಮಾಡುವವರಿಗೆ ಜ್ಞಾನವನ್ನು ಕೊಡು.',
    eveningEn: 'Father, thank You for sustaining me today; please bring healing and rest to my body tonight. Comfort everyone in pain, and let them feel Your loving presence near them.',
    eveningKn: 'ತಂದೆಯೇ, ಇಂದು ನನ್ನನ್ನು ಕಾಪಾಡಿದ್ದಕ್ಕಾಗಿ ನಿನಗೆ ಸ್ತೋತ್ರ; ಈ ರಾತ್ರಿ ನನ್ನ ದೇಹಕ್ಕೆ ಗುಣಪಡಿಸುವಿಕೆಯನ್ನೂ ವಿಶ್ರಾಂತಿಯನ್ನೂ ದಯಪಾಲಿಸು. ನೋವಿನಲ್ಲಿರುವ ಎಲ್ಲರನ್ನೂ ಸಂತೈಸು, ನಿನ್ನ ಪ್ರೀತಿಯ ಸಾನ್ನಿಧ್ಯ ಅವರ ಹತ್ತಿರ ಇರುವುದನ್ನು ಅವರು ಅನುಭವಿಸಲಿ.',
    refEn: 'Isaiah 41:10',
    refKn: 'ಯೆಶಾಯ 41:10'
  },
  {
    titleEn: 'Peace in Anxiety',
    titleKn: 'ಚಿಂತೆಯಲ್ಲಿ ಸಮಾಧಾನ',
    morningEn: 'Lord, when my heart feels anxious, remind me that You are with me. Fill my mind with Your peace, and help me trust You one step at a time today.',
    morningKn: 'ಕರ್ತನೇ, ನನ್ನ ಹೃದಯ ಚಿಂತೆಯಿಂದ ತುಂಬಿದಾಗ ನೀನು ನನ್ನೊಂದಿಗಿದ್ದೀಯೆ ಎಂದು ನನಗೆ ನೆನಪಿಸು. ನಿನ್ನ ಸಮಾಧಾನದಿಂದ ನನ್ನ ಮನಸ್ಸನ್ನು ತುಂಬು, ಇಂದು ಒಂದೊಂದೇ ಹೆಜ್ಜೆಯಾಗಿ ನಿನ್ನಲ್ಲಿ ಭರವಸೆಯಿಡಲು ನನಗೆ ಸಹಾಯ ಮಾಡು.',
    eveningEn: 'Father, I give You every worry that I carried today. Quiet my thoughts tonight, and let me sleep in the safety of Your love.',
    eveningKn: 'ತಂದೆಯೇ, ಇಂದು ನಾನು ಹೊತ್ತುಕೊಂಡ ಪ್ರತಿಯೊಂದು ಚಿಂತೆಯನ್ನೂ ನಿನಗೆ ಒಪ್ಪಿಸುತ್ತೇನೆ. ಈ ರಾತ್ರಿ ನನ್ನ ಆಲೋಚನೆಗಳನ್ನು ಶಾಂತಗೊಳಿಸು, ನಿನ್ನ ಪ್ರೀತಿಯ ಸುರಕ್ಷತೆಯಲ್ಲಿ ನಾನು ಮಲಗುವಂತೆ ಮಾಡು.',
    refEn: 'Philippians 4:6-7',
    refKn: 'ಫಿಲಿಪ್ಪಿಯರಿಗೆ 4:6-7'
  },
  {
    titleEn: 'Guidance',
    titleKn: 'ಮಾರ್ಗದರ್ಶನ',
    morningEn: 'Lord, show me the right path today and help me make wise decisions. Close doors that are not from You, and give me courage to follow where You lead.',
    morningKn: 'ಕರ್ತನೇ, ಇಂದು ನನಗೆ ಸರಿಯಾದ ಮಾರ್ಗವನ್ನು ತೋರಿಸು ಮತ್ತು ಜ್ಞಾನದಿಂದ ನಿರ್ಧಾರಗಳನ್ನು ತೆಗೆದುಕೊಳ್ಳಲು ಸಹಾಯ ಮಾಡು. ನಿನ್ನಿಂದಲ್ಲದ ಬಾಗಿಲುಗಳನ್ನು ಮುಚ್ಚು, ನೀನು ನಡೆಸುವ ಕಡೆಗೆ ಹೋಗಲು ನನಗೆ ಧೈರ್ಯವನ್ನು ಕೊಡು.',
    eveningEn: 'Father, thank You for guiding me today, even when I could not see the full way. Speak to my heart tonight, and prepare my steps for tomorrow.',
    eveningKn: 'ತಂದೆಯೇ, ಪೂರ್ಣ ಮಾರ್ಗ ನನಗೆ ಕಾಣದಿದ್ದಾಗಲೂ ಇಂದು ನನ್ನನ್ನು ನಡೆಸಿದ್ದಕ್ಕಾಗಿ ನಿನಗೆ ಸ್ತೋತ್ರ. ಈ ರಾತ್ರಿ ನನ್ನ ಹೃದಯಕ್ಕೆ ಮಾತನಾಡು, ನಾಳೆಗಾಗಿ ನನ್ನ ಹೆಜ್ಜೆಗಳನ್ನು ಸಿದ್ಧಪಡಿಸು.',
    refEn: 'Proverbs 3:5-6',
    refKn: 'ಜ್ಞಾನೋಕ್ತಿಗಳು 3:5-6'
  },
  {
    titleEn: 'Forgiveness',
    titleKn: 'ಕ್ಷಮೆ',
    morningEn: 'Lord, forgive my sins and cleanse my heart this morning. Help me forgive those who have hurt me, just as You have forgiven me.',
    morningKn: 'ಕರ್ತನೇ, ಈ ಬೆಳಿಗ್ಗೆ ನನ್ನ ಪಾಪಗಳನ್ನು ಕ್ಷಮಿಸಿ ನನ್ನ ಹೃದಯವನ್ನು ಶುದ್ಧಗೊಳಿಸು. ನೀನು ನನ್ನನ್ನು ಕ್ಷಮಿಸಿದಂತೆಯೇ, ನನ್ನನ್ನು ನೋಯಿಸಿದವರನ್ನು ಕ್ಷಮಿಸಲು ನನಗೆ ಸಹಾಯ ಮಾಡು.',
    eveningEn: 'Father, I confess where I failed today and receive Your mercy with thanks. Heal broken relationships, and let me rest free from guilt and bitterness.',
    eveningKn: 'ತಂದೆಯೇ, ಇಂದು ನಾನು ಎಲ್ಲಿ ತಪ್ಪಿದೆನೋ ಅದನ್ನು ಒಪ್ಪಿಕೊಳ್ಳುತ್ತೇನೆ ಮತ್ತು ನಿನ್ನ ಕರುಣೆಯನ್ನು ಕೃತಜ್ಞತೆಯಿಂದ ಸ್ವೀಕರಿಸುತ್ತೇನೆ. ಮುರಿದ ಸಂಬಂಧಗಳನ್ನು ಗುಣಪಡಿಸು, ಅಪರಾಧ ಭಾವನೆ ಮತ್ತು ಕಹಿತನದಿಂದ ಬಿಡುಗಡೆ ಹೊಂದಿ ವಿಶ್ರಾಂತಿ ಪಡೆಯುವಂತೆ ಮಾಡು.',
    refEn: '1 John 1:9',
    refKn: '1 ಯೋಹಾನ 1:9'
  },
  {
    titleEn: 'Our Church',
    titleKn: 'ನಮ್ಮ ಸಭೆ',
    morningEn: 'Lord, bless Calvary AG Church and every family that gathers there. Anoint our pastors and leaders, and use our church to bring Your love to Hoskote and Malur.',
    morningKn: 'ಕರ್ತನೇ, ಕಲ್ವರಿ ಎ.ಜಿ. ಸಭೆಯನ್ನೂ ಅಲ್ಲಿ ಸೇರುವ ಪ್ರತಿಯೊಂದು ಕುಟುಂಬವನ್ನೂ ಆಶೀರ್ವದಿಸು. ನಮ್ಮ ಪಾದ್ರಿಗಳನ್ನೂ ನಾಯಕರನ್ನೂ ಅಭಿಷೇಕಿಸು, ಹೊಸಕೋಟೆ ಮತ್ತು ಮಾಲೂರಿಗೆ ನಿನ್ನ ಪ್ರೀತಿಯನ್ನು ತಲುಪಿಸಲು ನಮ್ಮ ಸಭೆಯನ್ನು ಬಳಸು.',
    eveningEn: 'Father, thank You for our church family and for everyone who serves faithfully. Keep us united in love, and bless every home represented in our fellowship tonight.',
    eveningKn: 'ತಂದೆಯೇ, ನಮ್ಮ ಸಭಾ ಕುಟುಂಬಕ್ಕಾಗಿ ಮತ್ತು ನಂಬಿಕೆಯಿಂದ ಸೇವೆ ಮಾಡುವ ಎಲ್ಲರಿಗಾಗಿ ನಿನಗೆ ಸ್ತೋತ್ರ. ನಮ್ಮನ್ನು ಪ್ರೀತಿಯಲ್ಲಿ ಒಗ್ಗಟ್ಟಾಗಿ ಕಾಪಾಡು, ಈ ರಾತ್ರಿ ನಮ್ಮ ಸಹಭಾಗಿತ್ವದಲ್ಲಿರುವ ಪ್ರತಿಯೊಂದು ಮನೆಯನ್ನೂ ಆಶೀರ್ವದಿಸು.',
    refEn: 'Acts 2:42',
    refKn: 'ಅಪೊಸ್ತಲರ ಕೃತ್ಯಗಳು 2:42'
  },
  {
    titleEn: 'Children',
    titleKn: 'ಮಕ್ಕಳು',
    morningEn: 'Lord, bless our children today at home, at school and wherever they go. Protect them, help them learn well, and grow their hearts to love You.',
    morningKn: 'ಕರ್ತನೇ, ಇಂದು ಮನೆಯಲ್ಲಿ, ಶಾಲೆಯಲ್ಲಿ ಮತ್ತು ಅವರು ಹೋಗುವ ಎಲ್ಲೆಡೆಯೂ ನಮ್ಮ ಮಕ್ಕಳನ್ನು ಆಶೀರ್ವದಿಸು. ಅವರನ್ನು ಕಾಪಾಡು, ಅವರು ಚೆನ್ನಾಗಿ ಕಲಿಯಲು ಸಹಾಯ ಮಾಡು, ನಿನ್ನನ್ನು ಪ್ರೀತಿಸುವಂತೆ ಅವರ ಹೃದಯಗಳನ್ನು ಬೆಳೆಸು.',
    eveningEn: 'Father, thank You for our children and for keeping them safe today. Give them peaceful sleep, sweet dreams, and a bright new day tomorrow.',
    eveningKn: 'ತಂದೆಯೇ, ನಮ್ಮ ಮಕ್ಕಳಿಗಾಗಿ ಮತ್ತು ಇಂದು ಅವರನ್ನು ಸುರಕ್ಷಿತವಾಗಿ ಕಾಪಾಡಿದ್ದಕ್ಕಾಗಿ ನಿನಗೆ ಸ್ತೋತ್ರ. ಅವರಿಗೆ ಶಾಂತಿಯ ನಿದ್ರೆ, ಒಳ್ಳೆಯ ಕನಸುಗಳು ಮತ್ತು ನಾಳೆ ಪ್ರಕಾಶಮಾನವಾದ ಹೊಸ ದಿನವನ್ನು ಕೊಡು.',
    refEn: 'Psalm 127:3',
    refKn: 'ಕೀರ್ತನೆಗಳು 127:3'
  },
  {
    titleEn: 'Provision',
    titleKn: 'ದೇವರ ಒದಗಿಸುವಿಕೆ',
    morningEn: 'Lord, You know every need of my family, so I trust You to provide today. Open right doors for work and income, and teach me to be content and generous.',
    morningKn: 'ಕರ್ತನೇ, ನನ್ನ ಕುಟುಂಬದ ಪ್ರತಿಯೊಂದು ಅಗತ್ಯವೂ ನಿನಗೆ ತಿಳಿದಿದೆ, ಆದ್ದರಿಂದ ಇಂದು ನೀನು ಒದಗಿಸುವೆ ಎಂದು ನಂಬುತ್ತೇನೆ. ಕೆಲಸ ಮತ್ತು ಆದಾಯಕ್ಕಾಗಿ ಸರಿಯಾದ ಬಾಗಿಲುಗಳನ್ನು ತೆರೆ, ತೃಪ್ತಿಯಿಂದ ಮತ್ತು ಉದಾರತೆಯಿಂದ ಇರಲು ನನಗೆ ಕಲಿಸು.',
    eveningEn: 'Father, thank You for the food, shelter and help You gave us today. For every need still ahead, I trust Your faithful provision and rest without fear.',
    eveningKn: 'ತಂದೆಯೇ, ಇಂದು ನೀನು ನಮಗೆ ಕೊಟ್ಟ ಆಹಾರ, ಆಶ್ರಯ ಮತ್ತು ಸಹಾಯಕ್ಕಾಗಿ ನಿನಗೆ ಸ್ತೋತ್ರ. ಇನ್ನೂ ಮುಂದಿರುವ ಪ್ರತಿಯೊಂದು ಅಗತ್ಯಕ್ಕಾಗಿಯೂ ನಿನ್ನ ನಂಬಿಗಸ್ತ ಒದಗಿಸುವಿಕೆಯನ್ನು ನಂಬಿ ಭಯವಿಲ್ಲದೆ ವಿಶ್ರಾಂತಿ ಪಡೆಯುತ್ತೇನೆ.',
    refEn: 'Philippians 4:19',
    refKn: 'ಫಿಲಿಪ್ಪಿಯರಿಗೆ 4:19'
  },
  {
    titleEn: 'Protection',
    titleKn: 'ಸಂರಕ್ಷಣೆ',
    morningEn: 'Lord, cover me and my family with Your protection as we go out today. Guard us on the road, at work and at school, and keep us from every harm.',
    morningKn: 'ಕರ್ತನೇ, ಇಂದು ನಾವು ಹೊರಗೆ ಹೋಗುವಾಗ ನನ್ನನ್ನೂ ನನ್ನ ಕುಟುಂಬವನ್ನೂ ನಿನ್ನ ಸಂರಕ್ಷಣೆಯಿಂದ ಮುಚ್ಚು. ರಸ್ತೆಯಲ್ಲಿ, ಕೆಲಸದಲ್ಲಿ ಮತ್ತು ಶಾಲೆಯಲ್ಲಿ ನಮ್ಮನ್ನು ಕಾಪಾಡು, ಪ್ರತಿಯೊಂದು ಕೇಡಿನಿಂದ ನಮ್ಮನ್ನು ರಕ್ಷಿಸು.',
    eveningEn: 'Father, thank You for keeping us safe through this day. Watch over our home tonight, and let Your angels guard us while we sleep.',
    eveningKn: 'ತಂದೆಯೇ, ಈ ದಿನ ಪೂರ್ತಿ ನಮ್ಮನ್ನು ಸುರಕ್ಷಿತವಾಗಿ ಕಾಪಾಡಿದ್ದಕ್ಕಾಗಿ ನಿನಗೆ ಸ್ತೋತ್ರ. ಈ ರಾತ್ರಿ ನಮ್ಮ ಮನೆಯನ್ನು ಕಾಯಿ, ನಾವು ಮಲಗಿರುವಾಗ ನಿನ್ನ ದೂತರು ನಮ್ಮನ್ನು ಕಾಪಾಡಲಿ.',
    refEn: 'Psalm 121:7-8',
    refKn: 'ಕೀರ್ತನೆಗಳು 121:7-8'
  },
  {
    titleEn: 'Revival',
    titleKn: 'ಆತ್ಮಿಕ ಜಾಗೃತಿ',
    morningEn: 'Holy Spirit, stir my heart afresh today and renew my love for Jesus. Fill our church with prayer, holiness and a hunger for Your Word.',
    morningKn: 'ಪವಿತ್ರಾತ್ಮನೇ, ಇಂದು ನನ್ನ ಹೃದಯವನ್ನು ಹೊಸದಾಗಿ ಚೇತನಗೊಳಿಸು ಮತ್ತು ಯೇಸುವಿನ ಮೇಲಿನ ನನ್ನ ಪ್ರೀತಿಯನ್ನು ನವೀಕರಿಸು. ನಮ್ಮ ಸಭೆಯನ್ನು ಪ್ರಾರ್ಥನೆ, ಪರಿಶುದ್ಧತೆ ಮತ್ತು ನಿನ್ನ ವಾಕ್ಯದ ಹಸಿವಿನಿಂದ ತುಂಬು.',
    eveningEn: 'Father, thank You for every heart You touched today. Continue Your work in our families and town, and bring many people to know Your saving love.',
    eveningKn: 'ತಂದೆಯೇ, ಇಂದು ನೀನು ಸ್ಪರ್ಶಿಸಿದ ಪ್ರತಿಯೊಂದು ಹೃದಯಕ್ಕಾಗಿಯೂ ನಿನಗೆ ಸ್ತೋತ್ರ. ನಮ್ಮ ಕುಟುಂಬಗಳಲ್ಲಿ ಮತ್ತು ಪಟ್ಟಣದಲ್ಲಿ ನಿನ್ನ ಕೆಲಸವನ್ನು ಮುಂದುವರಿಸು, ಅನೇಕ ಜನರು ನಿನ್ನ ರಕ್ಷಣೆಯ ಪ್ರೀತಿಯನ್ನು ತಿಳಿದುಕೊಳ್ಳುವಂತೆ ಮಾಡು.',
    refEn: 'Habakkuk 3:2',
    refKn: 'ಹಬಕ್ಕೂಕ 3:2'
  },
  {
    titleEn: 'Gratitude for Small Blessings',
    titleKn: 'ಸಣ್ಣ ಆಶೀರ್ವಾದಗಳಿಗಾಗಿ ಕೃತಜ್ಞತೆ',
    morningEn: 'Lord, thank You for the small blessings I often overlook, like food, friends and a new morning. Open my eyes today to see Your kindness everywhere.',
    morningKn: 'ಕರ್ತನೇ, ಆಹಾರ, ಸ್ನೇಹಿತರು ಮತ್ತು ಹೊಸ ಬೆಳಿಗ್ಗೆ ಮುಂತಾದ, ನಾನು ಆಗಾಗ್ಗೆ ಗಮನಿಸದ ಸಣ್ಣ ಆಶೀರ್ವಾದಗಳಿಗಾಗಿ ನಿನಗೆ ಸ್ತೋತ್ರ. ಇಂದು ಎಲ್ಲೆಡೆಯೂ ನಿನ್ನ ಕರುಣೆಯನ್ನು ಕಾಣುವಂತೆ ನನ್ನ ಕಣ್ಣುಗಳನ್ನು ತೆರೆ.',
    eveningEn: 'Father, as I look back on today, I thank You for each person and moment that blessed me. Help me share that gratitude with others tomorrow.',
    eveningKn: 'ತಂದೆಯೇ, ಇಂದಿನ ದಿನವನ್ನು ಹಿಂತಿರುಗಿ ನೋಡುವಾಗ, ನನ್ನನ್ನು ಆಶೀರ್ವದಿಸಿದ ಪ್ರತಿಯೊಬ್ಬ ವ್ಯಕ್ತಿಗಾಗಿಯೂ ಪ್ರತಿಯೊಂದು ಕ್ಷಣಕ್ಕಾಗಿಯೂ ನಿನಗೆ ಸ್ತೋತ್ರ. ನಾಳೆ ಆ ಕೃತಜ್ಞತೆಯನ್ನು ಇತರರೊಂದಿಗೆ ಹಂಚಿಕೊಳ್ಳಲು ನನಗೆ ಸಹಾಯ ಮಾಡು.',
    refEn: '1 Thessalonians 5:18',
    refKn: '1 ಥೆಸಲೋನಿಕದವರಿಗೆ 5:18'
  },
  {
    titleEn: 'Rest',
    titleKn: 'ವಿಶ್ರಾಂತಿ',
    morningEn: 'Lord Jesus, I come to You tired and in need of Your rest. Refresh my soul today, and teach me to walk at Your pace, not in hurry and fear.',
    morningKn: 'ಕರ್ತನಾದ ಯೇಸುವೇ, ದಣಿವಿನಿಂದ ನಿನ್ನ ವಿಶ್ರಾಂತಿಯನ್ನು ಬಯಸಿ ನಿನ್ನ ಬಳಿಗೆ ಬರುತ್ತೇನೆ. ಇಂದು ನನ್ನ ಆತ್ಮವನ್ನು ಚೈತನ್ಯಗೊಳಿಸು, ಆತುರ ಮತ್ತು ಭಯದಿಂದಲ್ಲದೆ ನಿನ್ನ ಹೆಜ್ಜೆಯ ವೇಗದಲ್ಲಿ ನಡೆಯಲು ನನಗೆ ಕಲಿಸು.',
    eveningEn: 'Father, thank You for this day; now I lay down every burden at Your feet. Give me deep, peaceful sleep, and wake me tomorrow renewed in body and spirit.',
    eveningKn: 'ತಂದೆಯೇ, ಈ ದಿನಕ್ಕಾಗಿ ನಿನಗೆ ಸ್ತೋತ್ರ; ಈಗ ಪ್ರತಿಯೊಂದು ಭಾರವನ್ನೂ ನಿನ್ನ ಪಾದಗಳ ಬಳಿ ಇಡುತ್ತೇನೆ. ನನಗೆ ಆಳವಾದ, ಶಾಂತಿಯ ನಿದ್ರೆಯನ್ನು ಕೊಡು, ನಾಳೆ ದೇಹದಲ್ಲಿಯೂ ಆತ್ಮದಲ್ಲಿಯೂ ನವೀಕರಣಗೊಂಡು ಎಚ್ಚರಗೊಳ್ಳುವಂತೆ ಮಾಡು.',
    refEn: 'Matthew 11:28',
    refKn: 'ಮತ್ತಾಯ 11:28'
  }
];

var KIDS_STORIES = [
  {
    id: 'creation',
    titleEn: 'God Made the World',
    titleKn: 'ದೇವರು ಲೋಕವನ್ನು ಸೃಷ್ಟಿಸಿದನು',
    refEn: 'Genesis 1',
    refKn: 'ಆದಿಕಾಂಡ 1',
    storyEn: 'In the beginning, God made the heavens and the earth. He made light, sky, land and seas, and filled them with plants, animals, birds and fish. Then God made people in His own image and loved them very much. God saw that everything He made was good, and He rested on the seventh day.',
    storyKn: 'ಆರಂಭದಲ್ಲಿ ದೇವರು ಆಕಾಶವನ್ನೂ ಭೂಮಿಯನ್ನೂ ಸೃಷ್ಟಿಸಿದನು. ಆತನು ಬೆಳಕು, ಆಕಾಶ, ನೆಲ ಮತ್ತು ಸಮುದ್ರಗಳನ್ನು ಮಾಡಿ, ಅವುಗಳನ್ನು ಗಿಡಗಳು, ಪ್ರಾಣಿಗಳು, ಪಕ್ಷಿಗಳು ಮತ್ತು ಮೀನುಗಳಿಂದ ತುಂಬಿಸಿದನು. ನಂತರ ದೇವರು ತನ್ನ ಸ್ವರೂಪದಲ್ಲಿ ಮನುಷ್ಯರನ್ನು ಮಾಡಿ ಅವರನ್ನು ಬಹಳವಾಗಿ ಪ್ರೀತಿಸಿದನು. ತಾನು ಮಾಡಿದ್ದೆಲ್ಲವೂ ಒಳ್ಳೆಯದೆಂದು ದೇವರು ನೋಡಿ, ಏಳನೆಯ ದಿನ ವಿಶ್ರಾಂತಿ ಪಡೆದನು.',
    questionEn: 'Who made the world?',
    questionKn: 'ಲೋಕವನ್ನು ಯಾರು ಸೃಷ್ಟಿಸಿದರು?',
    answerEn: 'God made the world.',
    answerKn: 'ದೇವರು ಲೋಕವನ್ನು ಸೃಷ್ಟಿಸಿದನು.'
  },
  {
    id: 'noahs-ark',
    titleEn: 'Noah and the Big Boat',
    titleKn: 'ನೋಹ ಮತ್ತು ದೊಡ್ಡ ಹಡಗು',
    refEn: 'Genesis 6-9',
    refKn: 'ಆದಿಕಾಂಡ 6-9',
    storyEn: 'Noah loved God and obeyed Him. God told Noah to build a big boat because a great flood was coming. Noah took his family and pairs of animals into the boat, and God kept them safe. When the water went down, Noah thanked God, and God put a rainbow in the sky as a promise.',
    storyKn: 'ನೋಹನು ದೇವರನ್ನು ಪ್ರೀತಿಸಿ ಆತನಿಗೆ ವಿಧೇಯನಾದನು. ದೊಡ್ಡ ಪ್ರವಾಹ ಬರುವುದರಿಂದ ದೊಡ್ಡ ಹಡಗನ್ನು ಕಟ್ಟಲು ದೇವರು ನೋಹನಿಗೆ ಹೇಳಿದನು. ನೋಹನು ತನ್ನ ಕುಟುಂಬವನ್ನೂ ಜೋಡಿ ಜೋಡಿ ಪ್ರಾಣಿಗಳನ್ನೂ ಹಡಗಿನೊಳಗೆ ಕರೆದುಕೊಂಡನು, ದೇವರು ಅವರನ್ನು ಸುರಕ್ಷಿತವಾಗಿ ಕಾಪಾಡಿದನು. ನೀರು ಇಳಿದಾಗ ನೋಹನು ದೇವರಿಗೆ ಸ್ತೋತ್ರ ಮಾಡಿದನು, ದೇವರು ವಾಗ್ದಾನವಾಗಿ ಆಕಾಶದಲ್ಲಿ ಕಾಮನಬಿಲ್ಲನ್ನು ಇಟ್ಟನು.',
    questionEn: 'What did God put in the sky?',
    questionKn: 'ದೇವರು ಆಕಾಶದಲ್ಲಿ ಏನನ್ನು ಇಟ್ಟನು?',
    answerEn: 'A rainbow.',
    answerKn: 'ಒಂದು ಕಾಮನಬಿಲ್ಲು.'
  },
  {
    id: 'david-and-goliath',
    titleEn: 'David and Goliath',
    titleKn: 'ದಾವೀದ ಮತ್ತು ಗೊಲ್ಯಾತ',
    refEn: '1 Samuel 17',
    refKn: '1 ಸಮುವೇಲ 17',
    storyEn: 'David was a young shepherd boy who trusted God. A giant soldier named Goliath frightened all the army of Israel. David took his sling and five smooth stones and ran to meet the giant. God helped David, and one stone brought Goliath down. David showed that God can use even a young person who trusts Him.',
    storyKn: 'ದಾವೀದನು ದೇವರಲ್ಲಿ ಭರವಸೆಯಿಟ್ಟ ಯುವ ಕುರುಬ ಹುಡುಗನಾಗಿದ್ದನು. ಗೊಲ್ಯಾತ ಎಂಬ ದೈತ್ಯ ಸೈನಿಕನು ಇಸ್ರಾಯೇಲ್ ಸೈನ್ಯವನ್ನೆಲ್ಲಾ ಹೆದರಿಸಿದನು. ದಾವೀದನು ತನ್ನ ಕವಣೆಯನ್ನೂ ಐದು ನುಣುಪಾದ ಕಲ್ಲುಗಳನ್ನೂ ತೆಗೆದುಕೊಂಡು ದೈತ್ಯನನ್ನು ಎದುರಿಸಲು ಓಡಿದನು. ದೇವರು ದಾವೀದನಿಗೆ ಸಹಾಯ ಮಾಡಿದನು, ಒಂದು ಕಲ್ಲು ಗೊಲ್ಯಾತನನ್ನು ಕೆಳಗೆ ಬೀಳಿಸಿತು. ತನ್ನಲ್ಲಿ ಭರವಸೆಯಿಡುವ ಯುವಕನನ್ನೂ ದೇವರು ಬಳಸಬಲ್ಲನೆಂದು ದಾವೀದನು ತೋರಿಸಿದನು.',
    questionEn: 'How many stones did David take?',
    questionKn: 'ದಾವೀದನು ಎಷ್ಟು ಕಲ್ಲುಗಳನ್ನು ತೆಗೆದುಕೊಂಡನು?',
    answerEn: 'Five smooth stones.',
    answerKn: 'ಐದು ನುಣುಪಾದ ಕಲ್ಲುಗಳು.'
  },
  {
    id: 'daniel-lions-den',
    titleEn: 'Daniel in the Lions\' Den',
    titleKn: 'ಸಿಂಹಗಳ ಗುಹೆಯಲ್ಲಿ ದಾನಿಯೇಲ',
    refEn: 'Daniel 6',
    refKn: 'ದಾನಿಯೇಲ 6',
    storyEn: 'Daniel prayed to God every day, even when a new law said he must not pray. Some jealous men had Daniel thrown into a den full of hungry lions. Daniel trusted God through the whole night. In the morning, the king found Daniel safe, because God had shut the mouths of the lions.',
    storyKn: 'ಹೊಸ ಕಾನೂನು ಪ್ರಾರ್ಥಿಸಬಾರದೆಂದು ಹೇಳಿದಾಗಲೂ ದಾನಿಯೇಲನು ಪ್ರತಿದಿನ ದೇವರಿಗೆ ಪ್ರಾರ್ಥಿಸಿದನು. ಅಸೂಯೆಯುಳ್ಳ ಕೆಲವು ಮನುಷ್ಯರು ದಾನಿಯೇಲನನ್ನು ಹಸಿದ ಸಿಂಹಗಳಿಂದ ತುಂಬಿದ ಗುಹೆಗೆ ಹಾಕಿಸಿದರು. ದಾನಿಯೇಲನು ಇಡೀ ರಾತ್ರಿ ದೇವರಲ್ಲಿ ಭರವಸೆಯಿಟ್ಟನು. ಬೆಳಿಗ್ಗೆ ರಾಜನು ದಾನಿಯೇಲನು ಸುರಕ್ಷಿತವಾಗಿರುವುದನ್ನು ಕಂಡನು, ಏಕೆಂದರೆ ದೇವರು ಸಿಂಹಗಳ ಬಾಯಿಗಳನ್ನು ಮುಚ್ಚಿದ್ದನು.',
    questionEn: 'Who kept Daniel safe?',
    questionKn: 'ದಾನಿಯೇಲನನ್ನು ಸುರಕ್ಷಿತವಾಗಿ ಕಾಪಾಡಿದವರು ಯಾರು?',
    answerEn: 'God kept Daniel safe.',
    answerKn: 'ದೇವರು ದಾನಿಯೇಲನನ್ನು ಸುರಕ್ಷಿತವಾಗಿ ಕಾಪಾಡಿದನು.'
  },
  {
    id: 'jonah',
    titleEn: 'Jonah and the Big Fish',
    titleKn: 'ಯೋನ ಮತ್ತು ದೊಡ್ಡ ಮೀನು',
    refEn: 'Jonah 1-3',
    refKn: 'ಯೋನ 1-3',
    storyEn: 'God told Jonah to go to the city of Nineveh, but Jonah ran away on a ship. A great storm came, and Jonah was thrown into the sea. God sent a big fish that swallowed Jonah, and Jonah prayed inside the fish for three days. Then the fish put Jonah on dry land, and Jonah obeyed God and went to Nineveh.',
    storyKn: 'ನಿನೆವೆ ಪಟ್ಟಣಕ್ಕೆ ಹೋಗಲು ದೇವರು ಯೋನನಿಗೆ ಹೇಳಿದನು, ಆದರೆ ಯೋನನು ಹಡಗಿನಲ್ಲಿ ಓಡಿಹೋದನು. ದೊಡ್ಡ ಬಿರುಗಾಳಿ ಬಂತು, ಯೋನನನ್ನು ಸಮುದ್ರಕ್ಕೆ ಹಾಕಲಾಯಿತು. ದೇವರು ಕಳುಹಿಸಿದ ದೊಡ್ಡ ಮೀನು ಯೋನನನ್ನು ನುಂಗಿತು, ಯೋನನು ಮೀನಿನೊಳಗೆ ಮೂರು ದಿನ ಪ್ರಾರ್ಥಿಸಿದನು. ನಂತರ ಮೀನು ಯೋನನನ್ನು ಒಣ ನೆಲದ ಮೇಲೆ ಬಿಟ್ಟಿತು, ಯೋನನು ದೇವರಿಗೆ ವಿಧೇಯನಾಗಿ ನಿನೆವೆಗೆ ಹೋದನು.',
    questionEn: 'How many days was Jonah inside the fish?',
    questionKn: 'ಯೋನನು ಮೀನಿನೊಳಗೆ ಎಷ್ಟು ದಿನ ಇದ್ದನು?',
    answerEn: 'Three days.',
    answerKn: 'ಮೂರು ದಿನ.'
  },
  {
    id: 'birth-of-jesus',
    titleEn: 'The Birth of Jesus',
    titleKn: 'ಯೇಸುವಿನ ಜನನ',
    refEn: 'Luke 2',
    refKn: 'ಲೂಕ 2',
    storyEn: 'Mary and Joseph travelled to Bethlehem, where baby Jesus was born. There was no room for them, so Mary laid Jesus in a manger where animals ate. Angels told shepherds nearby the good news, and the shepherds hurried to see the baby. They praised God and told everyone about Jesus.',
    storyKn: 'ಮರಿಯಳು ಮತ್ತು ಯೋಸೇಫನು ಬೇತ್ಲೆಹೇಮಿಗೆ ಪ್ರಯಾಣ ಮಾಡಿದರು, ಅಲ್ಲಿ ಶಿಶು ಯೇಸು ಜನಿಸಿದನು. ಅವರಿಗೆ ಸ್ಥಳವಿರಲಿಲ್ಲ, ಆದ್ದರಿಂದ ಮರಿಯಳು ಯೇಸುವನ್ನು ಪ್ರಾಣಿಗಳು ತಿನ್ನುವ ಗೋದಲಿಯಲ್ಲಿ ಮಲಗಿಸಿದಳು. ದೂತರು ಹತ್ತಿರವಿದ್ದ ಕುರುಬರಿಗೆ ಒಳ್ಳೆಯ ಸುದ್ದಿಯನ್ನು ಹೇಳಿದರು, ಕುರುಬರು ಶಿಶುವನ್ನು ನೋಡಲು ಬೇಗನೆ ಹೋದರು. ಅವರು ದೇವರನ್ನು ಸ್ತುತಿಸಿ ಎಲ್ಲರಿಗೂ ಯೇಸುವಿನ ಬಗ್ಗೆ ಹೇಳಿದರು.',
    questionEn: 'Where was baby Jesus laid?',
    questionKn: 'ಶಿಶು ಯೇಸುವನ್ನು ಎಲ್ಲಿ ಮಲಗಿಸಲಾಯಿತು?',
    answerEn: 'In a manger.',
    answerKn: 'ಒಂದು ಗೋದಲಿಯಲ್ಲಿ.'
  },
  {
    id: 'good-samaritan',
    titleEn: 'The Good Samaritan',
    titleKn: 'ಒಳ್ಳೆಯ ಸಮಾರ್ಯನು',
    refEn: 'Luke 10:25-37',
    refKn: 'ಲೂಕ 10:25-37',
    storyEn: 'Jesus told a story about a man who was hurt by robbers and left on the road. Two men saw him but walked past without helping. Then a Samaritan man stopped, cleaned his wounds and took him to a place to rest. Jesus taught us to love and help everyone, even people who are different from us.',
    storyKn: 'ದರೋಡೆಕೋರರಿಂದ ಗಾಯಗೊಂಡು ರಸ್ತೆಯಲ್ಲಿ ಬಿಡಲ್ಪಟ್ಟ ಮನುಷ್ಯನ ಬಗ್ಗೆ ಯೇಸು ಒಂದು ಕಥೆ ಹೇಳಿದನು. ಇಬ್ಬರು ಮನುಷ್ಯರು ಅವನನ್ನು ನೋಡಿದರೂ ಸಹಾಯ ಮಾಡದೆ ದಾಟಿ ಹೋದರು. ನಂತರ ಒಬ್ಬ ಸಮಾರ್ಯನು ನಿಂತು, ಅವನ ಗಾಯಗಳನ್ನು ಸ್ವಚ್ಛಗೊಳಿಸಿ ವಿಶ್ರಾಂತಿಯ ಸ್ಥಳಕ್ಕೆ ಕರೆದುಕೊಂಡು ಹೋದನು. ನಮಗಿಂತ ಭಿನ್ನರಾದ ಜನರನ್ನೂ ಸೇರಿ ಎಲ್ಲರನ್ನೂ ಪ್ರೀತಿಸಿ ಸಹಾಯ ಮಾಡಲು ಯೇಸು ನಮಗೆ ಕಲಿಸಿದನು.',
    questionEn: 'Who stopped to help the hurt man?',
    questionKn: 'ಗಾಯಗೊಂಡ ಮನುಷ್ಯನಿಗೆ ಸಹಾಯ ಮಾಡಲು ನಿಂತವರು ಯಾರು?',
    answerEn: 'The Good Samaritan.',
    answerKn: 'ಒಳ್ಳೆಯ ಸಮಾರ್ಯನು.'
  },
  {
    id: 'zacchaeus',
    titleEn: 'Zacchaeus Meets Jesus',
    titleKn: 'ಜಕ್ಕಾಯನು ಯೇಸುವನ್ನು ಭೇಟಿಯಾದನು',
    refEn: 'Luke 19:1-10',
    refKn: 'ಲೂಕ 19:1-10',
    storyEn: 'Zacchaeus was a short man who collected taxes, and many people did not like him. He wanted to see Jesus, so he climbed a tree to look over the crowd. Jesus saw him and said He would come to his house that day. Zacchaeus was so happy that he promised to give to the poor and repay anyone he had cheated.',
    storyKn: 'ಜಕ್ಕಾಯನು ತೆರಿಗೆ ವಸೂಲಿ ಮಾಡುವ ಕುಳ್ಳ ಮನುಷ್ಯನಾಗಿದ್ದನು, ಅನೇಕ ಜನರು ಅವನನ್ನು ಇಷ್ಟಪಡುತ್ತಿರಲಿಲ್ಲ. ಅವನು ಯೇಸುವನ್ನು ನೋಡಲು ಬಯಸಿದನು, ಆದ್ದರಿಂದ ಜನಸಮೂಹದ ಮೇಲೆ ನೋಡಲು ಒಂದು ಮರವನ್ನು ಹತ್ತಿದನು. ಯೇಸು ಅವನನ್ನು ನೋಡಿ ಆ ದಿನ ಅವನ ಮನೆಗೆ ಬರುವುದಾಗಿ ಹೇಳಿದನು. ಜಕ್ಕಾಯನು ಬಹಳ ಸಂತೋಷಪಟ್ಟು ಬಡವರಿಗೆ ಕೊಡುವುದಾಗಿಯೂ ಮೋಸ ಮಾಡಿದವರಿಗೆ ಹಿಂತಿರುಗಿ ಕೊಡುವುದಾಗಿಯೂ ವಾಗ್ದಾನ ಮಾಡಿದನು.',
    questionEn: 'Why did Zacchaeus climb a tree?',
    questionKn: 'ಜಕ್ಕಾಯನು ಏಕೆ ಮರವನ್ನು ಹತ್ತಿದನು?',
    answerEn: 'To see Jesus over the crowd.',
    answerKn: 'ಜನಸಮೂಹದ ಮೇಲೆ ಯೇಸುವನ್ನು ನೋಡಲು.'
  }
];

/* ---------- church, daily prayer, prayer request, sermon, events,
   kids stories, verse image, audio chapter, offline downloads ---------- */

/* EDIT THESE with real church details when available.
   Empty / "To be updated" values are shown as "To be updated" in the app;
   call/WhatsApp buttons appear only when a number is filled in. */
var CHURCH_INFO = {
  name: 'Calvary AG Church, Hoskote Malur',
  nameKn: 'ಕ್ಯಾಲ್ವರಿ ಎಜಿ ಚರ್ಚ್, ಹೊಸಕೋಟೆ ಮಾಲೂರು',
  pastor: 'Senior Pastor Jayakanthan',
  contacts: [
    { role: 'Senior Pastor', roleKn: 'ಹಿರಿಯ ಪಾದ್ರಿ', name: 'Jayakanthan',
      phone: '9886763558', whatsapp: '9886763558' },
    { role: 'Pastor', roleKn: 'ಪಾದ್ರಿ', name: 'Justus Jayakanthan',
      phone: '9741753640', whatsapp: '9741753640' }
  ],
  address: 'M V Extension, Hoskote, Karnataka 562114',
  addressKn: 'ಎಂ ವಿ ಎಕ್ಸ್ಟೆನ್ಶನ್, ಹೊಸಕೋಟೆ, ಕರ್ನಾಟಕ 562114',
  phone: '',             /* general church phone, if different from contacts */
  whatsapp: '',          /* general church WhatsApp, if different from contacts */
  services: [
    /* { day: 'Sunday', dayKn: 'ಭಾನುವಾರ', time: '9:00 AM', title: 'Sunday Worship', titleKn: 'ಭಾನುವಾರ ಆರಾಧನೆ' } */
  ],
  mapsQuery: 'Calvary AG Church Hoskote Malur',
  mapsUrl: 'https://maps.google.com/maps/place//data=!4m2!3m1!1s0x3bae0f81c6199bc1:0xfc561deef80ffb9b?entry=s&sa=X&ved=2ahUKEwjpvtvir-OYAxXvW2wGHXVPN7YQ4kB6BAgXEAA&hl=en'
};

/* EDIT: add real sermon notes here, newest first. The entry below is only
   a sample template showing the format. */
var SERMON_NOTES = [
  { sample: true, date: '', title: 'Sample sermon title — to be updated',
    titleKn: 'ಮಾದರಿ ಸಂದೇಶ ಶೀರ್ಷಿಕೆ — ನವೀಕರಿಸಬೇಕು',
    scripture: 'John 10:11', scriptureKn: 'ಯೋಹಾನ 10:11',
    points: ['Sample point 1 — replace with real sermon points.',
             'Sample point 2 — add as many points as needed.'],
    pointsKn: ['ಮಾದರಿ ಅಂಶ 1 — ನಿಜವಾದ ಸಂದೇಶದ ಅಂಶಗಳನ್ನು ಬರೆಯಿರಿ.',
               'ಮಾದರಿ ಅಂಶ 2 — ಬೇಕಾದಷ್ಟು ಅಂಶಗಳನ್ನು ಸೇರಿಸಿ.'] }
];

/* EDIT: add real events here. date/time format: '2026-12-25' / '10:00'.
   Entries without a date are shown as "Date to be updated" and have no
   calendar download. The entries below are sample templates only. */
var EVENTS = [
  { sample: true, title: 'Christmas Service — sample, to be updated',
    titleKn: 'ಕ್ರಿಸ್ಮಸ್ ಆರಾಧನೆ — ಮಾದರಿ, ನವೀಕರಿಸಬೇಕು',
    date: '', time: '', place: '', desc: 'Sample event. Add real date, time and place in EVENTS (app.js).',
    descKn: 'ಮಾದರಿ ಕಾರ್ಯಕ್ರಮ. ನಿಜವಾದ ದಿನಾಂಕ, ಸಮಯ, ಸ್ಥಳ ಸೇರಿಸಿ.' },
  { sample: true, title: 'Fasting Prayer — sample, to be updated',
    titleKn: 'ಉಪವಾಸ ಪ್ರಾರ್ಥನೆ — ಮಾದರಿ, ನವೀಕರಿಸಬೇಕು',
    date: '', time: '', place: '', desc: 'Sample event. Add real date, time and place in EVENTS (app.js).',
    descKn: 'ಮಾದರಿ ಕಾರ್ಯಕ್ರಮ. ನಿಜವಾದ ದಿನಾಂಕ, ಸಮಯ, ಸ್ಥಳ ಸೇರಿಸಿ.' }
];

function escHtml(v) {
  return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function toUpdate(v) { return v ? escHtml(v) : '<em>To be updated · ನವೀಕರಿಸಬೇಕು</em>'; }

/* ----- church page ----- */
function renderChurch() {
  var el = $('churchSection'); if (!el) return;
  var info = CHURCH_INFO;
  var maps = info.mapsUrl || ('https://www.google.com/maps/search/?api=1&query=' +
    encodeURIComponent(info.mapsQuery || info.name));
  var services = (info.services && info.services.length)
    ? '<ul class="feature-list">' + info.services.map(function (sv) {
        return '<li><strong>' + escHtml(sv.day) + ' · <span lang="kn">' + escHtml(sv.dayKn || '') +
          '</span></strong> — ' + escHtml(sv.time) + '<br>' + escHtml(sv.title) +
          ' · <span lang="kn">' + escHtml(sv.titleKn || '') + '</span></li>';
      }).join('') + '</ul>'
    : '<p>Service timings: <em>To be updated · ನವೀಕರಿಸಬೇಕು</em></p>';
  var phone = normMobile(info.phone || '');
  var wa = normMobile(info.whatsapp || '');
  var waGreeting = encodeURIComponent('Praise the Lord, I am contacting from Calvary Bible app');
  var contacts = (info.contacts && info.contacts.length)
    ? '<h4>Pastors · <span lang="kn">ಪಾದ್ರಿಗಳು</span></h4>' +
      info.contacts.map(function (c) {
        var cPhone = normMobile(c.phone || '');
        var cWa = normMobile(c.whatsapp || c.phone || '');
        return '<div class="church-contact">' +
          '<p><strong>' + escHtml(c.role) + ' · <span lang="kn">' + escHtml(c.roleKn || '') +
          '</span></strong><br>' + escHtml(c.name) +
          (cPhone ? '<br>+91 ' + escHtml(cPhone) : '') + '</p>' +
          '<div class="card-actions">' +
          (cPhone ? '<a class="feature-link-btn" href="tel:+91' + cPhone + '">📞 Call · <span lang="kn">ಕರೆ ಮಾಡಿ</span></a>' : '') +
          (cWa ? '<a class="feature-link-btn" href="https://wa.me/91' + cWa + '?text=' + waGreeting +
            '" target="_blank" rel="noopener">WhatsApp</a>' : '') +
          '</div></div>';
      }).join('')
    : '<p><strong>Pastor · <span lang="kn">ಪಾದ್ರಿ</span>:</strong> ' + toUpdate(info.pastor) + '</p>';
  el.innerHTML =
    '<h3>⛪ ' + escHtml(info.name) + '</h3>' +
    '<p lang="kn">' + escHtml(info.nameKn) + '</p>' +
    contacts +
    '<p><strong>Address · <span lang="kn">ವಿಳಾಸ</span>:</strong> ' + toUpdate(info.address) +
    (info.addressKn ? '<br><span lang="kn">' + escHtml(info.addressKn) + '</span>' : '') + '</p>' +
    '<h4>Service timings · <span lang="kn">ಆರಾಧನೆ ಸಮಯ</span></h4>' + services +
    '<div class="card-actions">' +
    '<a class="feature-link-btn" href="' + maps + '" target="_blank" rel="noopener">📍 Open in Google Maps · <span lang="kn">ನಕ್ಷೆ</span></a>' +
    (phone ? '<a class="feature-link-btn" href="tel:+91' + phone + '">📞 Call</a>' : '') +
    (wa ? '<a class="feature-link-btn" href="https://wa.me/91' + wa + '" target="_blank" rel="noopener">WhatsApp</a>' : '') +
    '</div>';
}

/* ----- daily prayer (morning + evening, rotating) ----- */
function todaysPrayer() {
  var dp = DAILY_PRAYERS[dayOfYear() % DAILY_PRAYERS.length];
  var parsed = null;
  try { parsed = parseReference(dp.refEn); } catch (e) { parsed = null; }
  return { titleEn: dp.titleEn, titleKn: dp.titleKn,
           morningEn: dp.morningEn, morningKn: dp.morningKn,
           eveningEn: dp.eveningEn, eveningKn: dp.eveningKn,
           refEn: dp.refEn, refKn: dp.refKn,
           bookId: parsed && parsed.bookId, chapter: parsed && parsed.chapter,
           verse: parsed && parsed.verse };
}
function renderDailyPrayer() {
  var dp = todaysPrayer();
  if ($('dailyPrayerTitle')) {
    $('dailyPrayerTitle').innerHTML = escHtml(dp.titleEn) + ' · <span lang="kn">' +
      escHtml(dp.titleKn) + '</span> — ' + escHtml(dp.refEn) +
      ' · <span lang="kn">' + escHtml(dp.refKn) + '</span>';
  }
  if ($('prayerEn')) $('prayerEn').textContent = dp.morningEn;
  if ($('prayerKn')) $('prayerKn').textContent = dp.morningKn;
  if ($('eveningPrayerEn')) $('eveningPrayerEn').textContent = dp.eveningEn;
  if ($('eveningPrayerKn')) $('eveningPrayerKn').textContent = dp.eveningKn;
  var el = $('dailyPrayerSection');
  if (el) {
    el.innerHTML =
      '<h3>🙏 Daily Prayer · <span lang="kn">ದಿನದ ಪ್ರಾರ್ಥನೆ</span></h3>' +
      '<p><strong>' + escHtml(dp.titleEn) + ' · <span lang="kn">' + escHtml(dp.titleKn) +
      '</span></strong> — ' + escHtml(dp.refEn) + ' · <span lang="kn">' + escHtml(dp.refKn) + '</span></p>' +
      '<h4>🌅 Morning · <span lang="kn">ಬೆಳಗಿನ ಪ್ರಾರ್ಥನೆ</span></h4>' +
      '<p>' + escHtml(dp.morningEn) + '</p><p lang="kn">' + escHtml(dp.morningKn) + '</p>' +
      '<h4>🌙 Evening · <span lang="kn">ಸಂಜೆಯ ಪ್ರಾರ್ಥನೆ</span></h4>' +
      '<p>' + escHtml(dp.eveningEn) + '</p><p lang="kn">' + escHtml(dp.eveningKn) + '</p>' +
      '<div class="card-actions">' +
      '<button type="button" id="moreMorningRead">🔊 Morning · <span lang="kn">ಬೆಳಗಿನದು ಓದಿ</span></button>' +
      '<button type="button" id="moreEveningRead">🔊 Evening · <span lang="kn">ಸಂಜೆಯದು ಓದಿ</span></button>' +
      (dp.bookId ? '<button type="button" id="morePrayerVerse">Open verse · <span lang="kn">ವಚನ ತೆರೆಯಿರಿ</span></button>' : '') +
      '</div>';
    $('moreMorningRead').addEventListener('click', function () {
      speakItems([{ text: dp.morningEn, lang: 'en-IN' }, { text: dp.morningKn, lang: 'kn-IN' }]);
    });
    $('moreEveningRead').addEventListener('click', function () {
      speakItems([{ text: dp.eveningEn, lang: 'en-IN' }, { text: dp.eveningKn, lang: 'kn-IN' }]);
    });
    var openBtn = $('morePrayerVerse');
    if (openBtn) openBtn.addEventListener('click', function () {
      openRef(dp.bookId, dp.chapter, dp.verse);
    });
  }
}

/* ----- prayer request form ----- */
function prStatus(msg, isError) {
  var el = $('prStatus'); if (!el) return;
  el.textContent = msg || '';
  el.classList.toggle('is-error', !!isError);
  el.classList.toggle('is-ok', !!msg && !isError);
}
var prVoice = { blob: null, url: '', recorder: null, stream: null, chunks: [], timer: null, startedAt: 0 };
var prLetterFile = null;
var PR_VOICE_MAX_MS = 2 * 60 * 1000;
var PR_VOICE_MAX_BYTES = 4 * 1024 * 1024;
var PR_LETTER_MAX_BYTES = 5 * 1024 * 1024;
function prVoiceStatus(msg) { var el = $('prVoiceStatus'); if (el) el.textContent = msg || ''; }
function prFmtSize(bytes) {
  return bytes >= 1024 * 1024 ? (bytes / 1024 / 1024).toFixed(1) + ' MB'
    : Math.max(1, Math.round(bytes / 1024)) + ' KB';
}
function prClearVoice() {
  if (prVoice.url) { try { URL.revokeObjectURL(prVoice.url); } catch (e) {} }
  prVoice.blob = null; prVoice.url = '';
  var audio = $('prVoiceAudio');
  if (audio) { audio.pause(); audio.removeAttribute('src'); audio.hidden = true; }
  if ($('prVoiceDeleteBtn')) $('prVoiceDeleteBtn').hidden = true;
  prVoiceStatus('');
}
function prStopRecording() {
  if (prVoice.timer) { clearInterval(prVoice.timer); prVoice.timer = null; }
  if (prVoice.recorder && prVoice.recorder.state !== 'inactive') prVoice.recorder.stop();
  if ($('prStopBtn')) $('prStopBtn').hidden = true;
  if ($('prRecordBtn')) $('prRecordBtn').hidden = false;
}
function prClearLetter() {
  prLetterFile = null;
  if ($('prLetter')) $('prLetter').value = '';
  if ($('prLetterPreview')) $('prLetterPreview').hidden = true;
  if ($('prLetterImg')) { $('prLetterImg').hidden = true; $('prLetterImg').removeAttribute('src'); }
  if ($('prLetterName')) $('prLetterName').textContent = '';
}
function prFileToAttachment(file, kind) {
  return new Promise(function (resolve, reject) {
    var reader = new FileReader();
    reader.onload = function () {
      var dataUrl = String(reader.result || '');
      resolve({ kind: kind, name: file.name || (kind + '.bin'),
        mime: file.type || 'application/octet-stream',
        base64: dataUrl.indexOf(',') >= 0 ? dataUrl.split(',')[1] : '' });
    };
    reader.onerror = function () { reject(new Error('read')); };
    reader.readAsDataURL(file);
  });
}
function setupPrayerRequest() {
  var form = $('prayerRequestForm'); if (!form) return;
  var recordBtn = $('prRecordBtn'), stopBtn = $('prStopBtn');
  var voiceSupported = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia &&
    typeof MediaRecorder !== 'undefined');
  if (recordBtn && !voiceSupported) {
    recordBtn.disabled = true;
    prVoiceStatus('Voice recording is not supported on this phone/browser. Please type your request or upload a letter. · ಈ ಫೋನ್‌ನಲ್ಲಿ ಧ್ವನಿ ರೆಕಾರ್ಡಿಂಗ್ ಬೆಂಬಲವಿಲ್ಲ. ದಯವಿಟ್ಟು ಬರೆಯಿರಿ ಅಥವಾ ಪತ್ರ ಅಪ್‌ಲೋಡ್ ಮಾಡಿ.');
  }
  if (recordBtn) recordBtn.addEventListener('click', function () {
    if (!voiceSupported) return;
    prClearVoice();
    navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
      prVoice.stream = stream; prVoice.chunks = [];
      var mime = '';
      ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm', 'audio/ogg'].forEach(function (m) {
        if (!mime && MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(m)) mime = m;
      });
      prVoice.recorder = mime ? new MediaRecorder(stream, { mimeType: mime })
                               : new MediaRecorder(stream);
      prVoice.recorder.ondataavailable = function (ev) {
        if (ev.data && ev.data.size) prVoice.chunks.push(ev.data);
      };
      prVoice.recorder.onstop = function () {
        stream.getTracks().forEach(function (t) { t.stop(); });
        var type = (prVoice.recorder && prVoice.recorder.mimeType) || mime || 'audio/webm';
        var blob = new Blob(prVoice.chunks, { type: type });
        if (!blob.size) { prVoiceStatus('Recording empty. Please try again. · ರೆಕಾರ್ಡಿಂಗ್ ಖಾಲಿ ಇದೆ.'); return; }
        if (blob.size > PR_VOICE_MAX_BYTES) {
          prVoiceStatus('Recording too large. Please record a shorter prayer. · ರೆಕಾರ್ಡಿಂಗ್ ತುಂಬಾ ದೊಡ್ಡದು.', true);
          return;
        }
        prVoice.blob = blob;
        prVoice.url = URL.createObjectURL(blob);
        var audio = $('prVoiceAudio');
        audio.src = prVoice.url; audio.hidden = false;
        $('prVoiceDeleteBtn').hidden = false;
        prVoiceStatus('✓ Voice recorded (' + prFmtSize(blob.size) + '). Tap play to listen, or Delete to record again. · ಧ್ವನಿ ರೆಕಾರ್ಡ್ ಆಗಿದೆ.');
      };
      prVoice.startedAt = Date.now();
      prVoice.recorder.start();
      recordBtn.hidden = true; stopBtn.hidden = false;
      prVoiceStatus('🔴 Recording… 0:00 / 2:00 — tap Stop when finished. · ರೆಕಾರ್ಡ್ ಆಗುತ್ತಿದೆ…');
      prVoice.timer = setInterval(function () {
        var elapsed = Date.now() - prVoice.startedAt;
        var sec = Math.floor(elapsed / 1000);
        prVoiceStatus('🔴 Recording… ' + Math.floor(sec / 60) + ':' +
          ('0' + (sec % 60)).slice(-2) + ' / 2:00 — tap Stop when finished. · ರೆಕಾರ್ಡ್ ಆಗುತ್ತಿದೆ…');
        if (elapsed >= PR_VOICE_MAX_MS) prStopRecording();
      }, 500);
    }).catch(function () {
      prVoiceStatus('Microphone permission denied. Please allow microphone, or type/upload instead. · ಮೈಕ್ರೋಫೋನ್ ಅನುಮತಿ ನೀಡಿ, ಅಥವಾ ಬರೆಯಿರಿ/ಪತ್ರ ಅಪ್‌ಲೋಡ್ ಮಾಡಿ.');
    });
  });
  if (stopBtn) stopBtn.addEventListener('click', prStopRecording);
  if ($('prVoiceDeleteBtn')) $('prVoiceDeleteBtn').addEventListener('click', prClearVoice);
  if ($('prLetter')) $('prLetter').addEventListener('change', function () {
    var file = this.files && this.files[0];
    prClearLetter();
    if (!file) return;
    var okType = /^image\//.test(file.type || '') || file.type === 'application/pdf';
    if (!okType) { prStatus('Letter must be a photo/image or PDF. · ಪತ್ರ ಫೋಟೋ ಅಥವಾ PDF ಆಗಿರಬೇಕು.', true); return; }
    if (file.size > PR_LETTER_MAX_BYTES) {
      prStatus('Letter too large (max 5 MB). Please choose a smaller photo/PDF. · ಪತ್ರ ತುಂಬಾ ದೊಡ್ಡದು (ಗರಿಷ್ಠ 5 MB).', true);
      return;
    }
    prLetterFile = file;
    $('prLetterName').textContent = '📎 ' + file.name + ' (' + prFmtSize(file.size) + ')';
    $('prLetterPreview').hidden = false;
    if (/^image\//.test(file.type || '')) {
      $('prLetterImg').src = URL.createObjectURL(file);
      $('prLetterImg').hidden = false;
    }
    prStatus('');
  });
  if ($('prLetterRemoveBtn')) $('prLetterRemoveBtn').addEventListener('click', prClearLetter);
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var name = $('prName').value.trim();
    var mobile = normMobile($('prMobile').value);
    var email = $('prEmail').value.trim().toLowerCase();
    var request = $('prRequest').value.trim();
    if (name.length < 2) { prStatus('Enter your name. · ಹೆಸರು ನಮೂದಿಸಿ.', true); $('prName').focus(); return; }
    if (!validMobile(mobile)) { prStatus('Enter correct 10-digit mobile number. · ಸರಿಯಾದ ಮೊಬೈಲ್ ಸಂಖ್ಯೆ ನಮೂದಿಸಿ.', true); $('prMobile').focus(); return; }
    if (email && !validEmail(email)) { prStatus('Enter a correct email, or leave it empty.', true); $('prEmail').focus(); return; }
    if (request.length < 3 && !prVoice.blob && !prLetterFile) {
      prStatus('Please write, record voice, or upload a letter. · ಬರೆಯಿರಿ, ಧ್ವನಿ ರೆಕಾರ್ಡ್ ಮಾಡಿ, ಅಥವಾ ಪತ್ರ ಅಪ್‌ಲೋಡ್ ಮಾಡಿ.', true);
      $('prRequest').focus(); return;
    }
    if (prVoice.recorder && prVoice.recorder.state === 'recording') {
      prStatus('Please tap Stop to finish recording first. · ಮೊದಲು Stop ಒತ್ತಿ.', true); return;
    }
    var btn = $('prSubmit'); btn.disabled = true;
    prStatus('Sending prayer request… · ಕಳುಹಿಸಲಾಗುತ್ತಿದೆ…');
    var jobs = [];
    if (prVoice.blob) {
      var ext = /mp4|m4a/.test(prVoice.blob.type) ? 'm4a' : /ogg/.test(prVoice.blob.type) ? 'ogg' : 'webm';
      var voiceFile = new File([prVoice.blob], 'prayer-voice.' + ext, { type: prVoice.blob.type || 'audio/webm' });
      jobs.push(prFileToAttachment(voiceFile, 'voice'));
    }
    if (prLetterFile) jobs.push(prFileToAttachment(prLetterFile, 'letter'));
    Promise.all(jobs).then(function (attachments) {
      return registerApi({ action: 'prayerRequest', name: name, mobile: mobile, email: email,
                    request: request, share: $('prShare').value, attachments: attachments });
    }).then(function (r) {
      btn.disabled = false;
      if (r && r.ok) {
        form.reset(); prClearVoice(); prClearLetter();
        prStatus('✓ Prayer request sent. We will pray for you. God bless you! · ಪ್ರಾರ್ಥನೆ ವಿನಂತಿ ಕಳುಹಿಸಲಾಗಿದೆ. ನಿಮಗಾಗಿ ಪ್ರಾರ್ಥಿಸುತ್ತೇವೆ!', false);
        toast('Prayer request sent ✓');
      } else if (r && /unknown action/i.test(r.error || '')) {
        prStatus('Prayer request could not be sent yet — church backend update is pending. ' +
          'Your text is kept here; please try again later. · ಸ್ವಲ್ಪ ಸಮಯದ ನಂತರ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.', true);
      } else {
        prStatus((r && r.error) || 'Could not send. Please try again. Your text is kept here.', true);
      }
    }).catch(function () {
      btn.disabled = false;
      prStatus('Network error. Check internet and try again. Your text is kept here. · ಇಂಟರ್ನೆಟ್ ಪರಿಶೀಲಿಸಿ.', true);
    });
  });
}

/* ----- sermon notes ----- */
function renderSermons() {
  var el = $('sermonSection'); if (!el) return;
  el.innerHTML = '<h3>🎙️ Sunday Sermon Notes · <span lang="kn">ಭಾನುವಾರ ಸಂದೇಶ ಟಿಪ್ಪಣಿ</span></h3>' +
    SERMON_NOTES.map(function (sn, i) {
      return '<div class="sermon-item">' +
        '<button type="button" class="sermon-head" data-sermon="' + i + '">' +
        '<strong>' + escHtml(sn.title) + '</strong>' +
        (sn.date ? '<span>' + escHtml(sn.date) + '</span>' : '') +
        '<span>' + escHtml(sn.scripture) + ' · <span lang="kn">' + escHtml(sn.scriptureKn) + '</span></span>' +
        '</button>' +
        '<div class="sermon-body" id="sermonBody' + i + '" hidden>' +
        '<p lang="kn"><strong>' + escHtml(sn.titleKn) + '</strong></p>' +
        '<ol>' + sn.points.map(function (pt) { return '<li>' + escHtml(pt) + '</li>'; }).join('') + '</ol>' +
        '<ol lang="kn">' + sn.pointsKn.map(function (pt) { return '<li>' + escHtml(pt) + '</li>'; }).join('') + '</ol>' +
        '</div></div>';
    }).join('');
  el.querySelectorAll('[data-sermon]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var body = $('sermonBody' + btn.getAttribute('data-sermon'));
      if (body) body.hidden = !body.hidden;
    });
  });
}

/* ----- events ----- */
function eventDateTime(ev) {
  if (!ev.date) return null;
  var d = new Date(ev.date + 'T' + (ev.time || '10:00') + ':00');
  return isNaN(d.getTime()) ? null : d;
}
function downloadIcs(ev) {
  var start = eventDateTime(ev); if (!start) return;
  var end = new Date(start.getTime() + 2 * 60 * 60 * 1000);
  function fmt(d) {
    return d.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
  }
  var ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Calvary Bible//EN',
    'BEGIN:VEVENT', 'UID:' + Date.now() + '@calvarybible',
    'DTSTAMP:' + fmt(new Date()), 'DTSTART:' + fmt(start), 'DTEND:' + fmt(end),
    'SUMMARY:' + ev.title.replace(/,/g, '\\,'),
    'LOCATION:' + (ev.place || CHURCH_INFO.name).replace(/,/g, '\\,'),
    'DESCRIPTION:' + (ev.desc || '').replace(/,/g, '\\,'),
    'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  var blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  var a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'calvary-event.ics';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
}
function renderEvents() {
  var el = $('eventsSection'); if (!el) return;
  var now = new Date();
  var upcoming = EVENTS.filter(function (ev) {
    var d = eventDateTime(ev);
    return !d || d >= new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }).sort(function (a, b) {
    var da = eventDateTime(a), db = eventDateTime(b);
    if (!da && !db) return 0; if (!da) return 1; if (!db) return -1;
    return da - db;
  });
  var nf = nextFestival(now);
  var nfHtml = nf ? '<p class="next-festival">' + nf.festival.icon + ' <strong>Next festival: ' +
    escHtml(nf.festival.nameEn) + ' · <span lang="kn">' + escHtml(nf.festival.nameKn) + '</span></strong> — ' +
    nf.mainDate.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) +
    (nf.days === 0 ? ' (today · ಇಂದು)' : ' (in ' + nf.days + (nf.days === 1 ? ' day' : ' days') + ')') +
    '<br>' + escHtml(nf.festival.refEn) + ' · <span lang="kn">' + escHtml(nf.festival.refKn) + '</span></p>' : '';
  el.innerHTML = '<h3>📅 Upcoming Events · <span lang="kn">ಮುಂಬರುವ ಕಾರ್ಯಕ್ರಮಗಳು</span></h3>' + nfHtml +
    (upcoming.length ? upcoming.map(function (ev, i) {
      var d = eventDateTime(ev);
      var when = d
        ? d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) +
          (ev.time ? ' · ' + d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }) : '')
        : 'Date to be updated · ದಿನಾಂಕ ನವೀಕರಿಸಬೇಕು';
      return '<div class="event-item"><p><strong>' + escHtml(ev.title) + '</strong></p>' +
        '<p lang="kn">' + escHtml(ev.titleKn) + '</p>' +
        '<p>🗓️ ' + escHtml(when) + (ev.place ? ' · 📍 ' + escHtml(ev.place) : '') + '</p>' +
        '<p>' + escHtml(ev.desc) + '</p><p lang="kn">' + escHtml(ev.descKn) + '</p>' +
        (d ? '<div class="card-actions"><button type="button" data-ics="' + i +
          '">Add to calendar · <span lang="kn">ಕ್ಯಾಲೆಂಡರ್‌ಗೆ ಸೇರಿಸಿ</span></button></div>' : '') +
        '</div>';
    }).join('') : '<p>No upcoming events. · ಕಾರ್ಯಕ್ರಮಗಳಿಲ್ಲ.</p>');
  el.querySelectorAll('[data-ics]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      downloadIcs(upcoming[Number(btn.getAttribute('data-ics'))]);
    });
  });
}

/* ----- kids stories ----- */
function renderKids() {
  var el = $('kidsSection'); if (!el) return;
  el.innerHTML = '<h3>🧒 Kids Bible Stories · <span lang="kn">ಮಕ್ಕಳ ಬೈಬಲ್ ಕಥೆಗಳು</span></h3>' +
    '<div class="kids-grid">' + KIDS_STORIES.map(function (st, i) {
      return '<button type="button" class="home-tile kids-tile" data-kids="' + i + '">' +
        '<strong>' + escHtml(st.titleEn) + '</strong><span lang="kn">' + escHtml(st.titleKn) + '</span></button>';
    }).join('') + '</div><div id="kidsDetail"></div>';
  el.querySelectorAll('[data-kids]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var st = KIDS_STORIES[Number(btn.getAttribute('data-kids'))];
      var detail = $('kidsDetail');
      detail.innerHTML =
        '<div class="kids-story"><h4>' + escHtml(st.titleEn) + ' · <span lang="kn">' + escHtml(st.titleKn) + '</span></h4>' +
        '<p class="meta">' + escHtml(st.refEn) + ' · <span lang="kn">' + escHtml(st.refKn) + '</span></p>' +
        '<p>' + escHtml(st.storyEn) + '</p><p lang="kn">' + escHtml(st.storyKn) + '</p>' +
        '<p><strong>❓ ' + escHtml(st.questionEn) + '</strong></p>' +
        '<p lang="kn"><strong>' + escHtml(st.questionKn) + '</strong></p>' +
        '<div class="card-actions">' +
        '<button type="button" id="kidsAnswerBtn">Show answer · <span lang="kn">ಉತ್ತರ ನೋಡಿ</span></button>' +
        '<button type="button" id="kidsReadBtn">🔊 Read story · <span lang="kn">ಕಥೆ ಓದಿ</span></button></div>' +
        '<p id="kidsAnswer" hidden>✓ ' + escHtml(st.answerEn) +
        '<br><span lang="kn">' + escHtml(st.answerKn) + '</span></p></div>';
      $('kidsAnswerBtn').addEventListener('click', function () { $('kidsAnswer').hidden = false; });
      $('kidsReadBtn').addEventListener('click', function () {
        speakItems([{ text: st.titleEn + '. ' + st.storyEn, lang: 'en-IN' },
                    { text: st.titleKn + '. ' + st.storyKn, lang: 'kn-IN' }]);
      });
      detail.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  });
}

/* ----- verse image share (canvas) ----- */
function wrapCanvasText(ctx, text, maxWidth) {
  var words = String(text || '').split(/\s+/).filter(Boolean);
  var lines = [], line = '';
  words.forEach(function (w) {
    var trial = line ? line + ' ' + w : w;
    if (ctx.measureText(trial).width > maxWidth && line) { lines.push(line); line = w; }
    else line = trial;
  });
  if (line) lines.push(line);
  return lines;
}
function makeVerseImage(v) {
  var W = 1080, H = 1350;
  var canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  var ctx = canvas.getContext('2d');
  var grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#6d2230'); grad.addColorStop(0.55, '#5b1a24'); grad.addColorStop(1, '#3d1018');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = '#c9a24b'; ctx.lineWidth = 4;
  ctx.strokeRect(42, 42, W - 84, H - 84);
  ctx.lineWidth = 1.5; ctx.strokeRect(60, 60, W - 120, H - 120);
  /* gold cross */
  ctx.fillStyle = '#c9a24b';
  ctx.fillRect(W / 2 - 17, 118, 34, 150);
  ctx.fillRect(W / 2 - 58, 158, 116, 30);
  ctx.textAlign = 'center';
  var y = 350;
  var langs = selectedLangs().filter(function (l) { return v[l]; });
  if (!langs.length) langs = ['en'];
  langs.forEach(function (lang, li) {
    ctx.fillStyle = li === 0 ? '#fdf8ee' : '#f2d98c';
    ctx.font = (li === 0 ? '600 ' : '') + '46px Georgia, serif';
    var lines = wrapCanvasText(ctx, v[lang], W - 220);
    lines.forEach(function (line) { ctx.fillText(line, W / 2, y); y += 64; });
    y += 26;
  });
  ctx.fillStyle = '#c9a24b';
  ctx.font = '700 44px Georgia, serif';
  ctx.fillText(refLabel(v.bookId, v.chapter, v.verse), W / 2, Math.min(y + 30, H - 240));
  ctx.fillStyle = '#fdf8ee';
  ctx.font = '600 38px Georgia, serif';
  ctx.fillText('✝ Calvary AG Church, Hoskote Malur', W / 2, H - 150);
  ctx.fillStyle = '#c9a24b';
  ctx.font = '32px Georgia, serif';
  ctx.fillText('Calvary Bible', W / 2, H - 100);
  return canvas;
}
function shareVerseImage(v) {
  try {
    var canvas = makeVerseImage(v);
    var fileName = 'calvary-verse-' + v.bookId + '-' + v.chapter + '-' + v.verse + '.png';
    canvas.toBlob(function (blob) {
      if (!blob) { toast('Could not make image.'); return; }
      var file = null;
      try { file = new File([blob], fileName, { type: 'image/png' }); } catch (e) { file = null; }
      if (file && navigator.canShare && navigator.canShare({ files: [file] }) && navigator.share) {
        navigator.share({ files: [file], title: 'Calvary Bible verse',
          text: refLabel(v.bookId, v.chapter, v.verse) + ' — Calvary AG Church, Hoskote Malur'
        }).catch(function () { /* user cancelled */ });
      } else {
        var a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = fileName;
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
        toast('Verse image downloaded ✓ Share it on WhatsApp Status');
      }
    }, 'image/png');
  } catch (e) {
    toast('Could not make image on this phone.');
  }
}

/* ----- audio chapter: continuous play, auto next, pause, speed ----- */
var audioChapterMode = false;
function chapterSpeechItems() {
  var b = book();
  var items = [];
  selectedLangs().forEach(function (lang) {
    items.push({ text: b[lang] + ', ' + LANG_INFO[lang].chapterWord + ' ' + state.chapter,
                 lang: LANG_INFO[lang].speech });
  });
  state.verses.forEach(function (v) {
    verseSpeechItems(v).forEach(function (item) { items.push(item); });
  });
  return items;
}
function playChapterAudio() {
  if (!state.verses.length) { toast('Chapter is still loading…'); return; }
  audioChapterMode = true;
  speakItems(chapterSpeechItems(), { onDone: function () {
    if (!audioChapterMode) return;
    var auto = $('audioAutoNext');
    if (!auto || !auto.checked) { audioChapterMode = false; return; }
    var b = book(), idx = BOOKS.indexOf(b);
    var nextBook = b, nextChapter = state.chapter + 1;
    if (nextChapter > b.chapters) {
      if (idx === BOOKS.length - 1) { audioChapterMode = false; toast('Bible reading finished ✓'); return; }
      nextBook = BOOKS[idx + 1]; nextChapter = 1;
    }
    showView('bible', true);
    openChapter(nextBook.id, nextChapter, null, { keepAudio: true }).then(function () {
      if (audioChapterMode && state.verses.length) playChapterAudio();
    }).catch(function () {
      audioChapterMode = false;
      toast('Could not load next chapter for audio.');
    });
  } });
}

/* ----- offline downloads ----- */
var downloadCancel = false;
function downloadsRegistry() { return lsGet('calvaryBible.downloads', {}); }
function bookDownloadedChapters(bookId) {
  var b = BOOK_BY_ID[bookId], count = 0;
  for (var c = 1; c <= b.chapters; c++) if (readChapterCache(bookId, c)) count++;
  return count;
}
function renderOffline() {
  var el = $('offlineSection'); if (!el) return;
  var b = book();
  var registry = downloadsRegistry();
  var online = navigator.onLine !== false;
  var downloaded = Object.keys(registry).map(function (id) {
    var bk = BOOK_BY_ID[id]; if (!bk) return '';
    var have = bookDownloadedChapters(id);
    return '<li><strong>' + escHtml(bk.en) + ' · <span lang="kn">' + escHtml(bk.kn) + '</span></strong> — ' +
      have + '/' + bk.chapters + ' chapters ' +
      '<button type="button" data-delete-download="' + id + '">Delete · ಅಳಿಸಿ</button></li>';
  }).join('');
  el.innerHTML =
    '<h3>⬇️ Offline Reading · <span lang="kn">ಆಫ್‌ಲೈನ್ ಓದು</span></h3>' +
    '<p id="offlineStatus">' + (online ? '🟢 Online' : '🔴 Offline — downloaded chapters will open without internet') + '</p>' +
    '<p>Download the current book in selected languages, then read without internet. ' +
    '<span lang="kn">ಈಗಿನ ಪುಸ್ತಕವನ್ನು ಡೌನ್‌ಲೋಡ್ ಮಾಡಿ, ಇಂಟರ್ನೆಟ್ ಇಲ್ಲದೆ ಓದಿ.</span></p>' +
    '<p><strong>Current book:</strong> ' + escHtml(b.en) + ' · <span lang="kn">' + escHtml(b.kn) +
    '</span> (' + b.chapters + ' chapters, ' + bookDownloadedChapters(b.id) + ' already saved)</p>' +
    '<div class="card-actions">' +
    '<button type="button" id="downloadBookBtn">⬇ Download ' + escHtml(b.en) + ' · <span lang="kn">ಡೌನ್‌ಲೋಡ್</span></button>' +
    '<button type="button" id="cancelDownloadBtn" hidden>Cancel · <span lang="kn">ರದ್ದು</span></button></div>' +
    '<progress id="downloadProgress" max="100" value="0" hidden></progress>' +
    '<p id="downloadStatus" class="register-status" role="status" aria-live="polite"></p>' +
    (downloaded ? '<h4>Downloaded books · <span lang="kn">ಡೌನ್‌ಲೋಡ್ ಆದ ಪುಸ್ತಕಗಳು</span></h4>' +
      '<ul class="feature-list">' + downloaded + '</ul>' : '<p>No books downloaded yet.</p>');
  $('downloadBookBtn').addEventListener('click', downloadCurrentBook);
  $('cancelDownloadBtn').addEventListener('click', function () { downloadCancel = true; });
  el.querySelectorAll('[data-delete-download]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      deleteDownload(btn.getAttribute('data-delete-download'));
    });
  });
}
function deleteDownload(bookId) {
  var b = BOOK_BY_ID[bookId]; if (!b) return;
  for (var c = 1; c <= b.chapters; c++) {
    try { localStorage.removeItem(chapterCacheKey(bookId, c)); } catch (e) {}
  }
  var registry = downloadsRegistry();
  delete registry[bookId];
  lsSet('calvaryBible.downloads', registry);
  toast(b.en + ' download deleted');
  renderOffline();
}
function downloadCurrentBook() {
  var b = book();
  var langs = selectedLangs();
  var btn = $('downloadBookBtn'), cancelBtn = $('cancelDownloadBtn');
  var bar = $('downloadProgress'), status = $('downloadStatus');
  downloadCancel = false;
  btn.disabled = true; cancelBtn.hidden = false; bar.hidden = false;
  var chapter = 1, savedCount = 0, failed = 0;
  function finish(msg, isError) {
    btn.disabled = false; cancelBtn.hidden = true;
    status.textContent = msg;
    status.classList.toggle('is-error', !!isError);
    status.classList.toggle('is-ok', !isError);
    if (savedCount > 0) {
      var registry = downloadsRegistry();
      registry[b.id] = { langs: langs, chapters: savedCount, ts: Date.now() };
      lsSet('calvaryBible.downloads', registry);
    }
    setTimeout(renderOffline, 1200);
  }
  function step() {
    if (downloadCancel) { finish('Download cancelled. ' + savedCount + ' chapters saved.', true); return; }
    if (chapter > b.chapters) {
      finish('✓ ' + b.en + ' downloaded (' + savedCount + '/' + b.chapters +
        ' chapters). Now read offline!' + (failed ? ' ' + failed + ' failed — try again.' : ''), !!failed);
      return;
    }
    var current = chapter++;
    bar.value = Math.round(((current - 1) / b.chapters) * 100);
    status.textContent = 'Downloading ' + b.en + ' chapter ' + current + '/' + b.chapters + '…';
    loadChapter(b.id, current, langs).then(function (data) {
      var ok = writeChapterCache(b.id, current, { verses: data.verses, headings: data.headings });
      if (ok) savedCount++;
      else {
        failed++;
        finish('Phone storage full. Saved ' + savedCount + ' chapters of ' + b.en +
          '. Delete a downloaded book and try again.', true);
        return;
      }
      bar.value = Math.round((current / b.chapters) * 100);
      step();
    }).catch(function () {
      failed++;
      step();
    });
  }
  step();
}
function setupOfflineIndicator() {
  function update() {
    var el = $('offlineStatus');
    if (el) {
      el.textContent = navigator.onLine === false
        ? '🔴 Offline — downloaded chapters will open without internet'
        : '🟢 Online';
    }
  }
  window.addEventListener('online', update);
  window.addEventListener('offline', update);
}

/* ----- feature setup / render ----- */
function renderFeatures() {
  renderChurch();
  renderDailyPrayer();
  renderEvents();
  renderSermons();
  renderKids();
  renderOffline();
}
function setupFeatures() {
  renderFeatures();
  setupPrayerRequest();
  setupOfflineIndicator();
}


/* ---------- init ---------- */

function applyLang() {
  state.lang = normalizeLangMode(state.lang);
  document.body.setAttribute('data-lang', state.lang);
  document.querySelectorAll('.lang-select').forEach(function (sel) {
    sel.value = state.lang;
  });
  updateHeader();
}
function onLangChange(mode) {
  state.lang = normalizeLangMode(mode);
  applyLang(); savePrefs();
  refreshVoiceGenderNote();
  renderDaily(); refreshDaily();
  /* Reload chapter only if a newly selected language is not loaded yet. */
  var missing = state.verses.length && selectedLangs().some(function (l) {
    return !state.verses.some(function (v) { return v[l]; });
  });
  if (missing) openChapter(state.bookId, state.chapter, state.verse);
  else if (state.verses.length) { renderVerses(); if (state.verse) scrollToVerse(state.verse); }
  if (currentView === 'more') renderSaved();
}

function applyFont() {
  var size = 1.08 + state.fontStep * 0.12;
  document.documentElement.style.setProperty('--verse-size', size.toFixed(2) + 'rem');
}

function init() {
  var prefs = lsGet('calvary-bible-prefs', null);
  if (prefs && BOOK_BY_ID[prefs.bookId]) {
    state.bookId = prefs.bookId;
    state.chapter = Math.min(Math.max(1, prefs.chapter || 1), BOOK_BY_ID[prefs.bookId].chapters);
    state.verse = prefs.verse || null;
    state.lang = normalizeLangMode(prefs.lang);
    state.fontStep = Math.max(-2, Math.min(4, prefs.fontStep || 0));
    state.voiceGender = normalizeVoiceGender(prefs.voiceGender);
    state.voiceEngine = normalizeVoiceEngine(prefs.voiceEngine);
  }
  if (prefs && prefs.festivalTheme === 'off') state.festivalTheme = 'off';
  applyLang();
  applyFont();

  $('bookBtn').addEventListener('click', function () { openIndex('books'); });
  $('chapterBtn').addEventListener('click', function () { openIndex('chapters'); });
  $('pickerClose').addEventListener('click', closePicker);
  $('pickerOverlay').addEventListener('click', function (e) {
    if (e.target === $('pickerOverlay')) closePicker();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closePicker();
  });
  $('bookSearch').addEventListener('input', function (e) { renderBookList(e.target.value); });

  $('verseSelect').addEventListener('change', function (e) {
    var n = parseInt(e.target.value, 10);
    selectVerse(n, false);
    scrollToVerse(n);
  });

  document.querySelectorAll('.lang-select').forEach(function (sel) {
    sel.addEventListener('change', function () { onLangChange(sel.value); });
  });
  $('fontDown').addEventListener('click', function () {
    state.fontStep = Math.max(-2, state.fontStep - 1); applyFont(); savePrefs();
  });
  $('fontUp').addEventListener('click', function () {
    state.fontStep = Math.min(4, state.fontStep + 1); applyFont(); savePrefs();
  });

  $('prevBtn').addEventListener('click', function () { stepChapter(-1); });
  $('prevBtn2').addEventListener('click', function () { stepChapter(-1); });
  $('nextBtn').addEventListener('click', function () { stepChapter(1); });
  $('nextBtn2').addEventListener('click', function () { stepChapter(1); });
  $('retryBtn').addEventListener('click', function () {
    setStatus(null);
    openChapter(state.bookId, state.chapter, state.verse);
  });

  $('searchForm').addEventListener('submit', function (e) {
    e.preventDefault();
    doSearch($('searchInput').value);
  });
  setupSearchClear();

  setupFestivalTheme();
  setupSplash();
  setupViews();
  setupIndex();
  setupReaderChrome();
  setupHome();
  setupPlans();
  setupMore();
  setupFeatures();
  setupVoice();
  setupRegister();
  setupAccount();
  setupReadAloud();
  setupInstall();
  openChapter(state.bookId, state.chapter, state.verse);

  if ('serviceWorker' in navigator) {
    /* Apply new versions quickly: check for an update on every load, and
       reload once when a new worker takes control (not on first install). */
    var hadController = !!navigator.serviceWorker.controller;
    var swReloaded = false;
    navigator.serviceWorker.addEventListener('controllerchange', function () {
      if (!hadController || swReloaded) return;
      try {
        if (sessionStorage.getItem('calvaryBible.swReloaded')) return;
        sessionStorage.setItem('calvaryBible.swReloaded', '1');
      } catch (e) { /* sessionStorage optional; swReloaded still guards */ }
      swReloaded = true;
      window.location.reload();
    });
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').then(function (reg) {
        if (reg && reg.update) reg.update().catch(function () {});
      }).catch(function () { /* offline support optional */ });
    });
  }
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
}

/* Exported for Node-based verification of the reference parser. */
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { BOOKS: BOOKS, parseReference: parseReference, parseNumberTokens: parseNumberTokens, validEmail: validEmail, validMobile: validMobile, normMobile: normMobile, PLANS: PLANS, DAILY_VERSES: DAILY_VERSES, PROMISE_2027: PROMISE_2027, promise2027Text: promise2027Text, SPLASH_VERSES: SPLASH_VERSES, QUIZ: QUIZ, FACTS: FACTS, CHURCH_INFO: CHURCH_INFO, DAILY_PRAYERS: DAILY_PRAYERS, SERMON_NOTES: SERMON_NOTES, EVENTS: EVENTS, KIDS_STORIES: KIDS_STORIES, TRANSLATIONS: TRANSLATIONS, LANG_MODES: LANG_MODES, normalizeLangMode: normalizeLangMode, normalizeVoiceGender: normalizeVoiceGender, classifyVoiceGender: classifyVoiceGender, pickVoiceFrom: pickVoiceFrom, normalizeVoiceEngine: normalizeVoiceEngine, voiceScore: voiceScore, splitTextForTts: splitTextForTts, expandSpeechItems: expandSpeechItems, extractChapter: extractChapter, loadChapter: loadChapter, FESTIVALS: FESTIVALS, easterSunday: easterSunday, detectFestival: detectFestival, nextFestival: nextFestival, festivalPeriods: festivalPeriods, festivalFxMode: festivalFxMode, festivalFxState: festivalFxState, syncFestivalFx: syncFestivalFx, stopFestivalFx: stopFestivalFx, moveFestivalFxOutOfSplash: moveFestivalFxOutOfSplash };
}
