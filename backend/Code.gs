/**
 * Calvary Bible — Believer Registration backend
 * Calvary AG Church, Hoskote
 *
 * Google Apps Script Web App + Google Sheet (bound script).
 * Actions (POST JSON, sent as text/plain to avoid CORS preflight):
 *   sendOtp    {email}
 *   verifyOtp  {email, otp}                 -> {verificationToken}
 *   register   {name,mobile,email,address,age,dob,baptism,baptismDate,
 *               familyCount,familyNames,prayer,verificationToken}
 *   prayerRequest {name,mobile,email,request,share,attachments?}
 *              attachments: [{kind:'voice'|'letter',name,mime,base64}]
 *              saved to Drive folder 'Calvary Bible Prayer Requests';
 *              links stored in PrayerRequests Voice/Letter Link columns.
 *   adminList  {password}                   -> {believers:[...], prayerRequests:[...]}
 *   tts        {text,lang,gender}           -> {audioBase64,mime}
 *              AI natural voice proxy (Google Cloud Text-to-Speech).
 *              Requires Script Property GOOGLE_TTS_API_KEY (set in
 *              Project Settings > Script Properties; never in code).
 *              Without it, returns code TTS_NOT_CONFIGURED and the app
 *              falls back to the phone voice automatically.
 *
 * UPDATE NOTE: after pasting a new version of this file, redeploy:
 * Deploy > Manage deployments > edit (pencil) > Version: New version >
 * Deploy. The /exec URL stays the same. New Sheet tabs/columns
 * (PrayerRequests tab, Date of Birth column) are created automatically
 * on the next request; existing rows are not changed.
 *
 * SETUP (once, in Apps Script editor):
 *   1. Change the placeholder inside setAdminPassword() below to a strong
 *      password, run setAdminPassword() once, then remove the password text
 *      from the code again. Only its salted hash is stored.
 *   2. Deploy > New deployment > Web app > Execute as: Me,
 *      Who has access: Anyone. Copy the /exec URL into app.js + admin.js
 *      REGISTER_API_URL.
 * Secrets (OTP salt, token secret, admin hash, GOOGLE_TTS_API_KEY)
 * live only in Script
 * Properties — never in this file or the frontend.
 */

var CHURCH_NAME = 'Calvary AG Church, Hoskote';
var OTP_EXPIRY_MS = 10 * 60 * 1000;      // 10 minutes
var OTP_RESEND_MS = 60 * 1000;           // 60 seconds
var OTP_MAX_ATTEMPTS = 5;
var TOKEN_EXPIRY_MS = 30 * 60 * 1000;    // 30 minutes

var BELIEVER_HEADERS = ['Date', 'Name', 'Mobile', 'Email', 'Address', 'Age',
  'Baptism', 'Baptism Date', 'Family Members', 'Family Names', 'Prayer Request',
  'Date of Birth']; // Date of Birth appended at end: existing rows stay valid
var PRAYER_HEADERS = ['Date', 'Name', 'Mobile', 'Email', 'Request', 'Share with Church',
  'Voice Link', 'Letter Link']; // Voice/Letter appended: existing rows stay valid
var PRAYER_DRIVE_FOLDER = 'Calvary Bible Prayer Requests';
var OTP_HEADERS = ['Email', 'OTP Hash', 'Created At', 'Expires At', 'Attempts', 'Last Sent At'];

/* Run ONCE in the editor after replacing the placeholder, then delete the
   password from here. Do not deploy with a real password in this function. */
function setAdminPassword() {
  var password = 'CHANGE_ME_STRONG_PASSWORD';
  if (password === 'CHANGE_ME_STRONG_PASSWORD' || password.length < 8) {
    throw new Error('Edit setAdminPassword(): put a strong password (8+ chars), run once, then remove it.');
  }
  var props = PropertiesService.getScriptProperties();
  var salt = Utilities.getUuid();
  props.setProperty('ADMIN_SALT', salt);
  props.setProperty('ADMIN_HASH', sha256Hex(salt + '|' + password));
  ensureSheets_();
  Logger.log('Admin password saved (hash only). Now remove the password text from setAdminPassword().');
}

function doGet() {
  return json_({ ok: true, service: 'Calvary Bible registration' });
}

