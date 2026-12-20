'use strict';
/* Calvary Bible — Calvary AG Church, Hoskote
   English + Kannada Bible PWA. Scripture fetched at runtime from the
   Free Use Bible API (bible.helloao.org): ENGWEBP (World English Bible)
   and kan_irv (Kannada Indian Revised Version 2019). */

var API_BASE = 'https://bible.helloao.org/api';

/* Believer registration API (Google Apps Script web app).
   After deploying backend/Code.gs, paste the Web app URL between the quotes.
   Example: var REGISTER_API_URL = 'https://script.google.com/macros/s/XXXX/exec';
   Leave empty until deployed: app then shows "Registration opening soon". */
var REGISTER_API_URL = 'https://script.google.com/macros/s/AKfycbxl5gXd2sZ4FlDCZU6xlXcBd-jeD15ZXbgD6sauWXw0dfSIR3em-1hlafC5v8zRdd8NdA/exec';

var TRANSLATIONS = { en: 'ENGWEBP', kn: 'kan_irv' };

/* id, English, Kannada, chapters, testament, aliases (transliterations/abbrev) */
var BOOKS = [
  ['GEN','Genesis','ಆದಿಕಾಂಡ',50,'OT',['gen','aadikaanda','adikanda']],
  ['EXO','Exodus','ವಿಮೋಚನಕಾಂಡ',40,'OT',['ex','exod','vimochanakanda']],
  ['LEV','Leviticus','ಯಾಜಕಕಾಂಡ',27,'OT',['lev','yajakakanda']],
  ['NUM','Numbers','ಅರಣ್ಯಕಾಂಡ',36,'OT',['num','aranyakanda']],
  ['DEU','Deuteronomy','ಧರ್ಮೋಪದೇಶಕಾಂಡ',34,'OT',['deut','deu','dharmopadeshakanda']],
  ['JOS','Joshua','ಯೆಹೋಶುವ',24,'OT',['josh','jos','yehoshua','yehoshuv']],
  ['JDG','Judges','ನ್ಯಾಯಸ್ಥಾಪಕರು',21,'OT',['judg','jdg','nyayasthapakaru']],
  ['RUT','Ruth','ರೂತಳು',4,'OT',['rut','roothalu','ruthalu']],
  ['1SA','1 Samuel','1 ಸಮುವೇಲ',31,'OT',['1 sam','1samuel','samuvel']],
  ['2SA','2 Samuel','2 ಸಮುವೇಲ',24,'OT',['2 sam','2samuel']],
  ['1KI','1 Kings','1 ಅರಸುಗಳು',22,'OT',['1 kgs','1kings','arasugalu']],
  ['2KI','2 Kings','2 ಅರಸುಗಳು',25,'OT',['2 kgs','2kings']],
  ['1CH','1 Chronicles','1 ಪೂರ್ವಕಾಲವೃತ್ತಾಂತ',29,'OT',['1 chron','1chronicles','poorvakaalavruttanta']],
  ['2CH','2 Chronicles','2 ಪೂರ್ವಕಾಲವೃತ್ತಾಂತ',36,'OT',['2 chron','2chronicles']],
  ['EZR','Ezra','ಎಜ್ರ',10,'OT',['ezr','ejra']],
  ['NEH','Nehemiah','ನೆಹೆಮೀಯ',13,'OT',['neh','nehemeeya']],
  ['EST','Esther','ಎಸ್ತೇರಳು',10,'OT',['est','estheralu','esther']],
  ['JOB','Job','ಯೋಬ',42,'OT',['yob','yoba']],
  ['PSA','Psalms','ಕೀರ್ತನೆಗಳು',150,'OT',['psalm','ps','psa','keerthanegalu','kirthanegalu','sankeerthane']],
  ['PRO','Proverbs','ಜ್ಞಾನೋಕ್ತಿಗಳು',31,'OT',['prov','pro','jnanoktigalu','gnanoktigalu']],
  ['ECC','Ecclesiastes','ಪ್ರಸಂಗಿ',12,'OT',['eccl','ecc','prasangi']],
  ['SNG','Song of Solomon','ಪರಮಗೀತ',8,'OT',['song','canticles','paramageeta','song of songs']],
  ['ISA','Isaiah','ಯೆಶಾಯ',66,'OT',['isa','yesai','yesaya','yeshaya','eshaya']],
  ['JER','Jeremiah','ಯೆರೆಮೀಯ',52,'OT',['jer','yeremeeya','yeremiya']],
  ['LAM','Lamentations','ಪ್ರಲಾಪಗಳು',5,'OT',['lam','pralapagalu']],
  ['EZK','Ezekiel','ಯೆಹೆಜ್ಕೇಲ',48,'OT',['ezek','ezk','yehejkela','yehezkel']],
  ['DAN','Daniel','ದಾನಿಯೇಲ',12,'OT',['dan','daaneeyela','daniyela']],
  ['HOS','Hosea','ಹೋಶೇಯ',14,'OT',['hos','hosheya']],
  ['JOL','Joel','ಯೋವೇಲ',3,'OT',['yovel','yovela']],
  ['AMO','Amos','ಆಮೋಸ',9,'OT',['aamosa','amosa']],
  ['OBA','Obadiah','ಓಬದ್ಯ',1,'OT',['obad','oba','obadya']],
  ['JON','Jonah','ಯೋನ',4,'OT',['yona','yonah']],
  ['MIC','Micah','ಮೀಕ',7,'OT',['mic','meeka']],
  ['NAM','Nahum','ನಹೂಮ',3,'OT',['nah','nam','nahooma']],
  ['HAB','Habakkuk','ಹಬಕ್ಕೂಕ',3,'OT',['hab','habakkooka']],
  ['ZEP','Zephaniah','ಚೆಫನ್ಯ',3,'OT',['zeph','zep','chephanya']],
  ['HAG','Haggai','ಹಗ್ಗಾಯ',2,'OT',['hag','haggaya']],
  ['ZEC','Zechariah','ಜೆಕರ್ಯ',14,'OT',['zech','zec','jekarya']],
  ['MAL','Malachi','ಮಲಾಕಿ',4,'OT',['mal','malaaki']],
  ['MAT','Matthew','ಮತ್ತಾಯ',28,'NT',['matt','mat','mattaya','matthaya']],
  ['MRK','Mark','ಮಾರ್ಕ',16,'NT',['mk','mrk','marka']],
  ['LUK','Luke','ಲೂಕ',24,'NT',['lk','luk','luka','looka']],
  ['JHN','John','ಯೋಹಾನ',21,'NT',['jn','jhn','yohana','yohanan','johana']],
  ['ACT','Acts','ಅಪೊಸ್ತಲರ ಕೃತ್ಯಗಳು',28,'NT',['acts of the apostles','apostalara krutyagalu','krutyagalu']],
  ['ROM','Romans','ರೋಮಾಪುರದವರಿಗೆ',16,'NT',['rom','romapuradavarige']],
  ['1CO','1 Corinthians','1 ಕೊರಿಂಥದವರಿಗೆ',16,'NT',['1 cor','1corinthians','korinthadavarige']],
  ['2CO','2 Corinthians','2 ಕೊರಿಂಥದವರಿಗೆ',13,'NT',['2 cor','2corinthians']],
  ['GAL','Galatians','ಗಲಾತ್ಯದವರಿಗೆ',6,'NT',['gal','galatyadavarige']],
  ['EPH','Ephesians','ಎಫೆಸದವರಿಗೆ',6,'NT',['eph','ephesadavarige','efesadavarige']],
  ['PHP','Philippians','ಫಿಲಿಪ್ಪಿಯವರಿಗೆ',4,'NT',['phil','php','philippiyavarige']],
  ['COL','Colossians','ಕೊಲೊಸ್ಸೆಯವರಿಗೆ',4,'NT',['col','kolosseyavarige']],
  ['1TH','1 Thessalonians','1 ಥೆಸಲೋನೀಕದವರಿಗೆ',5,'NT',['1 thess','1thessalonians','thesaloneekadavarige']],
  ['2TH','2 Thessalonians','2 ಥೆಸಲೋನೀಕದವರಿಗೆ',3,'NT',['2 thess','2thessalonians']],
  ['1TI','1 Timothy','1 ತಿಮೊಥೆಯನಿಗೆ',6,'NT',['1 tim','1timothy','timotheyanige']],
  ['2TI','2 Timothy','2 ತಿಮೊಥೆಯನಿಗೆ',4,'NT',['2 tim','2timothy']],
  ['TIT','Titus','ತೀತನಿಗೆ',3,'NT',['tit','teetanige']],
  ['PHM','Philemon','ಫಿಲೆಮೋನನಿಗೆ',1,'NT',['philem','phm','philemonanige']],
  ['HEB','Hebrews','ಇಬ್ರಿಯರಿಗೆ',13,'NT',['heb','ibriyarige']],
  ['JAS','James','ಯಾಕೋಬನು',5,'NT',['jas','yakobanu','jakob']],
  ['1PE','1 Peter','1 ಪೇತ್ರನು',5,'NT',['1 pet','1peter','petranu']],
  ['2PE','2 Peter','2 ಪೇತ್ರನು',3,'NT',['2 pet','2peter']],
  ['1JN','1 John','1 ಯೋಹಾನನು',5,'NT',['1 jn','1john','yohananu']],
  ['2JN','2 John','2 ಯೋಹಾನನು',1,'NT',['2 jn','2john']],
  ['3JN','3 John','3 ಯೋಹಾನನು',1,'NT',['3 jn','3john']],
  ['JUD','Jude','ಯೂದನು',1,'NT',['yoodanu','judah']],
  ['REV','Revelation','ಪ್ರಕಟನೆ',22,'NT',['rev','prakatane','revelations']]
].map(function (b) {
  return { id: b[0], en: b[1], kn: b[2], chapters: b[3], testament: b[4], aliases: b[5] };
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

function normalizeText(s) {
  s = String(s || '');
  s = s.replace(/[೦-೯]/g, function (d) { return String(KN_DIGITS.indexOf(d)); });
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
    if (t === 'hundred' || t === 'ನೂರು') {
      if (current === null) current = 100;
      else if (lastScale < 100) current = current * 100;
      else { flush(); current = 100; }
      lastScale = 100; continue;
    }
    var val = null;
    if (Object.prototype.hasOwnProperty.call(EN_NUMBERS, t)) val = EN_NUMBERS[t];
    else if (Object.prototype.hasOwnProperty.call(KN_NUMBERS, t)) val = KN_NUMBERS[t];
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
  var forms = [book.en, book.kn, book.id].concat(book.aliases);
  /* also Kannada name without its leading number, e.g. "ಯೋಹಾನನು" */
  forms.push(book.kn.replace(/^\d+\s+/, ''));
  forms.push(book.en.replace(/^\d+\s+/, ''));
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
  var verseMatch = text.match(/^(.*?)\s+(?:verse|verses|v|ವಚನ|ವಾಕ್ಯ)\s+(.+)$/);
  if (verseMatch) { text = verseMatch[1]; versePart = verseMatch[2]; }
  /* Drop chapter filler words */
  text = text.replace(/\b(chapter|chap|ch)\b/g, ' ').replace(/ಅಧ್ಯಾಯ/g, ' ');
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
  lang: 'both', fontStep: 0, verses: [], headings: {}
};

function $(id) { return document.getElementById(id); }

function lsGet(key, fallback) {
  try { var v = localStorage.getItem(key); return v === null ? fallback : JSON.parse(v); }
  catch (e) { return fallback; }
}
function lsSet(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* storage full/blocked */ }
}

function savePrefs() {
  lsSet('calvary-bible-prefs', {
    bookId: state.bookId, chapter: state.chapter, verse: state.verse,
    lang: state.lang, fontStep: state.fontStep
  });
}

/* ---------- chapter fetching + caching ---------- */

function chapterCacheKey(bookId, chapter) { return 'calvary-bible-ch-' + bookId + '-' + chapter; }

function readChapterCache(bookId, chapter) {
  var hit = lsGet(chapterCacheKey(bookId, chapter), null);
  return (hit && Array.isArray(hit.verses) && hit.verses.length) ? hit : null;
}

function writeChapterCache(bookId, chapter, data) {
  lsSet(chapterCacheKey(bookId, chapter), data);
  /* keep at most ~60 cached chapters */
  try {
    var keys = [];
    for (var i = 0; i < localStorage.length; i++) {
      var k = localStorage.key(i);
      if (k && k.indexOf('calvary-bible-ch-') === 0) keys.push(k);
    }
    if (keys.length > 60) {
      keys.sort();
      keys.slice(0, keys.length - 60).forEach(function (k) { localStorage.removeItem(k); });
    }
  } catch (e) { /* ignore */ }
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

function loadChapter(bookId, chapter) {
  var urls = {
    en: API_BASE + '/' + TRANSLATIONS.en + '/' + bookId + '/' + chapter + '.simple.json',
    kn: API_BASE + '/' + TRANSLATIONS.kn + '/' + bookId + '/' + chapter + '.simple.json'
  };
  var settle = function (p) {
    return p.then(function (v) { return { ok: true, value: v }; },
                  function (e) { return { ok: false, error: e }; });
  };
  return Promise.all([settle(fetchJson(urls.en)), settle(fetchJson(urls.kn))])
    .then(function (results) {
      var en = results[0], kn = results[1];
      if (!en.ok && !kn.ok) throw new Error('network');
      var enData = en.ok ? extractChapter(en.value) : { verses: {}, headings: {} };
      var knData = kn.ok ? extractChapter(kn.value) : { verses: {}, headings: {} };
      var numbers = {};
      Object.keys(enData.verses).forEach(function (n) { numbers[n] = true; });
      Object.keys(knData.verses).forEach(function (n) { numbers[n] = true; });
      var verses = Object.keys(numbers).map(Number).sort(function (a, b) { return a - b; })
        .map(function (n) {
          return { n: n, en: enData.verses[n] || '', kn: knData.verses[n] || '' };
        });
      if (!verses.length) throw new Error('empty');
      var headings = {};
      Object.keys(knData.headings).forEach(function (k) { headings[k] = knData.headings[k]; });
      Object.keys(enData.headings).forEach(function (k) {
        if (!headings[k]) headings[k] = enData.headings[k];
      });
      return {
        verses: verses, headings: headings,
        missing: !en.ok ? 'en' : (!kn.ok ? 'kn' : null),
        fromCache: false
      };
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
  $('bookBtnText').textContent = b.en + ' · ' + b.kn;
  $('chapterBtnText').textContent = String(state.chapter);
  $('chapterTitle').textContent = b.en + ' ' + state.chapter;
  $('chapterTitleKn').textContent = b.kn + ' ' + state.chapter;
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
    el.className = 'verse' + (state.verse === v.n ? ' is-selected' : '');
    el.id = 'verse-' + v.n;
    el.setAttribute('role', 'button');
    el.setAttribute('tabindex', '0');
    el.title = 'Tap to copy verse';
    var num = document.createElement('span');
    num.className = 'verse-num'; num.textContent = v.n;
    el.appendChild(num);
    var hint = document.createElement('span');
    hint.className = 'verse-copy-hint'; hint.textContent = '⧉ copy';
    el.appendChild(hint);
    if (v.en) {
      var en = document.createElement('p');
      en.className = 'verse-en'; en.textContent = v.en;
      el.appendChild(en);
    }
    if (v.kn) {
      var kn = document.createElement('p');
      kn.className = 'verse-kn'; kn.lang = 'kn'; kn.textContent = v.kn;
      el.appendChild(kn);
    }
    el.addEventListener('click', function () { selectVerse(v.n, true); });
    el.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); selectVerse(v.n, true); }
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
  var b = book();
  var lines = ['📖 ' + b.en + ' ' + state.chapter + ':' + v.n +
               ' · ' + b.kn + ' ' + state.chapter + ':' + v.n];
  if (state.lang !== 'kn' && v.en) lines.push(v.en);
  if (state.lang !== 'en' && v.kn) lines.push(v.kn);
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
  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

var loadSeq = 0;
function openChapter(bookId, chapter, verse) {
  if (speechActive) stopReading();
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
    renderVerses();
    if (state.verse) scrollToVerse(state.verse);
  } else {
    $('verses').innerHTML = '<p class="loading">Loading… · ಲೋಡ್ ಆಗುತ್ತಿದೆ…</p>';
  }

  loadChapter(bookId, chapter).then(function (data) {
    if (seq !== loadSeq) return;
    state.verses = data.verses;
    state.headings = data.headings;
    writeChapterCache(bookId, chapter, { verses: data.verses, headings: data.headings });
    renderVerses();
    if (state.verse) {
      if (data.verses.some(function (v) { return v.n === state.verse; })) {
        scrollToVerse(state.verse);
      } else {
        toast(book().en + ' ' + chapter + ' has ' + data.verses.length + ' verses');
        state.verse = null; savePrefs();
      }
    }
    if (data.missing === 'kn') {
      setStatus('Kannada text could not be loaded right now. English is shown — tap Try again for both.', true);
    } else if (data.missing === 'en') {
      setStatus('English text could not be loaded right now. Kannada is shown — tap Try again for both.', true);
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

function openPicker(mode) {
  $('pickerOverlay').hidden = false;
  $('bookSearch').style.display = mode === 'book' ? '' : 'none';
  if (mode === 'book') {
    $('pickerTitle').textContent = 'Select book · ಪುಸ್ತಕ';
    $('bookSearch').value = '';
    renderBookList('');
    setTimeout(function () { $('bookSearch').focus(); }, 60);
  } else {
    $('pickerTitle').textContent = book().en + ' — select chapter';
    renderChapterGrid();
  }
}

function closePicker() { $('pickerOverlay').hidden = true; }

function renderBookList(query) {
  var q = normalizeText(query);
  var body = $('pickerBody');
  body.innerHTML = '';
  var matched = BOOKS.filter(function (b) {
    if (!q) return true;
    return bookNameForms(b).some(function (f) { return f.indexOf(q) !== -1; });
  });
  if (!matched.length) {
    body.innerHTML = '<p class="no-results">No book found. Try “John” or “ಯೋಹಾನ”.</p>';
    return;
  }
  [['OT', 'Old Testament · ಹಳೆಯ ಒಡಂಬಡಿಕೆ'], ['NT', 'New Testament · ಹೊಸ ಒಡಂಬಡಿಕೆ']]
    .forEach(function (group) {
      var inGroup = matched.filter(function (b) { return b.testament === group[0]; });
      if (!inGroup.length) return;
      var title = document.createElement('h3');
      title.className = 'testament-title';
      title.textContent = group[1];
      body.appendChild(title);
      var list = document.createElement('div');
      list.className = 'book-list';
      inGroup.forEach(function (b) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'book-item' + (b.id === state.bookId ? ' is-current' : '');
        var en = document.createElement('span');
        en.className = 'book-en'; en.textContent = b.en;
        var kn = document.createElement('span');
        kn.className = 'book-kn'; kn.lang = 'kn'; kn.textContent = b.kn;
        btn.appendChild(en); btn.appendChild(kn);
        btn.addEventListener('click', function () {
          state.bookId = b.id;
          $('pickerTitle').textContent = b.en + ' · ' + b.kn + ' — select chapter';
          $('bookSearch').style.display = 'none';
          renderChapterGrid();
        });
        list.appendChild(btn);
      });
      body.appendChild(list);
    });
}

function renderChapterGrid() {
  var b = book();
  var body = $('pickerBody');
  body.innerHTML = '';
  var grid = document.createElement('div');
  grid.className = 'chapter-grid';
  for (var c = 1; c <= b.chapters; c++) {
    (function (chapter) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'chapter-cell' + (chapter === state.chapter ? ' is-current' : '');
      btn.textContent = chapter;
      btn.addEventListener('click', function () {
        closePicker();
        openChapter(b.id, chapter, null);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
      grid.appendChild(btn);
    })(c);
  }
  body.appendChild(grid);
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
  status.textContent = 'Opening ' + b.en + ' ' + ref.chapter +
    (ref.verse ? ':' + ref.verse : '') + ' · ' + b.kn + ' ' + ref.chapter +
    (ref.verse ? ':' + ref.verse : '');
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
    recognition.lang = state.lang === 'kn' ? 'kn-IN' : 'en-IN';
    recognition.interimResults = false;
    recognition.maxAlternatives = 3;
    recognition.onstart = function () {
      listening = true;
      micBtn.classList.add('is-listening');
      $('searchStatus').textContent = state.lang === 'kn'
        ? '🎤 ಕೇಳುತ್ತಿದೆ… ಪುಸ್ತಕ, ಅಧ್ಯಾಯ, ವಚನ ಹೇಳಿ'
        : '🎤 Listening… say book, chapter and verse, e.g. “John chapter 10 verse 11”';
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
var currentUtterance = null; /* keep ref: iOS Safari GC bug */

function pickVoice(lang) {
  if (!('speechSynthesis' in window)) return null;
  var voices = window.speechSynthesis.getVoices() || [];
  var prefix = lang.split('-')[0];
  return voices.filter(function (v) { return v.lang === lang; })[0] ||
         voices.filter(function (v) { return v.lang && v.lang.indexOf(prefix) === 0; })[0] ||
         null;
}

function setSpeakingUI(speaking) {
  speechActive = speaking;
  $('stopReadBtn').hidden = !speaking;
  $('readVerseBtn').disabled = speaking;
  $('readChapterBtn').disabled = speaking;
}

function stopReading() {
  speechQueue = [];
  if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  setSpeakingUI(false);
}

function speakNext() {
  if (!speechQueue.length) { setSpeakingUI(false); return; }
  var item = speechQueue.shift();
  var utter = new SpeechSynthesisUtterance(item.text);
  utter.lang = item.lang;
  var voice = pickVoice(item.lang);
  if (voice) utter.voice = voice;
  utter.rate = item.lang === 'kn-IN' ? 0.92 : 0.98;
  currentUtterance = utter;
  var advanced = false;
  var advance = function () {
    if (advanced) return;
    advanced = true;
    speakNext();
  };
  utter.onend = advance;
  utter.onerror = advance;
  window.speechSynthesis.speak(utter);
  /* iOS Safari sometimes starts paused */
  if (window.speechSynthesis.paused) window.speechSynthesis.resume();
}

function speakItems(items) {
  if (!('speechSynthesis' in window)) {
    toast('Read aloud is not supported in this browser. ಓದುವ ಸೌಲಭ್ಯ ಇಲ್ಲ.');
    return;
  }
  if (!items.length) {
    toast('Nothing to read yet — wait for the chapter to load.');
    return;
  }
  window.speechSynthesis.cancel();
  speechQueue = items.slice();
  setSpeakingUI(true);
  /* Warn once if Kannada voice missing, but still try kn-IN */
  var needsKn = items.some(function (i) { return i.lang === 'kn-IN'; });
  if (needsKn && !pickVoice('kn-IN')) {
    toast('No Kannada voice on this phone — trying anyway. ಕನ್ನಡ ಧ್ವನಿ ಇಲ್ಲ.');
  }
  speakNext();
}

function verseSpeechItems(v) {
  var items = [];
  if (state.lang !== 'kn' && v.en) items.push({ text: v.en, lang: 'en-IN' });
  if (state.lang !== 'en' && v.kn) items.push({ text: v.kn, lang: 'kn-IN' });
  return items;
}

function setupReadAloud() {
  if ('speechSynthesis' in window) {
    window.speechSynthesis.getVoices();
    window.speechSynthesis.onvoiceschanged = function () {
      window.speechSynthesis.getVoices();
    };
  }
  $('readVerseBtn').addEventListener('click', function () {
    if (!state.verses.length) { toast('Chapter is still loading…'); return; }
    var n = state.verse || state.verses[0].n;
    if (!state.verse) selectVerse(n, false);
    var v = state.verses.filter(function (x) { return x.n === n; })[0];
    if (!v) return;
    scrollToVerse(n);
    speakItems(verseSpeechItems(v));
  });
  $('readChapterBtn').addEventListener('click', function () {
    if (!state.verses.length) { toast('Chapter is still loading…'); return; }
    var b = book();
    var items = [];
    if (state.lang !== 'kn') {
      items.push({ text: b.en + ', chapter ' + state.chapter, lang: 'en-IN' });
    }
    if (state.lang !== 'en') {
      items.push({ text: b.kn + ', ಅಧ್ಯಾಯ ' + state.chapter, lang: 'kn-IN' });
    }
    state.verses.forEach(function (v) {
      verseSpeechItems(v).forEach(function (item) { items.push(item); });
    });
    speakItems(items);
  });
  $('stopReadBtn').addEventListener('click', stopReading);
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
    var fam = $('regFamilyCount').value ? Number($('regFamilyCount').value) : '';
    if (fam !== '' && (fam < 1 || fam > 30)) { regStatus('Enter correct family members number.', true); return; }
    setRegBusy(true); regStatus('Submitting registration… · ನೋಂದಾಯಿಸಲಾಗುತ್ತಿದೆ…');
    registerApi({
      action: 'register', name: name, mobile: mobile, email: email,
      address: $('regAddress').value.trim(), age: age,
      baptism: $('regBaptism').value, baptismDate: $('regBaptismDate').value.trim(),
      familyCount: fam, familyNames: $('regFamilyNames').value.trim(),
      prayer: $('regPrayer').value.trim(), verificationToken: regState.token
    }).then(function (r) {
      setRegBusy(false);
      if (r && r.ok) {
        form.reset(); resetEmailVerification(); $('otpBlock').hidden = true; $('baptismDateWrap').hidden = true;
        regStatus('✓ Registration successful. God bless you! · ನೋಂದಣಿ ಯಶಸ್ವಿಯಾಗಿದೆ. ದೇವರು ಆಶೀರ್ವದಿಸಲಿ!', false);
        toast('Registration successful ✓');
      } else {
        regStatus((r && r.error) || 'Registration failed. Try again.', true);
      }
    }).catch(function () { setRegBusy(false); regStatus('Network error. Try again.', true); });
  });
}

/* ---------- init ---------- */

function applyLang() {
  document.body.setAttribute('data-lang', state.lang);
  document.querySelectorAll('.seg-btn').forEach(function (btn) {
    btn.classList.toggle('is-active', btn.getAttribute('data-lang') === state.lang);
  });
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
    if (['both', 'en', 'kn'].indexOf(prefs.lang) !== -1) state.lang = prefs.lang;
    state.fontStep = Math.max(-2, Math.min(4, prefs.fontStep || 0));
  }
  applyLang();
  applyFont();

  $('bookBtn').addEventListener('click', function () { openPicker('book'); });
  $('chapterBtn').addEventListener('click', function () { openPicker('chapter'); });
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

  document.querySelectorAll('.seg-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      state.lang = btn.getAttribute('data-lang');
      applyLang(); savePrefs();
    });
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

  setupVoice();
  setupRegister();
  setupReadAloud();
  setupInstall();
  openChapter(state.bookId, state.chapter, state.verse);

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () { /* offline support optional */ });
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
  module.exports = { BOOKS: BOOKS, parseReference: parseReference, parseNumberTokens: parseNumberTokens, validEmail: validEmail, validMobile: validMobile, normMobile: normMobile };
}
