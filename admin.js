'use strict';
/* Calvary Bible admin panel.
   Paste the same Apps Script Web app URL used in app.js REGISTER_API_URL.
   Example: var REGISTER_API_URL = 'https://script.google.com/macros/s/XXXX/exec';
   No password or secret is stored in this file. Password is checked by backend. */
var REGISTER_API_URL = 'https://script.google.com/macros/s/AKfycbxl5gXd2sZ4FlDCZU6xlXcBd-jeD15ZXbgD6sauWXw0dfSIR3em-1hlafC5v8zRdd8NdA/exec';

var believers = [];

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
      row('Age', b.age) +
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
      try { sessionStorage.setItem('calvary-admin-pw', password); } catch (e) {}
      $('loginCard').hidden = true;
      $('panelCard').hidden = false;
      adminStatus('');
      render(filtered());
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
  var cols = ['date','name','mobile','email','address','age','baptism','baptismDate','familyCount','familyNames','prayer'];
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
  $('csvBtn').addEventListener('click', downloadCsv);
  $('refreshBtn').addEventListener('click', function () {
    var pw = sessionPassword();
    if (pw) loadBelievers(pw);
  });
  $('logoutBtn').addEventListener('click', function () {
    try { sessionStorage.removeItem('calvary-admin-pw'); } catch (e) {}
    believers = [];
    $('believerList').innerHTML = '';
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
