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
 *   adminList  {password}                   -> {believers, prayerRequests,
 *              stats, notices, adminNotifications, unreadCount}
 *   listNotices {}                          -> {notices:[...]} (believers)
 *   adminSendNotice {password,title,message}-> post notice to all believers
 *   adminMarkNotifsRead {password}          -> mark admin notifications read
 *   loginSendOtp {email}                    -> OTP only if email registered
 *   loginVerify {email,otp,deviceId}        -> {sessionToken, profile}
 *              Session stays logged in on that device for 1 year,
 *              refreshed on use; OTP again only after logout/revoke.
 *   validateSession {sessionToken}          -> {profile} (auto-login)
 *   logoutSession {sessionToken}            -> revoke that device session
 *   appPing {deviceId,installed,platform,browser?,email?,name?,countOpen?}
 *              -> install/usage counting + admin device details list
 *              (counts start when v21 goes live; details admin-only)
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
var NOTICE_HEADERS = ['ID', 'Date', 'Title', 'Message'];
var DEVICE_HEADERS = ['Device ID', 'First Seen', 'Last Seen', 'Installed',
  'Installed At', 'Platform', 'Believer Email', 'Believer Name',
  'Open Count', 'Browser']; // last 3 appended v24: existing rows stay valid
var SESSION_EXPIRY_MS = 365 * 24 * 60 * 60 * 1000; // believer login stays 1 year
var SESSION_HEADERS = ['Token Hash', 'Email', 'Created At', 'Expires At',
  'Last Used At', 'Device ID'];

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
    if (action === 'listNotices') return json_(listNotices_());
    if (action === 'adminSendNotice') return json_(adminSendNotice_(body));
    if (action === 'adminMarkNotifsRead') return json_(adminMarkNotifsRead_(body));
    if (action === 'loginSendOtp') return json_(loginSendOtp_(body));
    if (action === 'loginVerify') return json_(loginVerify_(body));
    if (action === 'appPing') return json_(appPing_(body));
    if (action === 'validateSession') return json_(validateSession_(body));
    if (action === 'logoutSession') return json_(logoutSession_(body));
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
  var notices = ss.getSheetByName('Notices') || ss.insertSheet('Notices');
  ensureHeaders_(notices, NOTICE_HEADERS);
  var devices = ss.getSheetByName('Devices') || ss.insertSheet('Devices');
  ensureHeaders_(devices, DEVICE_HEADERS);
  var sessions = ss.getSheetByName('Sessions') || ss.insertSheet('Sessions');
  ensureHeaders_(sessions, SESSION_HEADERS);
  return { believers: believers, otps: otps, prayers: prayers,
           notices: notices, devices: devices, sessions: sessions };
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

function sendOtp_(body, purpose) {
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
      subject: 'Your Calvary Bible ' + (purpose === 'login' ? 'login' : 'registration') + ' OTP: ' + otp,
      body: 'Praise the Lord!\n\nYour OTP for Calvary Bible believer ' +
            (purpose === 'login' ? 'login' : 'registration') + ' is: ' + otp +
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

function verifyOtpCore_(body) {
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
    return { ok: true, email: email };
  } finally {
    lock.releaseLock();
  }
}

