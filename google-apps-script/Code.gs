/**
 * DOSEN AI by DIGINUS - Backend Gratis via Google Apps Script (Multi-User)
 * Database  : Google Sheets (Spreadsheet) - terpisah per user
 * Storage   : Google Drive - otomatis folder terpisah per user
 *
 * Cara Deploy / Update:
 * 1. Buka https://script.google.com -> Proyek Anda
 * 2. Salin seluruh kode file ini ke Code.gs
 * 3. Isi SPREADSHEET_ID (atau biarkan kosong agar otomatis dibuat)
 * 4. Isi DRIVE_FOLDER_ID (opsional, folder induk untuk semua folder user)
 * 5. Klik Deploy -> Manage deployments -> Edit -> Version: New version -> Deploy
 *    (Jika baru: Deploy -> New deployment -> Web app, Execute as: Me, Who has access: Anyone)
 */

const SPREADSHEET_ID = '';
const DRIVE_FOLDER_ID = '';

const SHEET_NAMES = {
  USERS: 'Users',
  DOCS: 'Docs',
  AI_PROVIDERS: 'AI_Providers',
  SETTINGS: 'Settings',
};

const USER_HEADERS = [
  'id', 'name', 'email', 'password', 'institution', 'role', 'plan', 'status',
  'allowedCategories', 'expiresAt', 'createdAt', 'driveFolderId',
];

const DOC_HEADERS = [
  'id', 'userId', 'userEmail', 'toolId', 'toolName', 'category',
  'title', 'subtitle', 'promptSummary', 'driveFileId', 'driveFileUrl', 'createdAt', 'updatedAt',
];

const SETTINGS_HEADERS = ['userId', 'userEmail', 'settingsJson', 'updatedAt'];
const AI_HEADERS = ['id', 'name', 'model', 'apiKey', 'baseUrl', 'isActive'];

/**
 * JALANKAN FUNGSI INI PERTAMA KALI (klik Run pada "setupDatabase")
 * 1. Memancing semua izin Google (Sheets, Drive, Mail, UrlFetch)
 * 2. Membuat / memperbarui 4 sheet database & header tanpa menghapus data lama
 * 3. Membuat / membuka folder induk Google Drive "DosenAI_Files"
 * 4. Menambahkan akun Admin default bila sheet Users masih kosong
 * 5. Mencetak URL & ID Spreadsheet + Drive ke Execution Log
 */
function setupDatabase() {
  const ss = getSpreadsheet();
  const rootFolder = getRootDriveFolder();

  const definitions = [
    { name: SHEET_NAMES.USERS, headers: USER_HEADERS },
    { name: SHEET_NAMES.DOCS, headers: DOC_HEADERS },
    { name: SHEET_NAMES.AI_PROVIDERS, headers: AI_HEADERS },
    { name: SHEET_NAMES.SETTINGS, headers: SETTINGS_HEADERS },
  ];

  definitions.forEach(function (def) {
    const sheet = getOrCreateSheet(ss, def.name, def.headers);
    ensureHeadersAndStyle(sheet, def.headers);
  });

  // Tambahkan akun Admin default jika sheet Users masih kosong (hanya header)
  const usersSheet = ss.getSheetByName(SHEET_NAMES.USERS);
  if (usersSheet.getLastRow() <= 1) {
    const adminFolder = getOrCreateUserFolder('admin@dosenai.id', 'Dr. Demo Dosen, M.Pd.');
    usersSheet.appendRow([
      'usr-admin-1',
      'Dr. Demo Dosen, M.Pd.',
      'admin@dosenai.id',
      'admin123',
      'Universitas Negeri Nusantara',
      'admin',
      'unlimited',
      'aktif',
      'kurikulum,asesmen,tridharma',
      '',
      new Date().toISOString().split('T')[0],
      adminFolder.getId(),
    ]);
    Logger.log('Akun Admin default ditambahkan: admin@dosenai.id / admin123');
  }

  // Pancing izin MailApp (aman, hanya membaca sisa kuota harian)
  const mailQuota = MailApp.getRemainingDailyQuota();

  Logger.log('=== SETUP DOSEN AI SELESAI ===');
  Logger.log('Spreadsheet ID  : ' + ss.getId());
  Logger.log('Spreadsheet URL : ' + ss.getUrl());
  Logger.log('Drive Folder ID : ' + rootFolder.getId());
  Logger.log('Drive Folder URL: ' + rootFolder.getUrl());
  Logger.log('Sisa kuota Email: ' + mailQuota + ' / hari');

  return {
    ok: true,
    spreadsheetId: ss.getId(),
    spreadsheetUrl: ss.getUrl(),
    driveFolderId: rootFolder.getId(),
    driveFolderUrl: rootFolder.getUrl(),
    mailQuotaRemaining: mailQuota,
  };
}

