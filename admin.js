'use strict';
/* Calvary Bible admin panel.
   Paste the same Apps Script Web app URL used in app.js REGISTER_API_URL.
   Example: var REGISTER_API_URL = 'https://script.google.com/macros/s/XXXX/exec';
   No password or secret is stored in this file. Password is checked by backend. */
var REGISTER_API_URL = 'https://script.google.com/macros/s/AKfycbxl5gXd2sZ4FlDCZU6xlXcBd-jeD15ZXbgD6sauWXw0dfSIR3em-1hlafC5v8zRdd8NdA/exec';

var believers = [];
var prayerRequests = [];

function $(id) { return document.getElementById(id); }
function esc(v) {
  return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function adminStatus(msg, isError) {
  var el = $('adminStatus');
  el.textContent = msg || '';
  el.classList.toggle('is-error', !!isError);
  el.classList.toggle('is-ok', !!msg && !isError);
}
function api(payload) {
  return fetch(REGISTER_API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(payload)
  }).then(function (res) { return res.json(); });
}
function sessionPassword() {
  try { return sessionStorage.getItem('calvary-admin-pw') || ''; } catch (e) { return ''; }
}

function render(list) {
  $('believerCount').textContent = list.length + ' / ' + believers.length;
  if (!list.length) {
    $('believerList').innerHTML = '<p class="empty-note">No believers found.</p>';
    return;
  }
  $('believerList').innerHTML = list.map(function (b) {
    var mobile = String(b.mobile || '').replace(/\D/g, '');
    var wa = mobile.length === 10 ? '91' + mobile : mobile;
    function row(label, value) {
      return value ? '<p><span class="label">' + label + ':</span> ' + esc(value) + '</p>' : '';
    }
    return '<article class="believer">' +
      '<h3>' + esc(b.name || '(No name)') + '</h3>' +
      '<p class="meta">' + esc(b.date || '') + '</p>' +
      row('Mobile', b.mobile) + row('Email', b.email) + row('Address', b.address) +
      row('Age', b.age) + row('Date of birth', b.dob) +
      row('Baptism', b.baptism ? b.baptism + (b.baptismDate ? ' (' + b.baptismDate + ')' : '') : '') +
      row('Family members', b.familyCount) + row('Family names', b.familyNames) +
      row('Prayer request', b.prayer) +
      '<div class="contact-actions">' +
      (mobile ? '<a href="tel:+91' + esc(mobile) + '">📞 Call</a>' +
                '<a href="https://wa.me/' + esc(wa) + '" target="_blank" rel="noopener">WhatsApp</a>' : '') +
      (b.email ? '<a href="mailto:' + esc(b.email) + '">✉ Email</a>' : '') +
      '</div></article>';
  }).join('');
}

function filtered() {
  var q = $('adminSearch').value.trim().toLowerCase();
  if (!q) return believers;
  return believers.filter(function (b) {
    return [b.name, b.mobile, b.email, b.address, b.prayer, b.familyNames]
      .join(' ').toLowerCase().indexOf(q) !== -1;
  });
}

function loadBelievers(password) {
  $('adminLoginBtn').disabled = true;
  adminStatus('Loading believers…');
  return api({ action: 'adminList', password: password }).then(function (r) {
    $('adminLoginBtn').disabled = false;
    if (r && r.ok) {
      believers = Array.isArray(r.believers) ? r.believers : [];
      prayerRequests = Array.isArray(r.prayerRequests) ? r.prayerRequests : [];
      try { sessionStorage.setItem('calvary-admin-pw', password); } catch (e) {}
      $('loginCard').hidden = true;
      $('panelCard').hidden = false;
      adminStatus('');
      render(filtered());
      renderBirthdays();
      renderPrayers();
    } else {
      try { sessionStorage.removeItem('calvary-admin-pw'); } catch (e) {}
      adminStatus((r && r.error) || 'Wrong password. Try again.', true);
    }
  }).catch(function () {
    $('adminLoginBtn').disabled = false;
    adminStatus('Network error. Check internet / API URL.', true);
  });
}

function downloadCsv() {
  var cols = ['date','name','mobile','email','address','age','dob','baptism','baptismDate','familyCount','familyNames','prayer'];
  function cell(v) { return '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"'; }
  var csv = cols.join(',') + '\n' + filtered().map(function (b) {
    return cols.map(function (c) { return cell(b[c]); }).join(',');
  }).join('\n');
  var blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' });
  var a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'calvary-believers.csv';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
}