function verifyOtp_(body) {
  var r = verifyOtpCore_(body);
  if (!r.ok) return r;
  return { ok: true, verificationToken: makeToken_(r.email) };
}
function makeToken_(email, expiryMs) {
  var payload = email + '|' + (Date.now() + (expiryMs || TOKEN_EXPIRY_MS));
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


/* ---------------- believer login (email OTP, registered only) ---------------- */

function findBelieverByEmail_(sheet, email) {
  var last = sheet.getLastRow();
  if (last < 2) return null;
  var rows = sheet.getRange(2, 1, last - 1, BELIEVER_HEADERS.length).getValues();
  for (var i = 0; i < rows.length; i++) {
    if (cleanEmail(rows[i][3]) === email) {
      var r = rows[i];
      return { name: String(r[1] || ''), mobile: String(r[2] || ''),
        email: String(r[3] || ''), address: String(r[4] || ''),
        age: r[5] === '' ? '' : String(r[5]), baptism: String(r[6] || ''),
        familyCount: r[8] === '' ? '' : String(r[8]),
        registeredDate: r[0] instanceof Date
          ? Utilities.formatDate(r[0], Session.getScriptTimeZone(), 'dd-MM-yyyy')
          : String(r[0] || '') };
    }
  }
  return null;
}
function loginSendOtp_(body) {
  var email = cleanEmail(body.email);
  if (!validEmail(email)) return { ok: false, error: 'Enter a correct email ID.' };
  var sheets = ensureSheets_();
  if (!findBelieverByEmail_(sheets.believers, email)) {
    return { ok: false, notRegistered: true,
      error: 'This email is not registered yet. Please Register as Believer first, then login.' };
  }
  return sendOtp_(body, 'login');
}
function loginVerify_(body) {
  var email = cleanEmail(body.email);
  var sheets = ensureSheets_();
  var profile = findBelieverByEmail_(sheets.believers, email);
  if (!profile) {
    return { ok: false, notRegistered: true,
      error: 'This email is not registered yet. Please Register as Believer first, then login.' };
  }
  var r = verifyOtpCore_(body);
  if (!r.ok) return r;
  var token = createSession_(sheets, email, clip(body.deviceId, 80));
  return { ok: true, sessionToken: token, profile: profile };
}
/* Long-lived device session: random token kept only on the believer's
   device; backend stores only its SHA-256 hash (Sessions tab), 1-year
   expiry refreshed on use, so login stays across app close/reopen and
   app updates. OTP is asked again only after explicit logout, revoke,
   or 1 year without use. */
function createSession_(sheets, email, deviceId) {
  var token = Utilities.getUuid() + '.' + Utilities.getUuid() + '.' +
    Utilities.getUuid();
  var now = Date.now();
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    sheets.sessions.appendRow([sha256Hex(token), email, now,
      now + SESSION_EXPIRY_MS, now, deviceId || '']);
  } finally { lock.releaseLock(); }
  return token;
}
function findSessionRow_(sheet, token) {
  if (!token || String(token).length < 20) return -1;
  var hash = sha256Hex(String(token));
  var last = sheet.getLastRow();
  if (last < 2) return -1;
  var hashes = sheet.getRange(2, 1, last - 1, 1).getValues();
  for (var i = 0; i < hashes.length; i++) {
    if (String(hashes[i][0]) === hash) return i + 2;
  }
  return -1;
}
function validateSession_(body) {
  var sheets = ensureSheets_();
  var row = findSessionRow_(sheets.sessions, body.sessionToken);
  if (row < 0) return { ok: false, error: 'Session not found. Please login again.' };
  var vals = sheets.sessions.getRange(row, 1, 1, SESSION_HEADERS.length).getValues()[0];
  var now = Date.now();
  if (now > Number(vals[3] || 0)) {
    sheets.sessions.deleteRow(row);
    return { ok: false, expired: true,
      error: 'Login expired after long time. Please login again with OTP.' };
  }
  var email = cleanEmail(vals[1]);
  var profile = findBelieverByEmail_(sheets.believers, email);
  if (!profile) return { ok: false, error: 'Believer not found. Please register.' };
  /* Refresh at most once a day: extend expiry to 1 year from today. */
  if (now - Number(vals[4] || 0) > 24 * 60 * 60 * 1000) {
    sheets.sessions.getRange(row, 4).setValue(now + SESSION_EXPIRY_MS);
    sheets.sessions.getRange(row, 5).setValue(now);
  }
  return { ok: true, profile: profile };
}
function logoutSession_(body) {
  var sheets = ensureSheets_();
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var row = findSessionRow_(sheets.sessions, body.sessionToken);
    if (row > 0) sheets.sessions.deleteRow(row);
    return { ok: true };
  } finally { lock.releaseLock(); }
}

/* ---------------- notices (admin -> believers, in-app) ---------------- */