function doPost(e) {
  try {
    var body = {};
    if (e && e.postData && e.postData.contents) body = JSON.parse(e.postData.contents);
    var action = String(body.action || '');
    if (action === 'sendOtp') return json_(sendOtp_(body));
    if (action === 'verifyOtp') return json_(verifyOtp_(body));
    if (action === 'register') return json_(register_(body));
    if (action === 'prayerRequest') return json_(prayerRequest_(body));
    if (action === 'adminList') return json_(adminList_(body));
    if (action === 'tts') return json_(tts_(body));
    return json_({ ok: false, error: 'Unknown action.' });
  } catch (err) {
    var debug = sanitizeDebug_(err);
    Logger.log('doPost error: ' + debug);
    return json_({ ok: false, error: 'Server error. Please try again.', debug: debug });
  }
}

/* Strip anything that could leak a secret from an error message before
   logging it or returning it as debug: key=... query values and Google
   API key tokens (AIza...). */
function sanitizeDebug_(err) {
  var msg = String((err && err.message) || err || '');
  msg = msg.replace(/key=[^&\s"'<>]+/gi, 'key=[redacted]');
  msg = msg.replace(/AIza[A-Za-z0-9_\-]+/g, '[redacted]');
  return msg.slice(0, 500);
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

/* ---------------- sheets ---------------- */

function ensureHeaders_(sheet, headers) {
  if (sheet.getLastRow() === 0) { sheet.appendRow(headers); return; }
  /* Add any missing header cells (e.g. new Date of Birth column) without
     touching existing data rows. */
  var current = sheet.getRange(1, 1, 1, headers.length).getValues()[0];
  headers.forEach(function (h, i) {
    if (!String(current[i] || '').trim()) sheet.getRange(1, i + 1).setValue(h);
  });
}
function ensureSheets_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var believers = ss.getSheetByName('Believers') || ss.insertSheet('Believers');
  ensureHeaders_(believers, BELIEVER_HEADERS);
  var otps = ss.getSheetByName('OTPs') || ss.insertSheet('OTPs');
  ensureHeaders_(otps, OTP_HEADERS);
  var prayers = ss.getSheetByName('PrayerRequests') || ss.insertSheet('PrayerRequests');
  ensureHeaders_(prayers, PRAYER_HEADERS);
  return { believers: believers, otps: otps, prayers: prayers };
}

function secret_(key) {
  var props = PropertiesService.getScriptProperties();
  var v = props.getProperty(key);
  if (!v) { v = Utilities.getUuid() + Utilities.getUuid(); props.setProperty(key, v); }
  return v;
}
function sha256Hex(text) {
  var bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, text, Utilities.Charset.UTF_8);
  return bytes.map(function (b) { return ('0' + (b & 0xff).toString(16)).slice(-2); }).join('');
}
function hmacHex(text, key) {
  var bytes = Utilities.computeHmacSha256Signature(text, key);
  return bytes.map(function (b) { return ('0' + (b & 0xff).toString(16)).slice(-2); }).join('');
}
function cleanEmail(v) { return String(v || '').trim().toLowerCase(); }
function validEmail(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v); }
function normMobile(v) {
  var d = String(v || '').replace(/\D/g, '');
  if (d.length === 12 && d.indexOf('91') === 0) d = d.slice(2);
  if (d.length === 11 && d.charAt(0) === '0') d = d.slice(1);
  return d;
}
function clip(v, max) { return String(v == null ? '' : v).trim().slice(0, max); }

/* ---------------- OTP ---------------- */

function sendOtp_(body) {
  var email = cleanEmail(body.email);
  if (!validEmail(email)) return { ok: false, error: 'Enter a correct email ID.' };

  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var sheets = ensureSheets_();
    var now = Date.now();
    var row = findOtpRow_(sheets.otps, email);
    if (row > 0) {
      var lastSent = Number(sheets.otps.getRange(row, 6).getValue() || 0);
      var wait = Math.ceil((lastSent + OTP_RESEND_MS - now) / 1000);
      if (wait > 0) {
        return { ok: false, error: 'Please wait ' + wait + ' seconds before resending OTP.',
                 retryAfterSeconds: wait };
      }
    }
    var otp = String(Math.floor(100000 + Math.random() * 900000));
    var hash = sha256Hex(secret_('OTP_SALT') + '|' + email + '|' + otp);
    var values = [email, hash, now, now + OTP_EXPIRY_MS, 0, now];
    if (row > 0) sheets.otps.getRange(row, 1, 1, 6).setValues([values]);
    else sheets.otps.appendRow(values);

    MailApp.sendEmail({
      to: email,
      name: CHURCH_NAME,
      subject: 'Your Calvary Bible registration OTP: ' + otp,
      body: 'Praise the Lord!\n\nYour OTP for Calvary Bible believer registration is: ' + otp +
            '\nIt is valid for 10 minutes. Do not share it with anyone.\n\n' +
            'ದೇವರಿಗೆ ಸ್ತೋತ್ರ! ನಿಮ್ಮ OTP: ' + otp + ' (10 ನಿಮಿಷ ಮಾತ್ರ)\n\n— ' + CHURCH_NAME
    });
    return { ok: true };
  } finally {
    lock.releaseLock();
  }
}

