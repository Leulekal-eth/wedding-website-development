/**
 * Guest registry for the wedding website.
 *
 * Bind this script to the guest spreadsheet (Extensions > Apps Script), then:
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

function doPost(event) {
  const lock = LockService.getScriptLock();
  try {
    const request = JSON.parse(event.postData.contents);
    if (!isAuthorized(request.secret)) return respond({ ok: false, error: 'unauthorized' });
    lock.waitLock(15000);
    return respond({ ok: true, data: dispatch(request) });
  } catch (error) {
    const code = KNOWN_ERRORS.indexOf(error.message) !== -1 ? error.message : 'unavailable';
    return respond({ ok: false, error: code });
  } finally {
    if (lock.hasLock()) lock.releaseLock();
  }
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
  const rowNumber = findRowNumber('invitations', id);
  if (!rowNumber) return null;
  const revokedAt = readRowValue('invitations', rowNumber, 'revoked_at');
  if (revokedAt) return null;
  writeRowValue('invitations', rowNumber, 'revoked_at', nowIso());
  return { id };
}

function submitHouseholdRsvp(request) {
  assertTokenHash(request.tokenHash);
  const invitation = readRecords('invitations').find((row) => row.token_hash === request.tokenHash);
  if (!invitation || invitation.revoked_at || invitation.used_at) throw new Error('invitation_unavailable');

  const guestName = String(request.guestName || '').trim();
  if (!guestName || guestName.length > 120) throw new Error('invalid_input');

  const response = request.response;
  let guestCount = '';
  let declineReason = '';
  if (response === 'accept') {
    guestCount = Number(request.guestCount);
    if (!Number.isInteger(guestCount) || guestCount < 1 || guestCount > 2) throw new Error('invalid_input');
  } else if (response === 'decline') {
    declineReason = String(request.declineReason || '').trim();
    if (!declineReason || declineReason.length > 1000) throw new Error('invalid_input');
  } else {
    throw new Error('invalid_input');
  }

  const timestamp = nowIso();
  appendRecord('householdReplies', {
    id: Utilities.getUuid(),
    invitation_id: invitation.id,
    guest_name: guestName,
    response,
    guest_count: guestCount,
    decline_reason: declineReason,
    created_at: timestamp,
  });
  writeRowValue('invitations', findRowNumber('invitations', invitation.id), 'used_at', timestamp);
  return { id: invitation.id };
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
    ? request.guestNames.map((name) => String(name || '').trim())
    : [];
  if (guestNames.length < 1 || guestNames.length > 2 || guestNames.some((name) => !name || name.length > 120)) {
    throw new Error('invalid_input');
  }

  const response = request.response;
  const declineReason = String(request.declineReason || '').trim();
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
  guestNames.forEach((guestName) => {
    appendRecord('publicAttendees', {
      id: Utilities.getUuid(),
      submission_id: id,
      guest_name: guestName,
      created_at: timestamp,
    });
  });
  return { id };
}

function listGuestData() {
  const replies = readRecords('householdReplies');
  const attendees = readRecords('publicAttendees');

  const invitations = sortNewestFirst(readRecords('invitations'))
    .slice(0, ADMIN_INVITATION_LIMIT)
    .map((invitation) => ({
      id: invitation.id,
      created_at: invitation.created_at,
      used_at: invitation.used_at,
      revoked_at: invitation.revoked_at,
      wedding_rsvps: replies
        .filter((reply) => reply.invitation_id === invitation.id)
        .map((reply) => ({
          id: reply.id,
          guest_name: reply.guest_name,
          response: reply.response,
          guest_count: reply.guest_count,
          decline_reason: reply.decline_reason,
          created_at: reply.created_at,
        })),
    }));

  const publicSubmissions = sortNewestFirst(readRecords('publicSubmissions'))
    .slice(0, ADMIN_SUBMISSION_LIMIT)
    .map((submission) => ({
      id: submission.id,
      response: submission.response,
      decline_reason: submission.decline_reason,
      created_at: submission.created_at,
      wedding_public_rsvp_attendees: attendees
        .filter((attendee) => attendee.submission_id === submission.id)
        .map((attendee) => ({ guest_name: attendee.guest_name })),
    }));

  return { invitations, publicSubmissions };
}

function sortNewestFirst(records) {
  return records.sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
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
  return values
    .slice(1)
    .filter((row) => row[0] !== '')
    .map((row) => {
      const record = {};
      headers.forEach((header, index) => {
        record[header] = readCell(row[index]);
      });
      return record;
    });
}

function appendRecord(key, record) {
  const row = SHEETS[key].headers.map((header) => safeCell(record[header] ?? ''));
  getSheet(key).appendRow(row);
}

function findRowNumber(key, id) {
  const values = getSheet(key).getDataRange().getValues();
  const idColumn = values[0].indexOf('id');
  for (let rowIndex = 1; rowIndex < values.length; rowIndex++) {
    if (values[rowIndex][idColumn] === id) return rowIndex + 1;
  }
  return null;
}

function readRowValue(key, rowNumber, header) {
  const sheet = getSheet(key);
  const column = SHEETS[key].headers.indexOf(header) + 1;
  return readCell(sheet.getRange(rowNumber, column).getValue());
}

function writeRowValue(key, rowNumber, header, value) {
  const column = SHEETS[key].headers.indexOf(header) + 1;
  getSheet(key).getRange(rowNumber, column).setValue(safeCell(value));
}

function readCell(value) {
  if (value instanceof Date) return value.toISOString();
  if (value === '') return null;
  return value;
}

/** Stops spreadsheet formula injection from guest-supplied text. */
function safeCell(value) {
  if (typeof value === 'string' && /^[=+\-@]/.test(value)) return "'" + value;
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