function readNotices_(sheet) {
  var last = sheet.getLastRow();
  if (last < 2) return [];
  var rows = sheet.getRange(2, 1, last - 1, NOTICE_HEADERS.length).getValues();
  return rows.map(function (r) {
    return { id: String(r[0] || ''),
      ts: r[1] instanceof Date ? r[1].getTime() : Number(r[1] || 0),
      date: r[1] instanceof Date
        ? Utilities.formatDate(r[1], Session.getScriptTimeZone(), 'dd-MM-yyyy hh:mm a')
        : String(r[1] || ''),
      title: String(r[2] || ''), message: String(r[3] || '') };
  }).filter(function (n) { return n.title || n.message; })
    .sort(function (a, b) { return b.ts - a.ts; }).slice(0, 50);
}
function listNotices_() {
  var sheets = ensureSheets_();
  return { ok: true, notices: readNotices_(sheets.notices) };
}
function checkAdmin_(body) {
  var props = PropertiesService.getScriptProperties();
  var salt = props.getProperty('ADMIN_SALT');
  var hash = props.getProperty('ADMIN_HASH');
  if (!salt || !hash) return 'Admin password not set up yet.';
  if (sha256Hex(salt + '|' + String(body.password || '')) !== hash) {
    Utilities.sleep(800);
    return 'Wrong admin password.';
  }
  return '';
}
function adminSendNotice_(body) {
  var err = checkAdmin_(body);
  if (err) return { ok: false, error: err };
  var title = clip(body.title, 120);
  var message = clip(body.message, 1000);
  if (title.length < 2) return { ok: false, error: 'Enter a notice title.' };
  if (message.length < 2) return { ok: false, error: 'Enter the notice message.' };
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var sheets = ensureSheets_();
    var id = 'n' + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36);
    sheets.notices.appendRow([id, new Date(), title, message]);
    return { ok: true, notices: readNotices_(sheets.notices) };
  } finally { lock.releaseLock(); }
}
function adminMarkNotifsRead_(body) {
  var err = checkAdmin_(body);
  if (err) return { ok: false, error: err };
  PropertiesService.getScriptProperties()
    .setProperty('ADMIN_NOTIF_SEEN_AT', String(Date.now()));
  return { ok: true };
}

/* ---------------- install / usage counting ----------------
   Anonymous random device id from the app (no name/location). A device
   counts as "installed" when the app runs as installed PWA (standalone)
   or fires appinstalled; once installed it stays installed. "Using" =
   unique devices that opened the app today / last 7 days (IST).
   Counts begin when this version goes live; earlier installs cannot be
   counted retroactively. */
