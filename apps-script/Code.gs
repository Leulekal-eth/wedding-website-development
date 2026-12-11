/**
 * Guest registry for the wedding website.
 *
 * Bind this script to the guest spreadsheet, then:
 * 1. Project Settings > Script Properties: add API_SECRET with a random value of 32+ characters.
 * 2. Run setup() once from the editor and approve the permissions prompt.
 * 3. Deploy > New deployment > Web app. Execute as: Me. Who has access: Anyone.
 *    Copy the web app URL into GOOGLE_APPS_SCRIPT_URL and the same API_SECRET value
 *    into GOOGLE_APPS_SCRIPT_SECRET. Redeploy after every code change.
 */

const SHEETS = {
  invitations: {
    name: 'Invitations',
    headers: ['id', 'token_hash', 'created_at', 'used_at', 'revoked_at'],
  },
  householdReplies: {
    name: 'Household_RSVPs',
    headers: ['id', 'invitation_id', 'guest_name', 'response', 'guest_count', 'decline_reason', 'created_at'],
  },
  publicSubmissions: {
    name: 'Public_RSVPs',
    headers: ['id', 'token_hash', 'response', 'decline_reason', 'created_at'],
  },
  publicAttendees: {
    name: 'Public_Attendees',
    headers: ['id', 'submission_id', 'guest_name', 'created_at'],
  },
};

const KNOWN_ERRORS = ['invitation_unavailable', 'duplicate', 'invalid_input'];
const TOKEN_HASH_PATTERN = /^[0-9a-f]{64}$/;
const ADMIN_INVITATION_LIMIT = 250;
const ADMIN_SUBMISSION_LIMIT = 500;

/**
 * Creates any missing sheets and initializes header rows.
 */
function setup() {
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  Object.keys(SHEETS).forEach((key) => {
    const { name, headers } = SHEETS[key];
    const sheet = spreadsheet.getSheetByName(name) || spreadsheet.insertSheet(name);
    if (sheet.getLastRow() === 0) {
      sheet.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight('bold');
      sheet.setFrozenRows(1);
    }
  });
}

/**
 * Handles incoming POST requests from the Vercel backend.
 *
 * @param {GoogleAppsScript.Events.DoPost} event
 * @returns {GoogleAppsScript.Content.TextOutput}
 */
function doPost(event) {
  const lock = LockService.getScriptLock();
  try {
    if (!event || !event.postData || typeof event.postData.contents !== 'string') {
      return respond({ ok: false, error: 'invalid_input' });
    }

    let request;
    try {
      request = JSON.parse(event.postData.contents);
    } catch (parseError) {
      return respond({ ok: false, error: 'invalid_input' });
    }

    if (!request || typeof request !== 'object' || Array.isArray(request)) {
      return respond({ ok: false, error: 'invalid_input' });
    }

    if (!isAuthorized(request.secret)) return respond({ ok: false, error: 'unauthorized' });

    lock.waitLock(15000);
    return respond({ ok: true, data: dispatch(request) });
  } catch (error) {
    const isKnown = KNOWN_ERRORS.indexOf(error.message) !== -1;
    if (!isKnown) console.error('doPost unexpected error:', error);
    const code = isKnown ? error.message : 'unavailable';
    return respond({ ok: false, error: code });
  } finally {
    if (lock.hasLock()) lock.releaseLock();
  }
}

/**
 * Lets a browser visit to the web app URL confirm that the deployment is live.
 *
 * @returns {GoogleAppsScript.Content.TextOutput}
 */
function doGet() {
  return respond({ ok: true, service: 'wedding-guest-registry' });
}

function dispatch(request) {
  switch (request.action) {
    case 'getInvitation':
      return findInvitationByHash(request.tokenHash);
    case 'createInvitation':
      return createInvitation(request.tokenHash);
    case 'revokeInvitation':
      return revokeInvitation(request.id);
    case 'submitHouseholdRsvp':
      return submitHouseholdRsvp(request);
    case 'getPublicSubmission':
      return findPublicSubmissionByHash(request.tokenHash);
    case 'submitPublicRsvp':
      return submitPublicRsvp(request);
    case 'listGuestData':
      return listGuestData();
    default:
      throw new Error('invalid_input');
  }
}

function findInvitationByHash(tokenHash) {
  assertTokenHash(tokenHash);
  const invitation = readRecords('invitations').find((row) => row.token_hash === tokenHash);
  return invitation ? { id: invitation.id, usedAt: invitation.used_at, revokedAt: invitation.revoked_at } : null;
}

function createInvitation(tokenHash) {
  assertTokenHash(tokenHash);
  const existing = readRecords('invitations').find((row) => row.token_hash === tokenHash);
  if (existing) throw new Error('duplicate');

  const id = Utilities.getUuid();
  appendRecord('invitations', {
    id,
    token_hash: tokenHash,
    created_at: nowIso(),
    used_at: '',
    revoked_at: '',
  });
  return { id };
}