function findOtpRow_(sheet, email) {
  var last = sheet.getLastRow();
  if (last < 2) return -1;
  var emails = sheet.getRange(2, 1, last - 1, 1).getValues();
  for (var i = 0; i < emails.length; i++) {
    if (cleanEmail(emails[i][0]) === email) return i + 2;
  }
  return -1;
}

function verifyOtp_(body) {
  var email = cleanEmail(body.email);
  var otp = String(body.otp || '').replace(/\D/g, '');
  if (!validEmail(email) || otp.length !== 6) {
    return { ok: false, error: 'Enter the 6-digit OTP sent to your email.' };
  }
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var sheets = ensureSheets_();
    var row = findOtpRow_(sheets.otps, email);
    if (row < 0) return { ok: false, error: 'OTP not found. Tap Send OTP again.' };
    var vals = sheets.otps.getRange(row, 1, 1, 6).getValues()[0];
    var attempts = Number(vals[4] || 0);
    if (Date.now() > Number(vals[3] || 0)) {
      return { ok: false, error: 'OTP expired. Tap Send OTP again.' };
    }
    if (attempts >= OTP_MAX_ATTEMPTS) {
      return { ok: false, error: 'Too many wrong attempts. Tap Send OTP again after 1 minute.' };
    }
    var expected = sha256Hex(secret_('OTP_SALT') + '|' + email + '|' + otp);
    if (expected !== String(vals[1])) {
      sheets.otps.getRange(row, 5).setValue(attempts + 1);
      return { ok: false, error: 'Wrong OTP. Check and try again.' };
    }
    // One-time use: clear the OTP.
    sheets.otps.getRange(row, 2).setValue('');
    sheets.otps.getRange(row, 4).setValue(0);
    return { ok: true, verificationToken: makeToken_(email) };
  } finally {
    lock.releaseLock();
  }
}

function makeToken_(email) {
  var payload = email + '|' + (Date.now() + TOKEN_EXPIRY_MS);
  var sig = hmacHex(payload, secret_('TOKEN_SECRET'));
  return Utilities.base64EncodeWebSafe(payload) + '.' + sig;
}
function checkToken_(token, email) {
  try {
    var parts = String(token || '').split('.');
    if (parts.length !== 2) return false;
    var payload = Utilities.newBlob(Utilities.base64DecodeWebSafe(parts[0])).getDataAsString();
    if (hmacHex(payload, secret_('TOKEN_SECRET')) !== parts[1]) return false;
    var bits = payload.split('|');
    return bits[0] === email && Date.now() < Number(bits[1] || 0);
  } catch (e) { return false; }
}

/* ---------------- registration ---------------- */