function trackingSince_() {
  var props = PropertiesService.getScriptProperties();
  var v = props.getProperty('TRACKING_SINCE');
  if (!v) { v = String(Date.now()); props.setProperty('TRACKING_SINCE', v); }
  return Number(v);
}
function appPing_(body) {
  var deviceId = clip(body.deviceId, 80);
  if (!/^[A-Za-z0-9\-_]{8,80}$/.test(deviceId)) {
    return { ok: false, error: 'Bad device id.' };
  }
  var installed = body.installed === true;
  var platform = clip(body.platform, 60);
  var browser = clip(body.browser, 60);
  var name = clip(body.name, 80);
  var countOpen = body.countOpen !== false;
  var email = cleanEmail(body.email);
  if (email && !validEmail(email)) email = '';
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    trackingSince_();
    var sheets = ensureSheets_();
    var now = new Date();
    var last = sheets.devices.getLastRow();
    var row = -1;
    if (last >= 2) {
      var ids = sheets.devices.getRange(2, 1, last - 1, 1).getValues();
      for (var i = 0; i < ids.length; i++) {
        if (String(ids[i][0]) === deviceId) { row = i + 2; break; }
      }
    }
    if (row < 0) {
      sheets.devices.appendRow([deviceId, now, now, installed ? 'Yes' : 'No',
        installed ? now : '', platform, email, name, countOpen ? 1 : 0, browser]);
    } else {
      var cur = sheets.devices.getRange(row, 1, 1, DEVICE_HEADERS.length).getValues()[0];
      var wasInstalled = String(cur[3]) === 'Yes';
      sheets.devices.getRange(row, 3).setValue(now); // Last Seen
      if (installed && !wasInstalled) {
        sheets.devices.getRange(row, 4).setValue('Yes');
        sheets.devices.getRange(row, 5).setValue(now);
      }
      if (platform) sheets.devices.getRange(row, 6).setValue(platform);
      if (email) sheets.devices.getRange(row, 7).setValue(email);
      if (name) sheets.devices.getRange(row, 8).setValue(name);
      if (countOpen) sheets.devices.getRange(row, 9)
        .setValue((Number(cur[8]) || 0) + 1); // Open Count
      if (browser) sheets.devices.getRange(row, 10).setValue(browser);
    }
    return { ok: true };
  } finally { lock.releaseLock(); }
}
function istDayStartMs_(ms) {
  var tz = Session.getScriptTimeZone();
  var d = Utilities.formatDate(new Date(ms), tz, 'yyyy-MM-dd');
  return new Date(d + 'T00:00:00+05:30').getTime();
}
function deviceStats_(sheet, registeredCount) {
  var last = sheet.getLastRow();
  var stats = { installed: 0, activeToday: 0, active7Days: 0, totalDevices: 0,
    registered: registeredCount,
    trackingSince: Utilities.formatDate(new Date(trackingSince_()),
      Session.getScriptTimeZone(), 'dd-MM-yyyy') };
  if (last < 2) return stats;
  var rows = sheet.getRange(2, 1, last - 1, DEVICE_HEADERS.length).getValues();
  var todayStart = istDayStartMs_(Date.now());
  var weekStart = todayStart - 6 * 86400000;
  rows.forEach(function (r) {
    if (!String(r[0] || '')) return;
    stats.totalDevices++;
    if (String(r[3]) === 'Yes') stats.installed++;
    var seen = r[2] instanceof Date ? r[2].getTime() : Number(r[2] || 0);
    if (seen >= todayStart) stats.activeToday++;
    if (seen >= weekStart) stats.active7Days++;
  });
  return stats;
}
function fmtDateTime_(v) {
  return v instanceof Date
    ? Utilities.formatDate(v, Session.getScriptTimeZone(), 'dd-MM-yyyy hh:mm a')
    : String(v || '');
}
function deviceDetails_(sheet, believers, sessionsSheet) {
  var byEmail = {};
  (believers || []).forEach(function (b) {
    if (b.email) byEmail[cleanEmail(b.email)] = b;
  });
  var loggedInDevices = {}, loggedInEmails = {};
  if (sessionsSheet && sessionsSheet.getLastRow() >= 2) {
    var sRows = sessionsSheet.getRange(2, 1, sessionsSheet.getLastRow() - 1,
      SESSION_HEADERS.length).getValues();
    sRows.forEach(function (r) {
      var exp = r[3] instanceof Date ? r[3].getTime() : Number(r[3] || 0);
      if (exp > Date.now()) {
        if (r[5]) loggedInDevices[String(r[5])] = true;
        if (r[1]) loggedInEmails[cleanEmail(r[1])] = true;
      }
    });
  }
  var todayStart = istDayStartMs_(Date.now());
  var weekStart = todayStart - 6 * 86400000;
  var out = [], seenEmails = {};
  var last = sheet.getLastRow();
  if (last >= 2) {
    var rows = sheet.getRange(2, 1, last - 1, DEVICE_HEADERS.length).getValues();
    rows.forEach(function (r) {
      var deviceId = String(r[0] || '');
      if (!deviceId) return;
      var email = cleanEmail(r[6]);
      if (email) seenEmails[email] = true;
      var believer = email ? byEmail[email] : null;
      var seen = r[2] instanceof Date ? r[2].getTime() : Number(r[2] || 0);
      out.push({
        deviceId: deviceId,
        name: String(r[7] || '') || (believer ? believer.name : ''),
        email: email,
        mobile: believer ? believer.mobile : '',
        registered: !!believer,
        loggedIn: !!(loggedInDevices[deviceId] ||
          (email && loggedInEmails[email])),
        installed: String(r[3]) === 'Yes',
        installedAt: fmtDateTime_(r[4]),
        firstSeen: fmtDateTime_(r[1]), firstSeenTs: r[1] instanceof Date ? r[1].getTime() : 0,
        lastSeen: fmtDateTime_(r[2]), lastSeenTs: seen,
        activeToday: seen >= todayStart,
        active7Days: seen >= weekStart,
        openCount: Number(r[8]) || 0,
        platform: String(r[5] || ''), browser: String(r[9] || '')
      });
    });
  }
  /* Registered believers with no device seen yet, so admin sees everyone. */
  (believers || []).forEach(function (b) {
    var email = cleanEmail(b.email);
    if (!email || seenEmails[email]) return;
    out.push({ deviceId: '', name: b.name || '', email: email,
      mobile: b.mobile || '', registered: true,
      loggedIn: !!loggedInEmails[email], installed: false, installedAt: '',
      firstSeen: '', firstSeenTs: 0, lastSeen: '', lastSeenTs: 0,
      activeToday: false, active7Days: false, openCount: 0,
      platform: '', browser: '', noDeviceYet: true,
      registeredDate: b.date || '' });
  });
  out.sort(function (a, b) { return b.lastSeenTs - a.lastSeenTs; });
  return out;
}
function adminNotifications_(believers, prayerRequests) {
  var seenAt = Number(PropertiesService.getScriptProperties()
    .getProperty('ADMIN_NOTIF_SEEN_AT') || 0);
  var items = [];
  believers.forEach(function (b) {
    items.push({ type: 'registration', ts: b.ts || 0, date: b.date,
      title: 'New believer registered', text: b.name + (b.email ? ' · ' + b.email : '') });
  });
  prayerRequests.forEach(function (r) {
    items.push({ type: 'prayer', ts: r.ts || 0, date: r.date,
      title: 'New prayer request',
      text: r.name + (r.request ? ' — ' + String(r.request).slice(0, 120) : '') });
  });
  items.sort(function (a, b) { return b.ts - a.ts; });
  items = items.slice(0, 50);
  var unread = items.filter(function (i) { return i.ts > seenAt; }).length;
  items.forEach(function (i) { i.unread = i.ts > seenAt; });
  return { items: items, unread: unread };
}