function revokeInvitation(id) {
  if (typeof id !== 'string' || !id.trim()) throw new Error('invalid_input');
  const rowNumber = findRowNumber('invitations', id.trim());
  if (!rowNumber) return null;

  const revokedAt = readRowValue('invitations', rowNumber, 'revoked_at');
  if (revokedAt) return null;

  writeRowValue('invitations', rowNumber, 'revoked_at', nowIso());
  return { id: id.trim() };
}

function submitHouseholdRsvp(request) {
  assertTokenHash(request.tokenHash);

  const guestName = typeof request.guestName === 'string' ? request.guestName.trim() : '';
  if (!guestName || guestName.length > 120) throw new Error('invalid_input');

  const response = request.response;
  let guestCount = '';
  let declineReason = '';

  if (response === 'accept') {
    guestCount = Number(request.guestCount);
    if (!Number.isInteger(guestCount) || guestCount < 1 || guestCount > 2) throw new Error('invalid_input');
  } else if (response === 'decline') {
    declineReason = typeof request.declineReason === 'string' ? request.declineReason.trim() : '';
    if (!declineReason || declineReason.length > 1000) throw new Error('invalid_input');
  } else {
    throw new Error('invalid_input');
  }

  const invitationEntry = findRecordWithRow('invitations', 'token_hash', request.tokenHash);
  if (!invitationEntry || invitationEntry.record.revoked_at || invitationEntry.record.used_at) {
    throw new Error('invitation_unavailable');
  }

  const timestamp = nowIso();
  appendRecord('householdReplies', {
    id: Utilities.getUuid(),
    invitation_id: invitationEntry.record.id,
    guest_name: guestName,
    response,
    guest_count: guestCount,
    decline_reason: declineReason,
    created_at: timestamp,
  });

  writeRowValue('invitations', invitationEntry.rowNumber, 'used_at', timestamp);
  return { id: invitationEntry.record.id };
}

function findPublicSubmissionByHash(tokenHash) {
  assertTokenHash(tokenHash);
  const submission = readRecords('publicSubmissions').find((row) => row.token_hash === tokenHash);
  return submission ? { id: submission.id } : null;
}

function submitPublicRsvp(request) {
  assertTokenHash(request.tokenHash);
  if (findPublicSubmissionByHash(request.tokenHash)) throw new Error('duplicate');

  const guestNames = Array.isArray(request.guestNames)
    ? request.guestNames.map((name) => (typeof name === 'string' ? name.trim() : ''))
    : [];

  if (guestNames.length < 1 || guestNames.length > 2 || guestNames.some((name) => !name || name.length > 120)) {
    throw new Error('invalid_input');
  }

  const response = request.response;
  const declineReason = typeof request.declineReason === 'string' ? request.declineReason.trim() : '';

  if (response !== 'accept' && response !== 'decline') throw new Error('invalid_input');
  if (response === 'decline' && (!declineReason || declineReason.length > 1000)) throw new Error('invalid_input');

  const id = Utilities.getUuid();
  const timestamp = nowIso();

  appendRecord('publicSubmissions', {
    id,
    token_hash: request.tokenHash,
    response,
    decline_reason: response === 'decline' ? declineReason : '',
    created_at: timestamp,
  });

  if (response === 'accept') {
    appendRecords(
      'publicAttendees',
      guestNames.map((guestName) => ({
        id: Utilities.getUuid(),
        submission_id: id,
        guest_name: guestName,
        created_at: timestamp,
      })),
    );
  }

  return { id };
}

function listGuestData() {
  const repliesByInvitation = groupBy(readRecords('householdReplies'), 'invitation_id');
  const attendeesBySubmission = groupBy(readRecords('publicAttendees'), 'submission_id');

  const invitations = sortNewestFirst(readRecords('invitations'))
    .slice(0, ADMIN_INVITATION_LIMIT)
    .map((invitation) => {
      const replies = repliesByInvitation.get(invitation.id) || [];
      return {
        id: invitation.id,
        created_at: invitation.created_at,
        used_at: invitation.used_at,
        revoked_at: invitation.revoked_at,
        wedding_rsvps: replies.map((reply) => ({
          id: reply.id,
          guest_name: reply.guest_name,
          response: reply.response,
          guest_count: reply.guest_count,
          decline_reason: reply.decline_reason,
          created_at: reply.created_at,
        })),
      };
    });

  const publicSubmissions = sortNewestFirst(readRecords('publicSubmissions'))
    .slice(0, ADMIN_SUBMISSION_LIMIT)
    .map((submission) => {
      const attendees = attendeesBySubmission.get(submission.id) || [];
      return {
        id: submission.id,
        response: submission.response,
        decline_reason: submission.decline_reason,
        created_at: submission.created_at,
        wedding_public_rsvp_attendees: attendees.map((attendee) => ({
          guest_name: attendee.guest_name,
        })),
      };
    });

  return { invitations, publicSubmissions };
}