function register_(body) {
  var name = clip(body.name, 100);
  var mobile = normMobile(body.mobile);
  var email = cleanEmail(body.email);
  if (name.length < 2) return { ok: false, error: 'Enter your full name.' };
  if (!/^[6-9]\d{9}$/.test(mobile)) return { ok: false, error: 'Enter correct 10-digit mobile number.' };
  if (!validEmail(email)) return { ok: false, error: 'Enter a correct email ID.' };
  if (!checkToken_(body.verificationToken, email)) {
    return { ok: false, error: 'Email verification expired. Please verify OTP again.' };
  }
  var age = body.age === '' || body.age == null ? '' : Number(body.age);
  if (age !== '' && (isNaN(age) || age < 1 || age > 120)) return { ok: false, error: 'Enter correct age.' };
  var fam = body.familyCount === '' || body.familyCount == null ? '' : Number(body.familyCount);
  if (fam !== '' && (isNaN(fam) || fam < 1 || fam > 30)) {
    return { ok: false, error: 'Enter correct family members number.' };
  }
  var dob = clip(body.dob, 10);
  if (dob && !/^\d{4}-\d{2}-\d{2}$/.test(dob)) {
    return { ok: false, error: 'Enter correct date of birth.' };
  }
  if (dob && new Date(dob + 'T00:00:00') > new Date()) {
    return { ok: false, error: 'Date of birth cannot be in the future.' };
  }
  var baptism = clip(body.baptism, 10);
  if (baptism && baptism !== 'Yes' && baptism !== 'No') baptism = '';

  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var sheets = ensureSheets_();
    var last = sheets.believers.getLastRow();
    if (last >= 2) {
      var existing = sheets.believers.getRange(2, 3, last - 1, 2).getValues(); // Mobile, Email
      for (var i = 0; i < existing.length; i++) {
        if (cleanEmail(existing[i][1]) === email) {
          return { ok: false, error: 'This email is already registered. God bless you!' };
        }
        if (normMobile(existing[i][0]) === mobile) {
          return { ok: false, error: 'This mobile number is already registered. God bless you!' };
        }
      }
    }
    sheets.believers.appendRow([
      new Date(), name, mobile, email,
      clip(body.address, 300), age, baptism,
      baptism === 'Yes' ? clip(body.baptismDate, 30) : '',
      fam, clip(body.familyNames, 500), clip(body.prayer, 1000), dob
    ]);
    return { ok: true };
  } finally {
    lock.releaseLock();
  }
}

/* ---------------- prayer requests ---------------- */

/* Run ONCE in the Apps Script editor (select authorizePrayerUploads,
   click Run) to grant Drive permission for saving prayer voice/letter
   files. Approve the authorization prompt. Do NOT run setAdminPassword. */
function authorizePrayerUploads() {
  var folder = prayerDriveFolder_();
  Logger.log('Prayer uploads Drive authorization OK: ' + folder.getName());
}
function prayerDriveFolder_() {
  var folders = DriveApp.getFoldersByName(PRAYER_DRIVE_FOLDER);
  return folders.hasNext() ? folders.next() : DriveApp.createFolder(PRAYER_DRIVE_FOLDER);
}
function savePrayerAttachment_(att, personName) {
  if (!att || !att.base64) return '';
  var kind = String(att.kind || '');
  var mime = String(att.mime || 'application/octet-stream').toLowerCase();
  var maxBytes = kind === 'voice' ? 4 * 1024 * 1024 : 5 * 1024 * 1024;
  if (kind === 'voice' && mime.indexOf('audio/') !== 0) {
    throw new Error('Voice file must be audio.');
  }
  if (kind === 'letter' && mime.indexOf('image/') !== 0 && mime !== 'application/pdf') {
    throw new Error('Letter must be an image or PDF.');
  }
  if (kind !== 'voice' && kind !== 'letter') return '';
  /* base64 length check before decoding (approx decoded size). */
  if (String(att.base64).length > Math.ceil(maxBytes * 4 / 3) + 1024) {
    throw new Error(kind === 'voice' ? 'Voice recording too large.'
                                      : 'Letter too large (max 5 MB).');
  }
  var bytes = Utilities.base64Decode(String(att.base64));
  if (bytes.length > maxBytes) {
    throw new Error(kind === 'voice' ? 'Voice recording too large.'
                                      : 'Letter too large (max 5 MB).');
  }
  var safeName = String(att.name || (kind + '.bin')).replace(/[^\w.\- ]+/g, '_').slice(0, 80);
  var stamp = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyyMMdd-HHmmss');
  var fileName = stamp + ' - ' + String(personName || 'Prayer').replace(/[^\w\- ]+/g, '_').slice(0, 40) +
    ' - ' + kind + ' - ' + safeName;
  var blob = Utilities.newBlob(bytes, mime, fileName);
  var file = prayerDriveFolder_().createFile(blob);
  /* Not shared publicly: link opens for the church account/admin signed
     in with the Drive owner account. */
  return file.getUrl();
}
function prayerRequest_(body) {
  var name = clip(body.name, 100);
  var mobile = normMobile(body.mobile);
  var email = cleanEmail(body.email);
  var request = clip(body.request, 1000);
  var attachments = Array.isArray(body.attachments) ? body.attachments.slice(0, 2) : [];
  if (name.length < 2) return { ok: false, error: 'Enter your name.' };
  if (!/^[6-9]\d{9}$/.test(mobile)) return { ok: false, error: 'Enter correct 10-digit mobile number.' };
  if (email && !validEmail(email)) return { ok: false, error: 'Enter a correct email ID, or leave it empty.' };
  if (request.length < 3 && !attachments.length) {
    return { ok: false, error: 'Please write, record voice, or upload a letter.' };
  }
  var share = clip(body.share, 5) === 'No' ? 'No' : 'Yes';
  var voiceLink = '', letterLink = '';
  try {
    attachments.forEach(function (att) {
      var url = savePrayerAttachment_(att, name);
      if (att.kind === 'voice') voiceLink = url;
      if (att.kind === 'letter') letterLink = url;
    });
  } catch (err) {
    Logger.log('prayer attachment error: ' + sanitizeDebug_(err));
    return { ok: false, error: sanitizeDebug_(err) ||
      'Could not save voice/letter. Please try again.' };
  }
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var sheets = ensureSheets_();
    sheets.prayers.appendRow([new Date(), name, mobile, email, request, share,
                              voiceLink, letterLink]);
    return { ok: true, voiceLink: voiceLink, letterLink: letterLink };
  } finally {
    lock.releaseLock();
  }
}

