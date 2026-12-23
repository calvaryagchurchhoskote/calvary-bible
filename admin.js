'use strict';
/* Calvary Bible admin panel.
   Paste the same Apps Script Web app URL used in app.js REGISTER_API_URL.
   Example: var REGISTER_API_URL = 'https://script.google.com/macros/s/XXXX/exec';
   No password or secret is stored in this file. Password is checked by backend. */
var REGISTER_API_URL = 'https://script.google.com/macros/s/AKfycbxl5gXd2sZ4FlDCZU6xlXcBd-jeD15ZXbgD6sauWXw0dfSIR3em-1hlafC5v8zRdd8NdA/exec';

var believers = [];
var prayerRequests = [];
var appStats = null;
var sentNotices = [];
var adminNotifications = [];
var adminUnread = 0;
var deviceFilter = 'all';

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
/* Admin stays logged in on this device until explicit Logout (Gangadhara's
   request, 2026-12-23): password kept in localStorage, not sessionStorage,
   so it survives app close/reopen. Security note: anyone with this unlocked
   device/browser can open admin until Logout is tapped — use Logout on
   shared phones. Password is still only checked by the backend and is
   never stored in code or sent anywhere except the backend API. */
function sessionPassword() {
  try {
    var saved = localStorage.getItem('calvary-admin-pw') || '';
    if (!saved) { /* migrate any old session-only login */
      saved = sessionStorage.getItem('calvary-admin-pw') || '';
      if (saved) localStorage.setItem('calvary-admin-pw', saved);
    }
    return saved;
  } catch (e) { return ''; }
}
function saveAdminPassword(password) {
  try { localStorage.setItem('calvary-admin-pw', password); } catch (e) {}
  try { sessionStorage.removeItem('calvary-admin-pw'); } catch (e) {}
}
function clearAdminPassword() {
  try { localStorage.removeItem('calvary-admin-pw'); } catch (e) {}
  try { sessionStorage.removeItem('calvary-admin-pw'); } catch (e) {}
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
      appStats = r.stats || null;
      sentNotices = Array.isArray(r.notices) ? r.notices : [];
      adminNotifications = Array.isArray(r.adminNotifications) ? r.adminNotifications : [];
      adminUnread = Number(r.unreadCount || 0);
      saveAdminPassword(password);
      $('loginCard').hidden = true;
      $('panelCard').hidden = false;
      adminStatus('');
      render(filtered());
      renderBirthdays();
      renderPrayers();
      renderStats();
      renderAdminNotifs();
      renderSentNotices();
    } else {
      clearAdminPassword();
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


function renderStats() {
  var grid = $('statsGrid'), note = $('statsNote');
  if (!grid) return;
  if (!appStats) {
    grid.innerHTML = '<p class="empty-note">Stats not available yet — redeploy the Apps Script backend (new version), then Refresh.</p>';
    if (note) note.textContent = '';
    renderDevices();
    return;
  }
  function card(n, label) {
    return '<div class="stat-card"><strong>' + esc(n == null ? 0 : n) +
      '</strong><span>' + label + '</span></div>';
  }
  grid.innerHTML =
    card(appStats.installed, '📱 Installed app (devices)') +
    card(appStats.activeToday, '🟢 Using today') +
    card(appStats.active7Days, '📅 Using last 7 days') +
    card(appStats.totalDevices, '👥 Total devices opened app') +
    card(appStats.registered, '✝ Registered believers');
  if (note) note.textContent = 'Counting since tracking started (' +
    (appStats.trackingSince || '') + '). Installs before this version cannot be counted. ' +
    '"Installed" = opened the installed app; "Using" = opened the app in that period.';
  renderDevices();
}
function deviceStatus(d) {
  if (d.noDeviceYet) return '✝ Registered · app not opened yet on a tracked device';
  var bits = [d.installed ? '📱 Installed' : '🌐 Not installed (browser)'];
  bits.push(d.activeToday ? '🟢 Using today' :
    d.active7Days ? '📅 Used in last 7 days' : '⚪ Not used in last 7 days');
  bits.push(d.loggedIn ? '🔓 Logged in' : '🔒 Not logged in');
  return bits.join(' · ');
}
function renderDevices() {
  var box = $('deviceList'); if (!box) return;
  var list = (appStats && Array.isArray(appStats.devices)) ? appStats.devices : null;
  if (!list) {
    box.innerHTML = '<p class="empty-note">Full details not available yet — redeploy the Apps Script backend (new version), then Refresh.</p>';
    if ($('deviceCount')) $('deviceCount').textContent = '';
    return;
  }
  var q = ($('deviceSearch') ? $('deviceSearch').value : '').trim().toLowerCase();
  var filteredList = list.filter(function (d) {
    if (deviceFilter === 'installed' && !d.installed) return false;
    if (deviceFilter === 'notInstalled' && d.installed) return false;
    if (deviceFilter === 'today' && !d.activeToday) return false;
    if (deviceFilter === 'week' && !d.active7Days) return false;
    if (!q) return true;
    return [d.name, d.email, d.mobile, d.platform, d.browser, d.deviceId]
      .join(' ').toLowerCase().indexOf(q) !== -1;
  });
  if ($('deviceCount')) $('deviceCount').textContent =
    filteredList.length + ' / ' + list.length;
  if (!filteredList.length) {
    box.innerHTML = '<p class="empty-note">No devices / believers match. Details appear after believers open the updated app.</p>';
    return;
  }
  box.innerHTML = filteredList.map(function (d) {
    function row(label, value) {
      return value ? '<p><span class="label">' + label + ':</span> ' + esc(value) + '</p>' : '';
    }
    var title = d.name || d.email || 'Unknown device';
    return '<article class="believer device-card"><h3>' + esc(title) + '</h3>' +
      '<p class="meta">' + esc(deviceStatus(d)) + '</p>' +
      row('Email', d.email) + row('Mobile', d.mobile) +
      row('Installed', d.installed ? 'Yes' + (d.installedAt ? ' · ' + d.installedAt : '') : 'No') +
      row('First opened', d.firstSeen) +
      row('Last used', d.lastSeen) +
      row('Total opens', d.openCount ? String(d.openCount) : '') +
      row('Phone / device', d.platform) + row('Browser', d.browser) +
      row('Registered', d.registeredDate) +
      (d.deviceId ? '<p class="meta">Device ID: ' + esc(String(d.deviceId).slice(0, 14)) + '…</p>' : '') +
      '</article>';
  }).join('');
}
function renderAdminNotifs() {
  var box = $('adminNotifList'); if (!box) return;
  $('adminNotifCount').textContent = adminUnread ? adminUnread + ' unread' : '';
  if (!adminNotifications.length) {
    box.innerHTML = '<p class="empty-note">No notifications yet. New registrations and prayer requests will appear here.</p>';
    return;
  }
  box.innerHTML = adminNotifications.map(function (n) {
    return '<article class="believer' + (n.unread ? ' notif-unread' : '') + '">' +
      '<h3>' + (n.type === 'prayer' ? '🙏 ' : '✝ ') + esc(n.title || '') +
      (n.unread ? ' • NEW' : '') + '</h3>' +
      '<p class="meta">' + esc(n.date || '') + '</p><p>' + esc(n.text || '') + '</p></article>';
  }).join('');
}
function renderSentNotices() {
  var box = $('sentNoticeList'); if (!box) return;
  if (!sentNotices.length) {
    box.innerHTML = '<p class="empty-note">No notices sent yet.</p>';
    return;
  }
  box.innerHTML = sentNotices.map(function (n) {
    return '<article class="believer"><h3>📣 ' + esc(n.title || '') + '</h3>' +
      '<p class="meta">' + esc(n.date || '') + '</p><p>' + esc(n.message || '') + '</p></article>';
  }).join('');
}
function noticeStatus(msg, isError) {
  var el = $('noticeStatus'); if (!el) return;
  el.textContent = msg || '';
  el.classList.toggle('is-error', !!isError);
  el.classList.toggle('is-ok', !!msg && !isError);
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
  if ($('markReadBtn')) $('markReadBtn').addEventListener('click', function () {
    var pw = sessionPassword(); if (!pw) return;
    api({ action: 'adminMarkNotifsRead', password: pw }).then(function (r) {
      if (r && r.ok) {
        adminUnread = 0;
        adminNotifications.forEach(function (n) { n.unread = false; });
        renderAdminNotifs();
      }
    }).catch(function () {});
  });
  if ($('noticeForm')) $('noticeForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var pw = sessionPassword();
    var title = $('noticeTitle').value.trim();
    var message = $('noticeMessage').value.trim();
    if (!pw) { noticeStatus('Please login again.', true); return; }
    if (title.length < 2) { noticeStatus('Enter a notice title.', true); return; }
    if (message.length < 2) { noticeStatus('Enter the notice message.', true); return; }
    $('noticeSendBtn').disabled = true;
    noticeStatus('Sending notice…');
    api({ action: 'adminSendNotice', password: pw, title: title, message: message })
      .then(function (r) {
        $('noticeSendBtn').disabled = false;
        if (r && r.ok) {
          sentNotices = Array.isArray(r.notices) ? r.notices : sentNotices;
          renderSentNotices();
          $('noticeTitle').value = ''; $('noticeMessage').value = '';
          noticeStatus('✓ Notice sent. Believers will see it in 🔔 Notifications when they open the app.', false);
        } else {
          noticeStatus((r && r.error) || 'Could not send notice. (If this keeps failing, redeploy the Apps Script backend new version.)', true);
        }
      }).catch(function () {
        $('noticeSendBtn').disabled = false;
        noticeStatus('Network error. Try again.', true);
      });
  });
  $('prayerSearch').addEventListener('input', renderPrayers);
  if ($('deviceSearch')) $('deviceSearch').addEventListener('input', renderDevices);
  Array.prototype.forEach.call(document.querySelectorAll('.device-filter'), function (btn) {
    btn.addEventListener('click', function () {
      deviceFilter = btn.getAttribute('data-filter') || 'all';
      Array.prototype.forEach.call(document.querySelectorAll('.device-filter'), function (b) {
        b.classList.toggle('is-active', b === btn);
      });
      renderDevices();
    });
  });
  $('csvBtn').addEventListener('click', downloadCsv);
  $('refreshBtn').addEventListener('click', function () {
    var pw = sessionPassword();
    if (pw) loadBelievers(pw);
  });
  $('logoutBtn').addEventListener('click', function () {
    clearAdminPassword();
    believers = []; prayerRequests = []; appStats = null;
    sentNotices = []; adminNotifications = []; adminUnread = 0;
    $('believerList').innerHTML = '';
    $('birthdayList').innerHTML = '';
    $('prayerList').innerHTML = '';
    if ($('deviceList')) $('deviceList').innerHTML = '';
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
  module.exports = { parseDob: parseDob, upcomingBirthdays: upcomingBirthdays, deviceStatus: deviceStatus };
}
