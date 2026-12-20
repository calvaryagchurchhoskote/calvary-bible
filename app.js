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
    if (marks.note) {
      var noteEl = document.createElement('p');
      noteEl.className = 'verse-note'; noteEl.textContent = '📝 ' + marks.note;
      el.appendChild(noteEl);
    }
    el.appendChild(verseActions(v, marks));
    el.addEventListener('click', function () { selectVerse(v.n, false); });
    el.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); selectVerse(v.n, false); }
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
    renderVerses(); markChapterRead(bookId, chapter);
    if (state.verse) scrollToVerse(state.verse);
  } else {
    $('verses').innerHTML = '<p class="loading">Loading… · ಲೋಡ್ ಆಗುತ್ತಿದೆ…</p>';
  }

  loadChapter(bookId, chapter).then(function (data) {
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
    b.en + ' · ' + b.kn + (tab === 'verses' ? ' ' + indexState.chapter : '');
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
    body.innerHTML = '<p class="no-results">No book found. Try “John” or “ಯೋಹಾನ”.</p>';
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
    kn.className = 'book-kn'; kn.lang = 'kn'; kn.textContent = b.kn;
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
  status.textContent = 'Opening ' + b.en + ' ' + ref.chapter +
    (ref.verse ? ':' + ref.verse : '') + ' · ' + b.kn + ' ' + ref.chapter +
    (ref.verse ? ':' + ref.verse : '');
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


/* ---------- splash, views, home, plans, more, saved verses ---------- */

/* Built-in splash verses (WEB English + Kannada IRV) so the opening
   page shows a verse instantly/offline, with no network wait. */
var SPLASH_VERSES = [
  { bookId: 'PSA', chapter: 118, verse: 24,
    en: 'This is the day that the LORD has made. We will rejoice and be glad in it!',
    kn: 'ಈ ದಿನವು ಯೆಹೋವನಿಂದಲೇ ನೇಮಕವಾದದ್ದು; ಇದರಲ್ಲಿ ನಾವು ಉಲ್ಲಾಸದಿಂದ ಆನಂದಿಸೋಣ.' },
  { bookId: 'PHP', chapter: 4, verse: 13,
    en: 'I can do all things through Christ who strengthens me.',
    kn: 'ನನ್ನನ್ನು ಬಲಪಡಿಸುವವನ ಮುಖಾಂತರ ನಾನು ಎಲ್ಲವನ್ನೂ ಮಾಡಲು ಶಕ್ತನಾಗಿದ್ದೇನೆ.' },
  { bookId: 'PSA', chapter: 23, verse: 1,
    en: 'The LORD is my shepherd; I shall lack nothing.',
    kn: 'ಯೆಹೋವನು ನನಗೆ ಕುರುಬನು; ಕೊರತೆಪಡೆನು.' },
  { bookId: 'PRO', chapter: 3, verse: 5,
    en: 'Trust in the LORD with all your heart, and don’t lean on your own understanding.',
    kn: 'ಸ್ವಬುದ್ಧಿಯನ್ನೇ ಆಧಾರಮಾಡಿಕೊಳ್ಳದೆ ಪೂರ್ಣಮನಸ್ಸಿನಿಂದ ಯೆಹೋವನಲ್ಲಿ ಭರವಸವಿಡು.' },
  { bookId: 'PSA', chapter: 46, verse: 1,
    en: 'God is our refuge and strength, a very present help in trouble.',
    kn: 'ದೇವರು ನಮಗೆ ಆಶ್ರಯದುರ್ಗವಾಗಿದ್ದಾನೆ; ಆತನು ಇಕ್ಕಟ್ಟಿನಲ್ಲಿ ನಮಗೆ ವಿಶೇಷ ಸಹಾಯಕನು.' },
  { bookId: 'MAT', chapter: 11, verse: 28,
    en: '“Come to me, all you who labor and are heavily burdened, and I will give you rest.',
    kn: '“ಎಲೈ ಕಷ್ಟಪಡುವವರೇ, ಹೊರೆಹೊತ್ತವರೇ, ನೀವೆಲ್ಲರೂ ನನ್ನ ಬಳಿಗೆ ಬನ್ನಿರಿ ನಾನು ನಿಮಗೆ ವಿಶ್ರಾಂತಿ ಕೊಡುವೆನು.' },
  { bookId: 'PSA', chapter: 121, verse: 2,
    en: 'My help comes from the LORD, who made heaven and earth.',
    kn: 'ಭೂಮಿ, ಆಕಾಶಗಳನ್ನು ನಿರ್ಮಿಸಿದ ಯೆಹೋವನಿಂದಲೇ, ನನ್ನ ಸಹಾಯವು ಬರುತ್ತದೆ.' },
  { bookId: 'HEB', chapter: 11, verse: 1,
    en: 'Now faith is assurance of things hoped for, proof of things not seen.',
    kn: 'ನಂಬಿಕೆಯೋ ನಾವು ನಿರೀಕ್ಷಿಸುವಂಥವುಗಳ ಭರವಸೆಯೂ, ಇನ್ನೂ ಕಣ್ಣಿಗೆ ಕಾಣದವುಗಳ ಮೇಲಿನ ನಿಶ್ಚಯವೂ ಆಗಿದೆ.' },
  { bookId: 'PSA', chapter: 19, verse: 14,
    en: 'Let the words of my mouth and the meditation of my heart be acceptable in your sight, LORD, my rock, and my redeemer.',
    kn: 'ಯೆಹೋವನೇ ನನ್ನ ಶರಣನೇ, ನನ್ನ ವಿಮೋಚಕನೇ, ನನ್ನ ಮಾತುಗಳೂ ಮತ್ತು ನನ್ನ ಹೃದಯದ ಧ್ಯಾನವೂ ನಿನಗೆ ಸಮರ್ಪಕವಾಗಿರಲಿ.' },
  { bookId: 'ISA', chapter: 40, verse: 31,
    en: 'But those who wait for the LORD will renew their strength. They will mount up with wings like eagles. They will run, and not be weary. They will walk, and not faint.',
    kn: 'ಯೆಹೋವನನ್ನು ನಿರೀಕ್ಷಿಸುವವರೋ ಹೊಸ ಬಲವನ್ನು ಹೊಂದುವರು; ಅವರು ಹದ್ದುಗಳಂತೆ ರೆಕ್ಕೆಗಳನ್ನು ಚಾಚಿಕೊಂಡು ಏರುವರು; ಅವರು ಓಡಿ ದಣಿಯರು, ನಡೆದು ಬಳಲರು.' },
  { bookId: 'PSA', chapter: 27, verse: 1,
    en: 'The LORD is my light and my salvation. Whom shall I fear? The LORD is the strength of my life. Of whom shall I be afraid?',
    kn: 'ಯೆಹೋವನು ನನಗೆ ಬೆಳಕೂ, ರಕ್ಷಕನೂ ಆಗಿದ್ದಾನೆ; ನಾನು ಯಾರಿಗೆ ಭಯಪಟ್ಟೆನು? ಯೆಹೋವನು ನನ್ನ ಪ್ರಾಣದ ಆಧಾರವು; ನಾನು ಯಾರಿಗೆ ಹೆದರೇನು?' },
  { bookId: 'LAM', chapter: 3, verse: 22,
    en: 'It is because of the LORD’s loving kindnesses that we are not consumed, because his mercies don’t fail.',
    kn: 'ನಾನು ಉಳಿದಿರುವುದು ಒಡಂಬಡಿಕೆಗೆ ಬದ್ಧವಾಗಿರುವ ಆತನ ನಂಬಿಗಸ್ತಿಕೆಯಿಂದಲೇ; ಯೆಹೋವನ ಕೃಪಾವರಗಳ ಕಾರ್ಯಗಳು ನಿಂತುಹೋಗವು.' }
];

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
  if ($('splashVerseEn')) $('splashVerseEn').textContent = sv.en;
  if ($('splashVerseKn')) $('splashVerseKn').textContent = sv.kn;
  if ($('splashVerseRef')) $('splashVerseRef').textContent = refLabel(sv.bookId, sv.chapter, sv.verse);
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hidden = false;
  function hide() {
    if (hidden) return;
    hidden = true;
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
function showView(name) {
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
  if (name === 'more') { renderProgress(); renderSaved(); }
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
function setupViews() {
  document.querySelectorAll('#bottomNav button').forEach(function (btn) {
    btn.addEventListener('click', function () { showView(btn.getAttribute('data-view')); });
  });
  document.querySelectorAll('[data-goto]').forEach(function (btn) {
    btn.addEventListener('click', function () { showView(btn.getAttribute('data-goto')); });
  });
  var reg = $('homeRegister');
  if (reg) reg.addEventListener('click', function () {
    showView('bible');
    var form = $('registerForm');
    if (form && form.hidden) $('registerToggle').click();
    else if (form) form.scrollIntoView({ behavior: 'smooth' });
  });
  showView('home');
}
function openRef(bookId, chapter, verse) {
  showView('bible');
  openChapter(bookId, chapter, verse || null);
}
function refLabel(bookId, chapter, verse) {
  var b = BOOK_BY_ID[bookId];
  return b.en + ' ' + chapter + (verse ? ':' + verse : '') + ' · ' + b.kn + ' ' + chapter + (verse ? ':' + verse : '');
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
  var cur = all[key] || { bookId: bookId, chapter: chapter, verse: verse, en: '', kn: '' };
  if (verseObj) { cur.en = verseObj.en || cur.en; cur.kn = verseObj.kn || cur.kn; }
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
function dayOfYear() {
  var now = new Date();
  var start = new Date(now.getFullYear(), 0, 0);
  return Math.floor((now - start) / 86400000);
}
function setupHome() {
  var ref = DAILY_VERSES[dayOfYear() % DAILY_VERSES.length];
  $('dailyRef').textContent = refLabel(ref[0], ref[1], ref[2]);
  var cached = readChapterCache(ref[0], ref[1]);
  var show = function (verses) {
    var v = verses.filter(function (x) { return x.n === ref[2]; })[0];
    if (!v) return;
    dailyVerse = { bookId: ref[0], chapter: ref[1], verse: ref[2], en: v.en, kn: v.kn };
    $('dailyEn').textContent = v.en || '';
    $('dailyKn').textContent = v.kn || '';
  };
  if (cached) show(cached.verses);
  loadChapter(ref[0], ref[1]).then(function (data) {
    writeChapterCache(ref[0], ref[1], { verses: data.verses, headings: data.headings });
    show(data.verses);
  }).catch(function () {
    if (!dailyVerse) $('dailyEn').textContent = 'Tap Open in Bible to read today’s verse.';
  });
  $('dailyOpen').addEventListener('click', function () { openRef(ref[0], ref[1], ref[2]); });
  $('dailyRead').addEventListener('click', function () {
    if (!dailyVerse) { openRef(ref[0], ref[1], ref[2]); return; }
    speakItems(verseSpeechItems(dailyVerse));
  });
  function dailyText() {
    if (!dailyVerse) return refLabel(ref[0], ref[1], ref[2]);
    return '📖 ' + refLabel(ref[0], ref[1], ref[2]) + '\n' + dailyVerse.en + '\n' +
      dailyVerse.kn + '\n— Calvary AG Church, Hoskote';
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

  var prayerEn = 'Lord Jesus, thank You for this new day. Guide my steps, fill my heart with Your peace, ' +
    'help me love others, and keep my family safe. In Jesus’ name, Amen.';
  var prayerKn = 'ಕರ್ತನಾದ ಯೇಸುವೇ, ಈ ಹೊಸ ದಿನಕ್ಕಾಗಿ ಧನ್ಯವಾದ. ನನ್ನ ಹೆಜ್ಜೆಗಳನ್ನು ನಡೆಸಿರಿ, ನನ್ನ ಹೃದಯವನ್ನು ನಿಮ್ಮ ಶಾಂತಿಯಿಂದ ತುಂಬಿರಿ, ' +
    'ಇತರರನ್ನು ಪ್ರೀತಿಸಲು ಸಹಾಯ ಮಾಡಿರಿ, ನನ್ನ ಕುಟುಂಬವನ್ನು ಕಾಪಾಡಿರಿ. ಯೇಸುವಿನ ಹೆಸರಿನಲ್ಲಿ, ಆಮೆನ್.';
  $('prayerEn').textContent = prayerEn;
  $('prayerKn').textContent = prayerKn;
  $('prayerStart').addEventListener('click', function () {
    $('prayerBody').hidden = false;
    $('prayerBody').scrollIntoView({ behavior: 'smooth', block: 'center' });
  });
  $('prayerRead').addEventListener('click', function () {
    speakItems([{ text: prayerEn, lang: 'en-IN' }, { text: prayerKn, lang: 'kn-IN' }]);
  });
  $('prayerVerse').addEventListener('click', function () { openRef('PSA', 5, 3); });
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
    card.innerHTML = '<h4></h4><p class="saved-en"></p><p class="saved-kn" lang="kn"></p>' +
      (x.note ? '<p class="verse-note"></p>' : '') +
      '<div class="saved-actions"><button type="button" class="saved-open">Open · ತೆರೆಯಿರಿ</button>' +
      '<button type="button" class="saved-del">Delete · ಅಳಿಸಿ</button></div>';
    card.querySelector('h4').textContent = refLabel(x.bookId, x.chapter, x.verse);
    card.querySelector('.saved-en').textContent = x.en || '';
    card.querySelector('.saved-kn').textContent = x.kn || '';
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
  var controls = document.querySelector('.controls-row');
  var readRow = document.querySelector('.read-row');
  if (controls) $('settingsLang').appendChild(controls);
  if (readRow) $('settingsRead').appendChild(readRow);
  var fontBox = document.querySelector('.text-size');
  if (fontBox) $('settingsFont').appendChild(fontBox);
  $('settingsBtn').addEventListener('click', function () { $('settingsOverlay').hidden = false; });
  $('settingsClose').addEventListener('click', function () { $('settingsOverlay').hidden = true; });
  $('settingsOverlay').addEventListener('click', function (e) {
    if (e.target === $('settingsOverlay')) $('settingsOverlay').hidden = true;
  });
  $('floatPrev').addEventListener('click', function () { stepChapter(-1); });
  $('floatNext').addEventListener('click', function () { stepChapter(1); });
  $('floatListen').addEventListener('click', function () {
    if (speechActive) { stopReading(); return; }
    $('readChapterBtn').click();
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

  setupSplash();
  setupViews();
  setupIndex();
  setupReaderChrome();
  setupHome();
  setupPlans();
  setupMore();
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
  module.exports = { BOOKS: BOOKS, parseReference: parseReference, parseNumberTokens: parseNumberTokens, validEmail: validEmail, validMobile: validMobile, normMobile: normMobile, PLANS: PLANS, DAILY_VERSES: DAILY_VERSES, SPLASH_VERSES: SPLASH_VERSES, QUIZ: QUIZ, FACTS: FACTS };
}