/* ---------------- AI natural voice (Google Cloud TTS proxy) ----------------
   The API key lives ONLY in Script Properties (GOOGLE_TTS_API_KEY),
   set by the church admin in Project Settings > Script Properties.
   It is never in this file, the frontend, or GitHub. If the property
   is missing, tts returns TTS_NOT_CONFIGURED and the app uses the
   phone voice instead. */
var TTS_LANGS = { 'en-in': 'en-IN', 'kn-in': 'kn-IN', 'te-in': 'te-IN', 'ta-in': 'ta-IN',
                  en: 'en-IN', kn: 'kn-IN', te: 'te-IN', ta: 'ta-IN' };
/* Preferred natural voices; if Google rejects a name (not available in
   that project/region), tts_ retries once with languageCode+ssmlGender
   only and Google picks the voice. */
var TTS_PREFERRED_VOICES = {
  'en-IN': { MALE: 'en-IN-Neural2-B', FEMALE: 'en-IN-Neural2-A' },
  'kn-IN': { MALE: 'kn-IN-Wavenet-B', FEMALE: 'kn-IN-Wavenet-A' },
  'te-IN': { MALE: 'te-IN-Wavenet-B', FEMALE: 'te-IN-Wavenet-A' },
  'ta-IN': { MALE: 'ta-IN-Wavenet-B', FEMALE: 'ta-IN-Wavenet-A' }
};
/* Run ONCE in the Apps Script editor (select authorizeAiVoice, click Run)
   to grant the external_request permission UrlFetchApp needs for the AI
   voice (Google Cloud TTS) calls. Approve the authorization prompt. */
