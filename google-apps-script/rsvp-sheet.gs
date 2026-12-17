/**
 * Wedding RSVP -> Google Sheets Web App Endpoint
 * For: Atif Zafar & Family Wedding Invitation (07 & 09 January 2027)
 *
 * SETUP (2 minutes):
 * 1. Open Google Sheets and create a new spreadsheet (e.g., "Wedding RSVPs 2027").
 * 2. Click Extensions -> Apps Script, delete any default code, and paste this script.
 * 3. Save (Ctrl+S), then click Deploy -> New deployment -> Select type: Web app.
 * 4. Set "Execute as": Me, and "Who has access": Anyone. Click Deploy and authorize.
 * 5. Copy the Web App URL (ending in /exec) and paste it into js/main.js inside
 *    RSVP_CONFIG.googleSheetEndpoint.
 */

const SHEET_NAME = 'RSVPs';
const HEADERS = [
  'Timestamp',
  'Full Name',
  'Mobile Number',
  'Attending',
  'Guests',
  'Message'
];

function getOrCreateSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
  }

  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    const headerRange = sheet.getRange(1, 1, 1, HEADERS.length);
    headerRange.setFontWeight('bold');
    headerRange.setBackground('#420612');
    headerRange.setFontColor('#FAF5EC');
    sheet.setFrozenRows(1);
  }

  return sheet;
}

function jsonResponse_(payload) {
  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}

function doGet() {
  return jsonResponse_({
    status: 'ok',
    service: 'Wedding RSVP Webhook Ready'
  });
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
    const raw = (e && e.postData && e.postData.contents) ? e.postData.contents : '{}';
    const data = JSON.parse(raw);

    const name = String(data.name || '').trim();
    const phone = String(data.phone || '').trim();
    const attending = String(data.attending || '').trim();
    const guests = String(data.guests || '1').trim();
    const message = String(data.message || '').trim();
    const submittedAt = String(data.submittedAt || new Date().toISOString());

    if (!name || !phone || !attending) {
      return jsonResponse_({
        status: 'error',
        error: 'Missing required RSVP fields.'
      });
    }

    const sheet = getOrCreateSheet_();
    sheet.appendRow([
      submittedAt,
      name,
      phone,
      attending,
      guests,
      message
    ]);

    return jsonResponse_({
      status: 'success',
      savedAt: submittedAt
    });
  } catch (err) {
    return jsonResponse_({
      status: 'error',
      error: err && err.message ? err.message : 'Unable to save RSVP.'
    });
  } finally {
    lock.releaseLock();
  }
}