function ensureHeadersAndStyle(sheet, requiredHeaders) {
  const lastCol = Math.max(sheet.getLastColumn(), 1);
  const existingHeaders = sheet.getLastRow() >= 1
    ? sheet.getRange(1, 1, 1, lastCol).getValues()[0].map(function (h) { return String(h || '').trim(); })
    : [];

  // Tambahkan kolom baru yang belum ada tanpa menghapus data lama
  let nextCol = existingHeaders.filter(Boolean).length;
  requiredHeaders.forEach(function (header) {
    if (existingHeaders.indexOf(header) === -1) {
      nextCol += 1;
      sheet.getRange(1, nextCol).setValue(header);
    }
  });

  // Rapikan tampilan baris header (Deep Navy #142B50, teks putih tebal, freeze)
  const totalCols = Math.max(sheet.getLastColumn(), requiredHeaders.length);
  const headerRange = sheet.getRange(1, 1, 1, totalCols);
  headerRange.setBackground('#142B50');
  headerRange.setFontColor('#FFFFFF');
  headerRange.setFontWeight('bold');
  sheet.setFrozenRows(1);
}

function getSpreadsheet() {
  if (SPREADSHEET_ID) {
    return SpreadsheetApp.openById(SPREADSHEET_ID);
  }
  const props = PropertiesService.getScriptProperties();
  const savedId = props.getProperty('DOSENAI_SS_ID');
  if (savedId) {
    try {
      return SpreadsheetApp.openById(savedId);
    } catch (e) {}
  }
  const ss = SpreadsheetApp.create('DosenAI_Database');
  props.setProperty('DOSENAI_SS_ID', ss.getId());
  return ss;
}

function getOrCreateSheet(ss, name, headers) {
  let sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
    if (headers && headers.length > 0) {
      sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
      sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold');
    }
  }
  return sheet;
}

function getRootDriveFolder() {
  if (DRIVE_FOLDER_ID) {
    try {
      return DriveApp.getFolderById(DRIVE_FOLDER_ID);
    } catch (e) {}
  }
  const props = PropertiesService.getScriptProperties();
  const savedFolderId = props.getProperty('DOSENAI_ROOT_FOLDER_ID');
  if (savedFolderId) {
    try {
      return DriveApp.getFolderById(savedFolderId);
    } catch (e) {}
  }
  const folder = DriveApp.createFolder('DosenAI_Files');
  props.setProperty('DOSENAI_ROOT_FOLDER_ID', folder.getId());
  return folder;
}

function getOrCreateUserFolder(userEmail, userName) {
  const root = getRootDriveFolder();
  const safeEmail = String(userEmail || 'tanpa-email').trim().toLowerCase();
  const safeName = String(userName || 'Dosen').replace(/[^a-zA-Z0-9\s._-]/g, '').trim() || 'Dosen';
  const folderName = safeName + ' (' + safeEmail + ')';
  const existing = root.getFoldersByName(folderName);
  if (existing.hasNext()) {
    return existing.next();
  }
  return root.createFolder(folderName);
}

function jsonResponse(data) {
  return ContentService
    .createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}

function readSheetAsObjects(sheet) {
  const values = sheet.getDataRange().getValues();
  if (values.length <= 1) return [];
  const headers = values[0];
  return values.slice(1).map(function (row) {
    const obj = {};
    headers.forEach(function (h, i) {
      obj[h] = row[i];
    });
    return obj;
  });
}

