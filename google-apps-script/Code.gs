/**
 * DOSEN AI by DIGINUS - Backend Gratis via Google Apps Script
 * Database  : Google Sheets (Spreadsheet)
 * Storage   : Google Drive
 *
 * Cara Deploy:
 * 1. Buka https://script.google.com -> Proyek Baru
 * 2. Salin seluruh kode file ini ke Code.gs
 * 3. Isi SPREADSHEET_ID (atau biarkan kosong agar otomatis dibuat)
 * 4. Isi DRIVE_FOLDER_ID (opsional, untuk backup file dokumen ke Google Drive)
 * 5. Klik Deploy -> New deployment -> Web app
 *    - Execute as: Me
 *    - Who has access: Anyone
 * 6. Salin URL Web App (/exec) ke Admin Panel -> Spreadsheet & Drive
 */

const SPREADSHEET_ID = '';
const DRIVE_FOLDER_ID = '';

const SHEET_NAMES = {
  USERS: 'Users',
  DOCS: 'Docs',
  AI_PROVIDERS: 'AI_Providers',
  SETTINGS: 'Settings',
};

function getSpreadsheet() {
  if (SPREADSHEET_ID) {
    return SpreadsheetApp.openById(SPREADSHEET_ID);
  }
  const props = PropertiesService.getScriptProperties();
  let savedId = props.getProperty('DOSENAI_SS_ID');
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

function doGet(e) {
  const action = (e && e.parameter && e.parameter.action) || 'ping';
  const ss = getSpreadsheet();

  if (action === 'ping') {
    return jsonResponse({
      ok: true,
      message: 'Terhubung ke Google Sheets & Drive',
      spreadsheetId: ss.getId(),
      spreadsheetUrl: ss.getUrl(),
      timestamp: new Date().toISOString(),
    });
  }

  if (action === 'getAll') {
    const usersSheet = getOrCreateSheet(ss, SHEET_NAMES.USERS, [
      'id', 'name', 'email', 'password', 'institution', 'role', 'plan', 'status', 'allowedCategories', 'expiresAt', 'createdAt',
    ]);
    const aiSheet = getOrCreateSheet(ss, SHEET_NAMES.AI_PROVIDERS, [
      'id', 'name', 'model', 'apiKey', 'baseUrl', 'isActive',
    ]);
    const docsSheet = getOrCreateSheet(ss, SHEET_NAMES.DOCS, [
      'id', 'toolId', 'toolName', 'category', 'title', 'subtitle', 'promptSummary', 'driveFileId', 'createdAt', 'updatedAt',
    ]);
    const settingsSheet = getOrCreateSheet(ss, SHEET_NAMES.SETTINGS, ['key', 'value']);

    const users = readSheetAsObjects(usersSheet).map(function (u) {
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

    const docs = readSheetAsObjects(docsSheet);
    const settings = {};
    readSheetAsObjects(settingsSheet).forEach(function (row) {
      if (row.key) settings[row.key] = row.value;
    });

    return jsonResponse({
      ok: true,
      spreadsheetId: ss.getId(),
      users: users,
      aiProviders: aiProviders,
      docs: docs,
      settings: settings,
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

  // Google Gemini native REST API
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

  // OpenAI-compatible Chat Completions endpoint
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
      const sheet = getOrCreateSheet(ss, SHEET_NAMES.USERS, [
        'id', 'name', 'email', 'password', 'institution', 'role', 'plan', 'status', 'allowedCategories', 'expiresAt', 'createdAt',
      ]);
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
      const aiSheet = getOrCreateSheet(ss, SHEET_NAMES.AI_PROVIDERS, ['id', 'name', 'model', 'apiKey', 'baseUrl', 'isActive']);
      const providers = readSheetAsObjects(aiSheet);
      const chosen = providers.filter(function (p) { return p.id === body.providerId; })[0]
        || providers.filter(function (p) { return p.isActive === true || p.isActive === 'true'; })[0];
      if (!chosen) return jsonResponse({ ok: false, error: 'Tidak ada provider AI aktif.' });
      return jsonResponse(callAIProvider(chosen, String(body.prompt || '')));
    }

    if (action === 'saveUsers') {
      const headers = ['id', 'name', 'email', 'password', 'institution', 'role', 'plan', 'status', 'allowedCategories', 'expiresAt', 'createdAt'];
      const sheet = getOrCreateSheet(ss, SHEET_NAMES.USERS, headers);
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
        ];
      });
      replaceSheetRows(sheet, headers, rows);
      return jsonResponse({ ok: true, count: rows.length });
    }

    if (action === 'saveAIProviders') {
      const headers = ['id', 'name', 'model', 'apiKey', 'baseUrl', 'isActive'];
      const sheet = getOrCreateSheet(ss, SHEET_NAMES.AI_PROVIDERS, headers);
      const providers = body.aiProviders || [];
      const rows = providers.map(function (p) {
        return [p.id || '', p.name || '', p.model || '', p.apiKey || '', p.baseUrl || '', Boolean(p.isActive)];
      });
      replaceSheetRows(sheet, headers, rows);
      return jsonResponse({ ok: true, count: rows.length });
    }

    if (action === 'saveSettings') {
      const headers = ['key', 'value'];
      const sheet = getOrCreateSheet(ss, SHEET_NAMES.SETTINGS, headers);
      const s = body.settings || {};
      const rows = Object.keys(s).map(function (k) {
        return [k, s[k] === undefined || s[k] === null ? '' : String(s[k])];
      });
      replaceSheetRows(sheet, headers, rows);
      return jsonResponse({ ok: true, count: rows.length });
    }

    if (action === 'backupDocToDrive') {
      const doc = body.doc || {};
      const folder = DRIVE_FOLDER_ID
        ? DriveApp.getFolderById(DRIVE_FOLDER_ID)
        : DriveApp.getRootFolder();
      const safeName = (doc.title || 'dokumen-dosen-ai').replace(/[^a-zA-Z0-9\s_-]/g, '') + '.html';
      const file = folder.createFile(safeName, doc.htmlContent || '', MimeType.HTML);

      const headers = ['id', 'toolId', 'toolName', 'category', 'title', 'subtitle', 'promptSummary', 'driveFileId', 'createdAt', 'updatedAt'];
      const sheet = getOrCreateSheet(ss, SHEET_NAMES.DOCS, headers);
      sheet.appendRow([
        doc.id || '',
        doc.toolId || '',
        doc.toolName || '',
        doc.category || '',
        doc.title || '',
        doc.subtitle || '',
        doc.promptSummary || '',
        file.getId(),
        doc.createdAt || new Date().toISOString(),
        doc.updatedAt || new Date().toISOString(),
      ]);

      return jsonResponse({
        ok: true,
        fileId: file.getId(),
        fileUrl: file.getUrl(),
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

      if (!target || !message) {
        return jsonResponse({ ok: false, error: 'Nomor WA tujuan dan pesan wajib diisi.' });
      }
      if (!apiToken) {
        return jsonResponse({ ok: false, error: 'Token / API Key WA Bot belum diisi di Admin Panel.' });
      }

      const normTarget = target.indexOf('0') === 0 ? '62' + target.slice(1) : target;
      let res;

      if (provider === 'mpwa') {
        // Jika ada konten dokumen, simpan sementara ke Drive sebagai .doc lalu kirim via /send-media
        if (htmlContent) {
          const folder = DRIVE_FOLDER_ID
            ? DriveApp.getFolderById(DRIVE_FOLDER_ID)
            : DriveApp.getRootFolder();
          const safeName = (docTitle.replace(/[^a-zA-Z0-9\s_-]/g, '').trim() || 'dokumen-dosen-ai') + '.doc';
          const docBlob = Utilities.newBlob(
            '\ufeff<html><head><meta charset="utf-8"></head><body>' + htmlContent + '</body></html>',
            'application/msword',
            safeName
          );
          const file = folder.createFile(docBlob);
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
          // Kirim pesan teks biasa jika tidak ada dokumen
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
        '<html><head><meta charset="utf-8"></head><body>' + htmlBody + '</body></html>',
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