function groupBy(records, key) {
  const map = new Map();
  for (let i = 0; i < records.length; i++) {
    const record = records[i];
    const groupKey = record[key];
    if (!groupKey) continue;
    if (!map.has(groupKey)) map.set(groupKey, []);
    map.get(groupKey).push(record);
  }
  return map;
}

function sortNewestFirst(records) {
  return records.sort((a, b) => {
    const aTime = a.created_at ? String(a.created_at) : '';
    const bTime = b.created_at ? String(b.created_at) : '';
    if (bTime > aTime) return 1;
    if (bTime < aTime) return -1;
    return 0;
  });
}

function getSheet(key) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEETS[key].name);
  if (!sheet) throw new Error('unavailable');
  return sheet;
}

function readRecords(key) {
  const values = getSheet(key).getDataRange().getValues();
  if (values.length < 2) return [];

  const headers = values[0];
  const idIndex = headers.indexOf('id');
  const keyCol = idIndex !== -1 ? idIndex : 0;

  return values
    .slice(1)
    .filter((row) => row[keyCol] !== '')
    .map((row) => {
      const record = {};
      headers.forEach((header, index) => {
        record[header] = readCell(row[index]);
      });
      return record;
    });
}

function findRecordWithRow(key, matchHeader, matchValue) {
  const values = getSheet(key).getDataRange().getValues();
  if (values.length < 2) return null;

  const headers = values[0];
  const matchIndex = headers.indexOf(matchHeader);
  if (matchIndex === -1) return null;

  for (let rowIndex = 1; rowIndex < values.length; rowIndex++) {
    const row = values[rowIndex];
    if (readCell(row[matchIndex]) === matchValue) {
      const record = {};
      headers.forEach((header, index) => {
        record[header] = readCell(row[index]);
      });
      return { record, rowNumber: rowIndex + 1 };
    }
  }
  return null;
}

function appendRecord(key, record) {
  appendRecords(key, [record]);
}

function appendRecords(key, records) {
  if (!records || records.length === 0) return;
  const sheet = getSheet(key);
  const headers = SHEETS[key].headers;
  const rows = records.map((record) => headers.map((header) => safeCell(record[header] ?? '')));
  const startRow = sheet.getLastRow() + 1;
  sheet.getRange(startRow, 1, rows.length, headers.length).setValues(rows);
}

function findRowNumber(key, id) {
  const values = getSheet(key).getDataRange().getValues();
  if (values.length < 2) return null;

  const idColumn = values[0].indexOf('id');
  if (idColumn === -1) return null;

  for (let rowIndex = 1; rowIndex < values.length; rowIndex++) {
    if (values[rowIndex][idColumn] === id) return rowIndex + 1;
  }
  return null;
}

function readRowValue(key, rowNumber, header) {
  const sheet = getSheet(key);
  const column = SHEETS[key].headers.indexOf(header) + 1;
  if (column < 1) throw new Error('unavailable');
  return readCell(sheet.getRange(rowNumber, column).getValue());
}

function writeRowValue(key, rowNumber, header, value) {
  const column = SHEETS[key].headers.indexOf(header) + 1;
  if (column < 1) throw new Error('unavailable');
  getSheet(key).getRange(rowNumber, column).setValue(safeCell(value));
}

function readCell(value) {
  if (value instanceof Date) return value.toISOString();
  if (value === '') return null;
  return value;
}

/** Stops spreadsheet formula injection from guest-supplied text, including leading whitespace/tabs. */
function safeCell(value) {
  if (typeof value === 'string' && (/^\s*[=+\-@]/.test(value) || /^[\t\r\n]/.test(value))) {
    return "'" + value;
  }
  return value;
}

function assertTokenHash(tokenHash) {
  if (typeof tokenHash !== 'string' || !TOKEN_HASH_PATTERN.test(tokenHash)) throw new Error('invalid_input');
}

function isAuthorized(secret) {
  const expected = PropertiesService.getScriptProperties().getProperty('API_SECRET');
  if (typeof secret !== 'string' || typeof expected !== 'string' || expected.length < 32) return false;
  if (secret.length !== expected.length) return false;

  let difference = 0;
  for (let index = 0; index < secret.length; index++) {
    difference |= secret.charCodeAt(index) ^ expected.charCodeAt(index);
  }
  return difference === 0;
}

function nowIso() {
  return new Date().toISOString();
}

function respond(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(ContentService.MimeType.JSON);
}