function replaceSheetRows(sheet, headers, rows) {
  sheet.clearContents();
  sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
  sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold');
  if (rows.length > 0) {
    sheet.getRange(2, 1, rows.length, headers.length).setValues(rows);
  }
}

function upsertRowByKey(sheet, headers, keyColIndex, keyValue, rowValues) {
  const values = sheet.getDataRange().getValues();
  for (let i = 1; i < values.length; i++) {
    if (String(values[i][keyColIndex]) === String(keyValue)) {
      sheet.getRange(i + 1, 1, 1, headers.length).setValues([rowValues]);
      return;
    }
  }
  sheet.appendRow(rowValues);
}

function doGet(e) {
  const action = (e && e.parameter && e.parameter.action) || 'ping';
  const userIdFilter = (e && e.parameter && e.parameter.userId) || '';
  const roleFilter = (e && e.parameter && e.parameter.role) || 'admin';
  const ss = getSpreadsheet();

  if (action === 'ping') {
    const rootFolder = getRootDriveFolder();
    return jsonResponse({
      ok: true,
      message: 'Terhubung ke Google Sheets & Drive (Multi-User)',
      spreadsheetId: ss.getId(),
      spreadsheetUrl: ss.getUrl(),
      driveFolderId: rootFolder.getId(),
      driveFolderUrl: rootFolder.getUrl(),
      timestamp: new Date().toISOString(),
    });
  }

  if (action === 'getAll') {
    const usersSheet = getOrCreateSheet(ss, SHEET_NAMES.USERS, USER_HEADERS);
    const aiSheet = getOrCreateSheet(ss, SHEET_NAMES.AI_PROVIDERS, AI_HEADERS);
    const docsSheet = getOrCreateSheet(ss, SHEET_NAMES.DOCS, DOC_HEADERS);
    const settingsSheet = getOrCreateSheet(ss, SHEET_NAMES.SETTINGS, SETTINGS_HEADERS);

    const allUsers = readSheetAsObjects(usersSheet).map(function (u) {
      u.allowedCategories = typeof u.allowedCategories === 'string' && u.allowedCategories
        ? u.allowedCategories.split(',')
        : ['kurikulum', 'asesmen'];
      u.expiresAt = u.expiresAt || null;
      return u;
    });

    const aiProviders = readSheetAsObjects(aiSheet).map(function (a) {
      a.isActive = a.isActive === true || a.isActive === 'true';
      return a;
    });

    const allDocs = readSheetAsObjects(docsSheet);
    const scopedDocs = (roleFilter === 'admin' || !userIdFilter)
      ? allDocs
      : allDocs.filter(function (d) { return String(d.userId) === String(userIdFilter); });

    const allSettings = readSheetAsObjects(settingsSheet);
    let userSettings = null;
    if (userIdFilter) {
      const found = allSettings.filter(function (s) { return String(s.userId) === String(userIdFilter); })[0];
      if (found && found.settingsJson) {
        try {
          userSettings = JSON.parse(found.settingsJson);
        } catch (err) {}
      }
    }

    return jsonResponse({
      ok: true,
      spreadsheetId: ss.getId(),
      users: roleFilter === 'admin' ? allUsers : allUsers.filter(function (u) { return String(u.id) === String(userIdFilter); }),
      aiProviders: aiProviders,
      docs: scopedDocs,
      settings: userSettings,
    });
  }

  return jsonResponse({ ok: false, error: 'Action tidak dikenal: ' + action });
}

function sha256Hex(text) {
  const digest = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(text || ''));
  return digest.map(function (b) {
    const v = (b < 0 ? b + 256 : b).toString(16);
    return v.length === 1 ? '0' + v : v;
  }).join('');
}