function authorizeAiVoice() {
  var r = UrlFetchApp.fetch('https://www.google.com', { muteHttpExceptions: true });
  Logger.log('AI voice authorization OK: ' + r.getResponseCode());
}
function ttsVoice_(lang, gender, usePreferred) {
  var voice = { languageCode: lang };
  var ssmlGender = gender === 'male' ? 'MALE' : gender === 'female' ? 'FEMALE' : null;
  if (ssmlGender) {
    voice.ssmlGender = ssmlGender;
    if (usePreferred && TTS_PREFERRED_VOICES[lang] && TTS_PREFERRED_VOICES[lang][ssmlGender]) {
      voice.name = TTS_PREFERRED_VOICES[lang][ssmlGender];
    }
  }
  return voice;
}
function ttsSynthesize_(apiKey, text, lang, gender, usePreferred) {
  var payload = {
    input: { text: text },
    voice: ttsVoice_(lang, gender, usePreferred),
    audioConfig: { audioEncoding: 'MP3', speakingRate: 1 }
  };
  var res;
  try {
    res = UrlFetchApp.fetch(
      'https://texttospeech.googleapis.com/v1/text:synthesize?key=' +
        encodeURIComponent(apiKey),
      {
        method: 'post',
        contentType: 'application/json',
        payload: JSON.stringify(payload),
        muteHttpExceptions: true
      });
  } catch (err) {
    /* Fetch exceptions can embed the full URL (with key=...) — sanitize. */
    return { status: 0, audioContent: null, error: sanitizeDebug_(err) };
  }
  var code = res.getResponseCode();
  var data = null;
  try { data = JSON.parse(res.getContentText() || '{}'); } catch (e) { data = null; }
  var apiError = data && data.error && data.error.message
    ? sanitizeDebug_(data.error.message) : null;
  return { status: code,
           audioContent: data && data.audioContent ? data.audioContent : null,
           error: apiError };
}
function tts_(body) {
  var text = clip(body.text, 4500);
  if (!text) return { ok: false, error: 'No text to read.', code: 'TTS_NO_TEXT' };
  if (String(body.text || '').length > 4500) {
    return { ok: false, error: 'Text too long for AI voice.', code: 'TTS_TOO_LONG' };
  }
  var lang = TTS_LANGS[String(body.lang || '').toLowerCase().replace(/_/g, '-')] || null;
  if (!lang) return { ok: false, error: 'Language not supported for AI voice.', code: 'TTS_BAD_LANG' };
  var gender = String(body.gender || 'auto').toLowerCase();
  if (gender !== 'male' && gender !== 'female') gender = 'auto';
  var apiKey = PropertiesService.getScriptProperties().getProperty('GOOGLE_TTS_API_KEY');
  if (!apiKey) {
    return { ok: false, error: 'AI voice not configured', code: 'TTS_NOT_CONFIGURED' };
  }
  var result = ttsSynthesize_(apiKey, text, lang, gender, true);
  if (!(result.status === 200 && result.audioContent) && gender !== 'auto') {
    /* Preferred Neural2/Wavenet name may be unavailable: retry letting
       Google choose by languageCode + ssmlGender. */
    result = ttsSynthesize_(apiKey, text, lang, gender, false);
  }
  if (result.status === 200 && result.audioContent) {
    return { ok: true, audioBase64: result.audioContent, mime: 'audio/mpeg' };
  }
  var debug = 'status=' + result.status +
    (result.error ? ' ' + sanitizeDebug_(result.error) : '');
  Logger.log('tts error: ' + debug);
  return { ok: false, error: 'AI voice unavailable', code: 'TTS_ERROR', debug: debug };
}

/* ---------------- admin ---------------- */

function adminList_(body) {
  var props = PropertiesService.getScriptProperties();
  var salt = props.getProperty('ADMIN_SALT');
  var hash = props.getProperty('ADMIN_HASH');
  if (!salt || !hash) return { ok: false, error: 'Admin password not set up yet.' };
  if (sha256Hex(salt + '|' + String(body.password || '')) !== hash) {
    Utilities.sleep(800); // slow down guessing
    return { ok: false, error: 'Wrong admin password.' };
  }
  var sheets = ensureSheets_();
  var last = sheets.believers.getLastRow();
  var believers = [];
  if (last >= 2) {
    var rows = sheets.believers.getRange(2, 1, last - 1, BELIEVER_HEADERS.length).getValues();
    believers = rows.map(function (r) {
      return {
        date: r[0] instanceof Date
          ? Utilities.formatDate(r[0], Session.getScriptTimeZone(), 'dd-MM-yyyy hh:mm a')
          : String(r[0] || ''),
        name: String(r[1] || ''), mobile: String(r[2] || ''), email: String(r[3] || ''),
        address: String(r[4] || ''), age: r[5] === '' ? '' : String(r[5]),
        baptism: String(r[6] || ''), baptismDate: String(r[7] || ''),
        familyCount: r[8] === '' ? '' : String(r[8]),
        familyNames: String(r[9] || ''), prayer: String(r[10] || ''),
        dob: r[11] instanceof Date
          ? Utilities.formatDate(r[11], Session.getScriptTimeZone(), 'yyyy-MM-dd')
          : String(r[11] || '')
      };
    }).reverse(); // newest first
  }
  var prayerRequests = [];
  var pLast = sheets.prayers.getLastRow();
  if (pLast >= 2) {
    var pRows = sheets.prayers.getRange(2, 1, pLast - 1, PRAYER_HEADERS.length).getValues();
    prayerRequests = pRows.map(function (r) {
      return {
        date: r[0] instanceof Date
          ? Utilities.formatDate(r[0], Session.getScriptTimeZone(), 'dd-MM-yyyy hh:mm a')
          : String(r[0] || ''),
        name: String(r[1] || ''), mobile: String(r[2] || ''), email: String(r[3] || ''),
        request: String(r[4] || ''), share: String(r[5] || ''),
        voiceLink: String(r[6] || ''), letterLink: String(r[7] || '')
      };
    }).reverse(); // newest first
  }
  return { ok: true, believers: believers, prayerRequests: prayerRequests };
}