/* Birthdays: today + next 7 days, from optional DOB (yyyy-MM-dd). */
function parseDob(v) {
  var m = String(v || '').trim().match(/^(\d{4})-(\d{2})-(\d{2})/) ||
          String(v || '').trim().match(/^(\d{2})-(\d{2})-(\d{4})/);
  if (!m) return null;
  var y, mo, d;
  if (m[1].length === 4) { y = +m[1]; mo = +m[2]; d = +m[3]; }
  else { d = +m[1]; mo = +m[2]; y = +m[3]; }
  if (mo < 1 || mo > 12 || d < 1 || d > 31) return null;
  return { year: y, month: mo, day: d };
}
function upcomingBirthdays(list, today) {
  today = today || new Date();
  var start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  var out = [];
  list.forEach(function (b) {
    var dob = parseDob(b.dob);
    if (!dob) return;
    var next = new Date(start.getFullYear(), dob.month - 1, dob.day);
    if (next < start) next = new Date(start.getFullYear() + 1, dob.month - 1, dob.day);
    var days = Math.round((next - start) / 86400000);
    if (days <= 7) {
      out.push({ believer: b, days: days, date: next,
                 turning: next.getFullYear() - dob.year });
    }
  });
  return out.sort(function (a, b) { return a.days - b.days; });
}
function renderBirthdays() {
  var list = upcomingBirthdays(believers);
  $('birthdayCount').textContent = list.length ? String(list.length) : '';
  if (!list.length) {
    $('birthdayList').innerHTML = '<p class="empty-note">No birthdays in the next 7 days. (Date of birth is optional in registration.)</p>';
    return;
  }
  $('birthdayList').innerHTML = list.map(function (item) {
    var b = item.believer;
    var mobile = String(b.mobile || '').replace(/\D/g, '');
    var wa = mobile.length === 10 ? '91' + mobile : mobile;
    var when = item.days === 0 ? '🎂 Today!' :
      item.days === 1 ? 'Tomorrow' : 'In ' + item.days + ' days';
    var dateStr = item.date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
    var wish = 'Praise the Lord ' + (b.name || '') +
      '! Happy Birthday! 🎂 May God bless you abundantly in this new year. ' +
      '— Calvary AG Church, Hoskote Malur';
    return '<article class="believer"><h3>' + esc(b.name || '(No name)') + '</h3>' +
      '<p class="meta">' + when + ' · ' + esc(dateStr) +
      (item.turning > 0 && item.turning < 130 ? ' · turning ' + item.turning : '') + '</p>' +
      (mobile ? '<div class="contact-actions">' +
        '<a href="https://wa.me/' + esc(wa) + '?text=' + encodeURIComponent(wish) +
        '" target="_blank" rel="noopener">🎂 WhatsApp wish</a>' +
        '<a href="tel:+91' + esc(mobile) + '">📞 Call</a></div>' : '') +
      '</article>';
  }).join('');
}
function renderPrayers() {
  var q = ($('prayerSearch') ? $('prayerSearch').value : '').trim().toLowerCase();
  var list = prayerRequests.filter(function (r) {
    return !q || [r.name, r.mobile, r.email, r.request].join(' ').toLowerCase().indexOf(q) !== -1;
  });
  $('prayerCount').textContent = list.length + ' / ' + prayerRequests.length;
  if (!list.length) {
    $('prayerList').innerHTML = '<p class="empty-note">No prayer requests yet. (If believers sent requests but none show, redeploy the Apps Script backend — see backend/Code.gs update note.)</p>';
    return;
  }
  $('prayerList').innerHTML = list.map(function (r) {
    var mobile = String(r.mobile || '').replace(/\D/g, '');
    var wa = mobile.length === 10 ? '91' + mobile : mobile;
    function row(label, value) {
      return value ? '<p><span class="label">' + label + ':</span> ' + esc(value) + '</p>' : '';
    }
    return '<article class="believer"><h3>' + esc(r.name || '(No name)') + '</h3>' +
      '<p class="meta">' + esc(r.date || '') +
      (r.share === 'No' ? ' · 🔒 Private (do not share)' : '') + '</p>' +
      row('Mobile', r.mobile) + row('Email', r.email) +
      '<p><span class="label">Prayer request:</span> ' + esc(r.request || '') + '</p>' +
      '<div class="contact-actions">' +
      (mobile ? '<a href="https://wa.me/' + esc(wa) + '" target="_blank" rel="noopener">WhatsApp</a>' +
                '<a href="tel:+91' + esc(mobile) + '">📞 Call</a>' : '') +
      (r.email ? '<a href="mailto:' + esc(r.email) + '">✉ Email</a>' : '') +
      (r.voiceLink ? '<a href="' + esc(r.voiceLink) + '" target="_blank" rel="noopener">🎙️ Listen voice</a>' : '') +
      (r.letterLink ? '<a href="' + esc(r.letterLink) + '" target="_blank" rel="noopener">✉️ View letter</a>' : '') +
      '</div></article>';
  }).join('');
}

function initAdmin() {
  if (!REGISTER_API_URL) {
    $('adminSoon').hidden = false;
    $('adminLoginBtn').disabled = true;
  }
  $('adminLoginForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var pw = $('adminPassword').value;
    if (!pw) { adminStatus('Enter admin password.', true); return; }
    loadBelievers(pw);
  });
  $('adminSearch').addEventListener('input', function () { render(filtered()); });
  $('prayerSearch').addEventListener('input', renderPrayers);
  $('csvBtn').addEventListener('click', downloadCsv);
  $('refreshBtn').addEventListener('click', function () {
    var pw = sessionPassword();
    if (pw) loadBelievers(pw);
  });
  $('logoutBtn').addEventListener('click', function () {
    try { sessionStorage.removeItem('calvary-admin-pw'); } catch (e) {}
    believers = []; prayerRequests = [];
    $('believerList').innerHTML = '';
    $('birthdayList').innerHTML = '';
    $('prayerList').innerHTML = '';
    $('adminPassword').value = '';
    $('panelCard').hidden = true;
    $('loginCard').hidden = false;
    adminStatus('Logged out.');
  });
  var saved = sessionPassword();
  if (saved && REGISTER_API_URL) loadBelievers(saved);
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initAdmin);
  else initAdmin();
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { parseDob: parseDob, upcomingBirthdays: upcomingBirthdays };
}