function callAIProvider(provider, prompt) {
  const model = provider.model || 'gemini-2.5-flash';
  const apiKey = provider.apiKey || '';
  const baseUrl = (provider.baseUrl || '').replace(/\/+$/, '');

  if (!apiKey) {
    return { ok: false, error: 'API Key belum diisi untuk provider ' + provider.name };
  }

  if (model.toLowerCase().indexOf('gemini') !== -1 || baseUrl.indexOf('generativelanguage.googleapis.com') !== -1) {
    const url = 'https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent?key=' + encodeURIComponent(apiKey);
    const res = UrlFetchApp.fetch(url, {
      method: 'post',
      contentType: 'application/json',
      muteHttpExceptions: true,
      payload: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.4, maxOutputTokens: 4096 },
      }),
    });
    const json = JSON.parse(res.getContentText() || '{}');
    const text = json.candidates && json.candidates[0] && json.candidates[0].content && json.candidates[0].content.parts
      ? json.candidates[0].content.parts.map(function (p) { return p.text || ''; }).join('')
      : '';
    if (!text) return { ok: false, error: 'Respons Gemini kosong.' };
    return { ok: true, html: text };
  }

  const endpoint = (baseUrl || 'https://api.openai.com/v1') + '/chat/completions';
  const res = UrlFetchApp.fetch(endpoint, {
    method: 'post',
    contentType: 'application/json',
    headers: { Authorization: 'Bearer ' + apiKey },
    muteHttpExceptions: true,
    payload: JSON.stringify({
      model: model,
      temperature: 0.4,
      messages: [
        { role: 'system', content: 'Anda adalah asisten akademik Indonesia. Keluarkan HTML bersih tanpa markdown fence.' },
        { role: 'user', content: prompt },
      ],
    }),
  });
  const json = JSON.parse(res.getContentText() || '{}');
  const text = json.choices && json.choices[0] && json.choices[0].message ? json.choices[0].message.content : '';
  if (!text) return { ok: false, error: 'Respons AI kosong.' };
  return { ok: true, html: text };
}