/* ---------------- admin ---------------- */

function adminList_(body) {
  var err = checkAdmin_(body);
  if (err) return { ok: false, error: err };
  var sheets = ensureSheets_();
  var last = sheets.believers.getLastRow();
  var believers = [];
  if (last >= 2) {
    var rows = sheets.believers.getRange(2, 1, last - 1, BELIEVER_HEADERS.length).getValues();
    believers = rows.map(function (r) {
      return {
        ts: r[0] instanceof Date ? r[0].getTime() : 0,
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
        ts: r[0] instanceof Date ? r[0].getTime() : 0,
        date: r[0] instanceof Date
          ? Utilities.formatDate(r[0], Session.getScriptTimeZone(), 'dd-MM-yyyy hh:mm a')
          : String(r[0] || ''),
        name: String(r[1] || ''), mobile: String(r[2] || ''), email: String(r[3] || ''),
        request: String(r[4] || ''), share: String(r[5] || ''),
        voiceLink: String(r[6] || ''), letterLink: String(r[7] || '')
      };
    }).reverse(); // newest first
  }
  var notifs = adminNotifications_(believers, prayerRequests);
  return { ok: true, believers: believers, prayerRequests: prayerRequests,
    stats: (function () {
      var st = deviceStats_(sheets.devices, believers.length);
      st.devices = deviceDetails_(sheets.devices, believers, sheets.sessions);
      return st;
    })(),
    notices: readNotices_(sheets.notices),
    adminNotifications: notifs.items, unreadCount: notifs.unread };
}