function doPost(e) {
  try {
    const body = JSON.parse(e.postData.contents || '{}');
    const action = body.action || '';
    const ss = getSpreadsheet();

    if (action === 'verifyLogin') {
      const email = String(body.email || '').trim().toLowerCase();
      const pass = String(body.password || '');
      const passHash = sha256Hex(pass);
      const sheet = getOrCreateSheet(ss, SHEET_NAMES.USERS, USER_HEADERS);
      const users = readSheetAsObjects(sheet);
      const found = users.filter(function (u) { return String(u.email || '').toLowerCase() === email; })[0];
      if (!found) return jsonResponse({ ok: false, error: 'Email tidak terdaftar.' });
      const stored = String(found.password || '');
      if (stored !== pass && stored !== passHash) return jsonResponse({ ok: false, error: 'Kata sandi salah.' });
      delete found.password;
      found.allowedCategories = typeof found.allowedCategories === 'string' && found.allowedCategories
        ? found.allowedCategories.split(',')
        : ['kurikulum', 'asesmen'];
      return jsonResponse({ ok: true, user: found });
    }

    if (action === 'generateAI') {
      const aiSheet = getOrCreateSheet(ss, SHEET_NAMES.AI_PROVIDERS, AI_HEADERS);
      const providers = readSheetAsObjects(aiSheet);
      const chosen = providers.filter(function (p) { return p.id === body.providerId; })[0]
        || providers.filter(function (p) { return p.isActive === true || p.isActive === 'true'; })[0];
      if (!chosen) return jsonResponse({ ok: false, error: 'Tidak ada provider AI aktif.' });
      return jsonResponse(callAIProvider(chosen, String(body.prompt || '')));
    }

    if (action === 'saveUsers') {
      const sheet = getOrCreateSheet(ss, SHEET_NAMES.USERS, USER_HEADERS);
      const users = body.users || [];
      const rows = users.map(function (u) {
        return [
          u.id || '',
          u.name || '',
          u.email || '',
          u.password || '',
          u.institution || '',
          u.role || 'user',
          u.plan || 'trial',
          u.status || 'aktif',
          Array.isArray(u.allowedCategories) ? u.allowedCategories.join(',') : '',
          u.expiresAt || '',
          u.createdAt || '',
          u.driveFolderId || '',
        ];
      });
      replaceSheetRows(sheet, USER_HEADERS, rows);
      return jsonResponse({ ok: true, count: rows.length });
    }

    if (action === 'saveAIProviders') {
      const sheet = getOrCreateSheet(ss, SHEET_NAMES.AI_PROVIDERS, AI_HEADERS);
      const providers = body.aiProviders || [];
      const rows = providers.map(function (p) {
        return [p.id || '', p.name || '', p.model || '', p.apiKey || '', p.baseUrl || '', Boolean(p.isActive)];
      });
      replaceSheetRows(sheet, AI_HEADERS, rows);
      return jsonResponse({ ok: true, count: rows.length });
    }

    if (action === 'saveSettings') {
      const sheet = getOrCreateSheet(ss, SHEET_NAMES.SETTINGS, SETTINGS_HEADERS);
      const userId = String(body.userId || 'global');
      const userEmail = String(body.userEmail || '');
      const settingsObj = body.settings || {};
      upsertRowByKey(sheet, SETTINGS_HEADERS, 0, userId, [
        userId,
        userEmail,
        JSON.stringify(settingsObj),
        new Date().toISOString(),
      ]);
      return jsonResponse({ ok: true, userId: userId });
    }

    if (action === 'backupDocToDrive') {
      const doc = body.doc || {};
      const userId = String(body.userId || doc.userId || 'anon');
      const userEmail = String(body.userEmail || doc.userEmail || 'tanpa-email');
      const userName = String(body.userName || 'Dosen');

      // Simpan otomatis ke folder Google Drive khusus user tersebut
      const userFolder = getOrCreateUserFolder(userEmail, userName);
      const safeName = (String(doc.title || 'dokumen-dosen-ai').replace(/[^a-zA-Z0-9\s_-]/g, '').trim() || 'dokumen-dosen-ai') + '.doc';
      const blob = Utilities.newBlob(
        '\ufeff<html><head><meta charset="utf-8"></head><body>' + (doc.htmlContent || '') + '</body></html>',
        'application/msword',
        safeName
      );
      const file = userFolder.createFile(blob);
      const fileUrl = file.getUrl();

      // Catat driveFolderId di sheet Users bila belum tercatat
      const usersSheet = getOrCreateSheet(ss, SHEET_NAMES.USERS, USER_HEADERS);
      const userValues = usersSheet.getDataRange().getValues();
      for (let i = 1; i < userValues.length; i++) {
        if (String(userValues[i][0]) === userId || String(userValues[i][2]).toLowerCase() === userEmail.toLowerCase()) {
          usersSheet.getRange(i + 1, 12).setValue(userFolder.getId());
          break;
        }
      }

      const docsSheet = getOrCreateSheet(ss, SHEET_NAMES.DOCS, DOC_HEADERS);
      docsSheet.appendRow([
        doc.id || '',
        userId,
        userEmail,
        doc.toolId || '',
        doc.toolName || '',
        doc.category || '',
        doc.title || '',
        doc.subtitle || '',
        doc.promptSummary || '',
        file.getId(),
        fileUrl,
        doc.createdAt || new Date().toISOString(),
        doc.updatedAt || new Date().toISOString(),
      ]);

      return jsonResponse({
        ok: true,
        fileId: file.getId(),
        fileUrl: fileUrl,
        folderId: userFolder.getId(),
        folderUrl: userFolder.getUrl(),
      });
    }

    if (action === 'sendWhatsApp') {
      const target = String(body.target || '').replace(/[^0-9]/g, '');
      const message = String(body.message || '');
      const apiUrl = String(body.apiUrl || 'https://wa.diginus.store/send-media');
      const apiToken = String(body.apiToken || '');
      const sender = String(body.sender || '6282252009575').replace(/[^0-9]/g, '');
      const provider = String(body.provider || 'mpwa');
      const docTitle = String(body.title || 'dokumen-dosen-ai');
      const htmlContent = String(body.htmlContent || '');
      const userEmail = String(body.userEmail || 'tanpa-email');
      const userName = String(body.userName || 'Dosen');

      if (!target || !message) {
        return jsonResponse({ ok: false, error: 'Nomor WA tujuan dan pesan wajib diisi.' });
      }
      if (!apiToken) {
        return jsonResponse({ ok: false, error: 'Token / API Key WA Bot belum diisi di Admin Panel.' });
      }

      const normTarget = target.indexOf('0') === 0 ? '62' + target.slice(1) : target;
      let res;

      if (provider === 'mpwa') {
        if (htmlContent) {
          const userFolder = getOrCreateUserFolder(userEmail, userName);
          const safeName = (docTitle.replace(/[^a-zA-Z0-9\s_-]/g, '').trim() || 'dokumen-dosen-ai') + '.doc';
          const docBlob = Utilities.newBlob(
            '\ufeff<html><head><meta charset="utf-8"></head><body>' + htmlContent + '</body></html>',
            'application/msword',
            safeName
          );
          const file = userFolder.createFile(docBlob);
          file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
          const downloadUrl = 'https://drive.google.com/uc?export=download&id=' + file.getId();

          res = UrlFetchApp.fetch(apiUrl, {
            method: 'post',
            contentType: 'application/json',
            muteHttpExceptions: true,
            payload: JSON.stringify({
              api_key: apiToken,
              sender: sender,
              number: normTarget,
              media_type: 'document',
              caption: message,
              footer: 'Dosen AI by DIGINUS',
              url: downloadUrl,
              filename: safeName,
            }),
          });
        } else {
          const textUrl = apiUrl.replace(/\/send-media\/?$/i, '/send-message');
          res = UrlFetchApp.fetch(textUrl, {
            method: 'post',
            contentType: 'application/json',
            muteHttpExceptions: true,
            payload: JSON.stringify({
              api_key: apiToken,
              sender: sender,
              number: normTarget,
              message: message,
            }),
          });
        }
      } else if (provider === 'fonnte') {
        res = UrlFetchApp.fetch(apiUrl, {
          method: 'post',
          headers: { Authorization: apiToken },
          muteHttpExceptions: true,
          payload: { target: normTarget, message: message },
        });
      } else if (provider === 'wablas') {
        res = UrlFetchApp.fetch(apiUrl, {
          method: 'post',
          contentType: 'application/json',
          headers: { Authorization: apiToken },
          muteHttpExceptions: true,
          payload: JSON.stringify({ phone: normTarget, message: message }),
        });
      } else {
        res = UrlFetchApp.fetch(apiUrl, {
          method: 'post',
          contentType: 'application/json',
          headers: { Authorization: 'Bearer ' + apiToken },
          muteHttpExceptions: true,
          payload: JSON.stringify({ number: normTarget, target: normTarget, message: message, text: message }),
        });
      }

      return jsonResponse({
        ok: res.getResponseCode() >= 200 && res.getResponseCode() < 300,
        statusCode: res.getResponseCode(),
        response: res.getContentText(),
      });
    }

    if (action === 'sendEmail') {
      const to = String(body.to || '').trim();
      const subject = String(body.subject || '[Dosen AI] Dokumen Akademik');
      const htmlBody = String(body.htmlContent || '');
      const docTitle = String(body.title || 'dokumen-dosen-ai');
      const senderName = String(body.senderName || 'Dosen AI by DIGINUS');

      if (!to) {
        return jsonResponse({ ok: false, error: 'Alamat email tujuan belum diisi.' });
      }

      const safeFile = docTitle.replace(/[^a-zA-Z0-9\s_-]/g, '').trim() || 'dokumen-dosen-ai';
      const docBlob = Utilities.newBlob(
        '\ufeff<html><head><meta charset="utf-8"></head><body>' + htmlBody + '</body></html>',
        'application/msword',
        safeFile + '.doc'
      );

      MailApp.sendEmail({
        to: to,
        subject: subject,
        name: senderName,
        htmlBody: '<p>Berikut dokumen akademik <strong>' + docTitle + '</strong> yang dikirim dari ' + senderName + '.</p>' + htmlBody,
        attachments: [docBlob],
      });

      return jsonResponse({ ok: true, message: 'Email beserta lampiran Word berhasil dikirim ke ' + to });
    }

    return jsonResponse({ ok: false, error: 'Action POST tidak dikenal: ' + action });
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err) });
  }
}
