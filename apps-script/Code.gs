/**
 * Guest registry for the wedding website.
 *
 * Bind this script to the guest spreadsheet (Extensions > Apps Script from inside the Sheet), then:
 * 1. Project Settings > "Show appsscript.json" ON, and make sure "runtimeVersion": "V8".
 * 2. Project Settings > Script Properties: add API_SECRET with a random value of 32+ characters.
 * 3. Run setup() once from the editor and approve the Sheets and Drive permissions. This creates the tabs and private photo folder.
 * 4. Deploy > New deployment > Web app. Execute as: Me. Who has access: Anyone.
 *    Copy the web app URL (ending in /exec) into GOOGLE_APPS_SCRIPT_URL and the same
 *    API_SECRET value into GOOGLE_APPS_SCRIPT_SECRET.
 * 5. After every code change, deploy a new version: Deploy > Manage deployments > Edit > New version > Deploy.
 *    Editing the code alone does NOT change what the /exec URL runs.
 * 6. In Google Cloud OAuth settings, add your site URL plus /api/auth/callback/google as an authorized redirect URI.
 *    Google sign-in is allowlisted by GOOGLE_ADMIN_EMAIL.
 *
 * Health check: open the /exec URL in a browser. It returns JSON such as
 *   { "ok": true, "version": "...", "secretConfigured": true, "sheets": { ... } }
 * If you see an HTML Google sign-in or error page instead, check the deployment access settings.
 */

const SCRIPT_VERSION = '2026-12-11.1';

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
  uploads: {
    name: 'Wedding_Uploads',
    headers: ['id', 'owner_type', 'owner_id', 'drive_file_id', 'original_name', 'mime_type', 'byte_size', 'status', 'created_at', 'admin_email'],
  },
};

const KNOWN_ERRORS = ['invitation_unavailable', 'duplicate', 'invalid_input', 'unauthorized', 'busy', 'upload_limit_reached', 'upload_not_found'];
const WRITE_ACTIONS = ['createInvitation', 'revokeInvitation', 'submitHouseholdRsvp', 'submitPublicRsvp', 'reserveWeddingUpload', 'uploadWeddingChunk', 'finalizeWeddingUpload', 'cancelWeddingUpload'];
const PHOTO_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'];
const MAX_UPLOAD_BYTES = 40 * 1024 * 1024;
const MAX_PHOTOS_PER_OWNER = 3;
const UPLOAD_CHUNK_BYTES = 2 * 1024 * 1024;
const TOKEN_HASH_PATTERN = /^[0-9a-f]{64}$/;
const ADMIN_INVITATION_LIMIT = 250;
const ADMIN_SUBMISSION_LIMIT = 500;
const LOCK_TIMEOUT_MS = 20000;

/**
 * Creates any missing sheets and initializes header rows. Safe to run repeatedly.
 */
function setup() {
  Object.keys(SHEETS).forEach((key) => ensureSheet(key));
  const properties = PropertiesService.getScriptProperties();
  if (!properties.getProperty('DRIVE_FOLDER_ID')) {
    const folder = DriveApp.createFolder('Wedding memories');
    properties.setProperty('DRIVE_FOLDER_ID', folder.getId());
  }
  SpreadsheetApp.flush();
  console.log(JSON.stringify(healthReport()));
}

/**
 * Read-only health check. Reveals no guest data, only whether the deployment is wired correctly.
 *
 * @param {GoogleAppsScript.Events.DoGet} event
 * @returns {GoogleAppsScript.Content.TextOutput}
 */
function doGet(event) {
  try {
    return respond(healthReport());
  } catch (error) {
    console.error('doGet unexpected error:', error && error.stack ? error.stack : error);
    return respond({ ok: false, error: 'unavailable', version: SCRIPT_VERSION, detail: String(error && error.message) });
  }
}

/**
 * Handles incoming POST requests from the Next.js server (never directly from browsers).
 * Body: JSON text (Content-Type text/plain) => { action, secret, ...fields }.
 *
 * @param {GoogleAppsScript.Events.DoPost} event
 * @returns {GoogleAppsScript.Content.TextOutput}
 */
function doPost(event) {
  let lock = null;
  let action = '';
  try {
    const raw = event && event.postData && typeof event.postData.contents === 'string' ? event.postData.contents : '';
    if (!raw) return respond({ ok: false, error: 'invalid_input', detail: 'empty_body' });

    let request;
    try {
      request = JSON.parse(raw);
    } catch (parseError) {
      return respond({ ok: false, error: 'invalid_input', detail: 'body_not_json' });
    }

    if (!request || typeof request !== 'object' || Array.isArray(request)) {
      return respond({ ok: false, error: 'invalid_input', detail: 'body_not_object' });
    }

    action = typeof request.action === 'string' ? request.action : '';
    const auth = checkAuthorization(request.secret);
    if (!auth.ok) return respond({ ok: false, error: 'unauthorized', detail: auth.reason });

    if (WRITE_ACTIONS.indexOf(action) !== -1) {
      lock = LockService.getScriptLock();
      if (!lock.tryLock(LOCK_TIMEOUT_MS)) return respond({ ok: false, error: 'busy', detail: 'lock_timeout' });
    }

    const data = dispatch(action, request);

    // Commit pending writes before releasing the lock so the next request (or an immediate re-read) sees them.
    if (lock) SpreadsheetApp.flush();
    return respond({ ok: true, action, data: data === undefined ? null : data });
  } catch (error) {
    const message = error && error.message ? String(error.message) : String(error);
    const isKnown = KNOWN_ERRORS.indexOf(message) !== -1;
    if (!isKnown) console.error('doPost unexpected error (' + action + '):', error && error.stack ? error.stack : error);
    return respond({ ok: false, action, error: isKnown ? message : 'unavailable', detail: isKnown ? undefined : message });
  } finally {
    if (lock && lock.hasLock()) lock.releaseLock();
  }
}

function dispatch(action, request) {
  switch (action) {
    case 'ping':
      return healthReport();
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
    case 'reserveWeddingUpload':
      return reserveWeddingUpload(request);
    case 'uploadWeddingChunk':
      return uploadWeddingChunk(request);
    case 'finalizeWeddingUpload':
      return finalizeWeddingUpload(request);
    case 'cancelWeddingUpload':
      return cancelWeddingUpload(request);
    case 'getWeddingUpload':
      return getWeddingUpload(request.id);
    default:
      throw new Error('invalid_input');
  }
}

function findInvitationByHash(tokenHash) {
  assertTokenHash(tokenHash);
  const entry = findRecordWithRow('invitations', 'token_hash', tokenHash);
  if (!entry) return null;
  return { id: entry.record.id, usedAt: entry.record.used_at, revokedAt: entry.record.revoked_at };
}

function createInvitation(tokenHash) {
  assertTokenHash(tokenHash);
  if (findRecordWithRow('invitations', 'token_hash', tokenHash)) throw new Error('duplicate');

  const record = {
    id: Utilities.getUuid(),
    token_hash: tokenHash,
    created_at: nowIso(),
    used_at: '',
    revoked_at: '',
  };
  appendRecord('invitations', record);
  return { id: record.id, createdAt: record.created_at };
}

function revokeInvitation(id) {
  if (typeof id !== 'string' || !id.trim()) throw new Error('invalid_input');
  const entry = findRecordWithRow('invitations', 'id', id.trim());
  if (!entry || entry.record.revoked_at) return null;

  const revokedAt = nowIso();
  writeRowValue('invitations', entry.rowNumber, 'revoked_at', revokedAt);
  return { id: entry.record.id, revokedAt };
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
  const replyId = Utilities.getUuid();
  appendRecord('householdReplies', {
    id: replyId,
    invitation_id: invitationEntry.record.id,
    guest_name: guestName,
    response,
    guest_count: guestCount,
    decline_reason: declineReason,
    created_at: timestamp,
  });

  writeRowValue('invitations', invitationEntry.rowNumber, 'used_at', timestamp);
  return { id: invitationEntry.record.id, replyId, response, createdAt: timestamp };
}

function findPublicSubmissionByHash(tokenHash) {
  assertTokenHash(tokenHash);
  const entry = findRecordWithRow('publicSubmissions', 'token_hash', tokenHash);
  if (!entry) return null;
  return { id: entry.record.id, response: entry.record.response, createdAt: entry.record.created_at };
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

  appendRecords('publicAttendees', guestNames.map((guestName) => ({
    id: Utilities.getUuid(),
    submission_id: id,
    guest_name: guestName,
    created_at: timestamp,
  })));

  return { id, response, createdAt: timestamp };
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
          guest_count: toNumberOrNull(reply.guest_count),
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

  const uploads = sortNewestFirst(readRecords('uploads'))
    .filter((upload) => upload.status === 'uploaded')
    .slice(0, 250)
    .map((upload) => ({
      id: upload.id,
      original_name: upload.original_name,
      mime_type: upload.mime_type,
      byte_size: Number(upload.byte_size),
      status: upload.status,
      created_at: upload.created_at,
    }));

  return { invitations, publicSubmissions, uploads };
}

function reserveWeddingUpload(request) {
  const id = typeof request.id === 'string' ? request.id : '';
  const ownerType = request.ownerType;
  const ownerId = typeof request.ownerId === 'string' ? request.ownerId : '';
  const fileName = typeof request.fileName === 'string' ? request.fileName.trim().slice(0, 255) : '';
  const mimeType = request.mimeType;
  const byteSize = Number(request.byteSize);
  const adminEmail = typeof request.adminEmail === 'string' ? request.adminEmail.trim().toLowerCase() : '';
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id) ||
      (ownerType !== 'invitation' && ownerType !== 'public_submission') ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(ownerId) ||
      !fileName || !PHOTO_MIME_TYPES.includes(mimeType) || !Number.isInteger(byteSize) || byteSize < 1 || byteSize > MAX_UPLOAD_BYTES ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(adminEmail)) {
    throw new Error('invalid_input');
  }

  const existing = readRecords('uploads').filter((upload) => upload.id === id)[0];
  if (existing) throw new Error('duplicate');
  const activeCount = readRecords('uploads').filter((upload) => {
    if (upload.owner_type !== ownerType || upload.owner_id !== ownerId) return false;
    if (upload.status === 'uploaded') return true;
    return upload.status === 'pending' && Date.now() - new Date(upload.created_at).getTime() < 60 * 60 * 1000;
  }).length;
  if (activeCount >= MAX_PHOTOS_PER_OWNER) throw new Error('upload_limit_reached');

  appendRecord('uploads', {
    id,
    owner_type: ownerType,
    owner_id: ownerId,
    drive_file_id: '',
    original_name: fileName,
    mime_type: mimeType,
    byte_size: byteSize,
    status: 'pending',
    created_at: nowIso(),
    admin_email: adminEmail,
  });
  return { id, chunkSize: UPLOAD_CHUNK_BYTES };
}

function uploadWeddingChunk(request) {
  const upload = findOwnedUpload(request);
  if (upload.status !== 'pending') throw new Error('upload_not_found');
  const chunkIndex = Number(request.chunkIndex);
  const expectedChunks = Math.ceil(Number(upload.byte_size) / UPLOAD_CHUNK_BYTES);
  const encoded = typeof request.chunkBase64 === 'string' ? request.chunkBase64 : '';
  if (!Number.isInteger(chunkIndex) || chunkIndex < 0 || chunkIndex >= expectedChunks ||
      !encoded || encoded.length > Math.ceil(UPLOAD_CHUNK_BYTES * 4 / 3) + 8 || !/^[A-Za-z0-9+/]*={0,2}$/.test(encoded)) {
    throw new Error('invalid_input');
  }

  let bytes;
  try {
    bytes = Utilities.base64Decode(encoded);
  } catch (error) {
    throw new Error('invalid_input');
  }
  const expectedSize = Math.min(UPLOAD_CHUNK_BYTES, Number(upload.byte_size) - chunkIndex * UPLOAD_CHUNK_BYTES);
  if (bytes.length !== expectedSize) throw new Error('invalid_input');

  const folder = getWeddingDriveFolder();
  const chunkName = `${upload.id}.chunk.${chunkIndex}`;
  trashNamedFiles(folder, chunkName);
  folder.createFile(Utilities.newBlob(bytes, 'application/octet-stream', chunkName));
  return { ok: true };
}

function finalizeWeddingUpload(request) {
  const uploadEntry = findOwnedUploadEntry(request);
  const upload = uploadEntry.record;
  if (upload.status === 'uploaded' && upload.drive_file_id) return { id: upload.id, driveFileId: upload.drive_file_id };
  if (upload.status !== 'pending') throw new Error('upload_not_found');

  const expectedChunks = Math.ceil(Number(upload.byte_size) / UPLOAD_CHUNK_BYTES);
  if (Number(request.chunkCount) !== expectedChunks) throw new Error('invalid_input');
  const folder = getWeddingDriveFolder();
  const bytes = new Array(Number(upload.byte_size));
  let offset = 0;

  for (let index = 0; index < expectedChunks; index++) {
    const files = folder.getFilesByName(`${upload.id}.chunk.${index}`);
    if (!files.hasNext()) throw new Error('upload_not_found');
    const part = files.next().getBlob().getBytes();
    const expectedSize = Math.min(UPLOAD_CHUNK_BYTES, Number(upload.byte_size) - offset);
    if (part.length !== expectedSize) throw new Error('invalid_input');
    for (let byteIndex = 0; byteIndex < part.length; byteIndex++) bytes[offset + byteIndex] = part[byteIndex];
    offset += part.length;
  }

  if (!hasExpectedImageSignature(bytes, upload.mime_type)) throw new Error('invalid_input');

  let driveFile;
  try {
    driveFile = folder.createFile(Utilities.newBlob(bytes, upload.mime_type, upload.original_name));
    const scriptOwnerEmail = Session.getEffectiveUser().getEmail().trim().toLowerCase();
    if (upload.admin_email !== scriptOwnerEmail) driveFile.addViewer(upload.admin_email);
  } catch (error) {
    if (driveFile) driveFile.setTrashed(true);
    throw new Error('unavailable');
  }

  writeRowValue('uploads', uploadEntry.rowNumber, 'drive_file_id', driveFile.getId());
  writeRowValue('uploads', uploadEntry.rowNumber, 'status', 'uploaded');
  deleteUploadChunks(folder, upload.id, expectedChunks);
  return { id: upload.id, driveFileId: driveFile.getId() };
}

function cancelWeddingUpload(request) {
  const uploadEntry = findOwnedUploadEntry(request);
  if (uploadEntry.record.status === 'pending') {
    writeRowValue('uploads', uploadEntry.rowNumber, 'status', 'canceled');
    const expectedChunks = Math.ceil(Number(uploadEntry.record.byte_size) / UPLOAD_CHUNK_BYTES);
    deleteUploadChunks(getWeddingDriveFolder(), uploadEntry.record.id, expectedChunks);
  }
  return { ok: true };
}

function getWeddingUpload(id) {
  if (typeof id !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) {
    throw new Error('upload_not_found');
  }
  const entry = findRecordWithRow('uploads', 'id', id);
  if (!entry || entry.record.status !== 'uploaded' || !entry.record.drive_file_id) return null;
  return { id, driveFileId: entry.record.drive_file_id };
}

function findOwnedUpload(request) {
  return findOwnedUploadEntry(request).record;
}

function findOwnedUploadEntry(request) {
  const uploadId = typeof request.uploadId === 'string' ? request.uploadId : '';
  const ownerType = request.ownerType;
  const ownerId = typeof request.ownerId === 'string' ? request.ownerId : '';
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(uploadId) ||
      (ownerType !== 'invitation' && ownerType !== 'public_submission') ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(ownerId)) {
    throw new Error('upload_not_found');
  }
  const entry = findRecordWithRow('uploads', 'id', uploadId);
  if (!entry || entry.record.owner_type !== ownerType || entry.record.owner_id !== ownerId) throw new Error('upload_not_found');
  return entry;
}

function getWeddingDriveFolder() {
  const folderId = PropertiesService.getScriptProperties().getProperty('DRIVE_FOLDER_ID');
  if (!folderId) throw new Error('unavailable');
  try {
    return DriveApp.getFolderById(folderId);
  } catch (error) {
    throw new Error('unavailable');
  }
}

function trashNamedFiles(folder, name) {
  const files = folder.getFilesByName(name);
  while (files.hasNext()) files.next().setTrashed(true);
}

function deleteUploadChunks(folder, uploadId, chunkCount) {
  for (let index = 0; index < chunkCount; index++) {
    trashNamedFiles(folder, `${uploadId}.chunk.${index}`);
  }
}

function hasExpectedImageSignature(bytes, mimeType) {
  const byte = (index) => Number(bytes[index]) & 255;
  if (mimeType === 'image/jpeg') return byte(0) === 255 && byte(1) === 216 && byte(2) === 255;
  if (mimeType === 'image/png') return [137, 80, 78, 71, 13, 10, 26, 10].every((value, index) => byte(index) === value);
  if (mimeType === 'image/webp') return String.fromCharCode(...bytes.slice(0, 4)) === 'RIFF' && String.fromCharCode(...bytes.slice(8, 12)) === 'WEBP';
  if (mimeType === 'image/heic' || mimeType === 'image/heif') {
    const brand = String.fromCharCode(...bytes.slice(8, 12));
    return String.fromCharCode(...bytes.slice(4, 8)) === 'ftyp' && ['heic', 'heix', 'hevc', 'heif', 'heis', 'heim', 'hevs', 'mif1', 'msf1'].includes(brand);
  }
  return false;
}

function healthReport() {
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  const sheets = {};
  let allOk = Boolean(spreadsheet);

  Object.keys(SHEETS).forEach((key) => {
    const { name, headers } = SHEETS[key];
    const sheet = spreadsheet ? spreadsheet.getSheetByName(name) : null;
    if (!sheet) {
      sheets[name] = { exists: false };
      allOk = false;
      return;
    }
    const actual = readHeaderRow(sheet);
    const missing = headers.filter((header) => actual.indexOf(header) === -1);
    if (missing.length) allOk = false;
    sheets[name] = { exists: true, rows: Math.max(sheet.getLastRow() - 1, 0), missingHeaders: missing };
  });

  const secret = PropertiesService.getScriptProperties().getProperty('API_SECRET');
  const secretConfigured = typeof secret === 'string' && secret.trim().length >= 32;

  return {
    ok: allOk && secretConfigured,
    version: SCRIPT_VERSION,
    boundToSpreadsheet: Boolean(spreadsheet),
    secretConfigured,
    sheets,
  };
}

/* ---------------------------------------------------------------- sheet helpers */

function getSpreadsheet() {
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  // Null when the script is standalone instead of bound to the guest spreadsheet.
  if (!spreadsheet) throw new Error('script_not_bound_to_spreadsheet');
  return spreadsheet;
}

/** Returns the sheet, creating it (with headers) or appending any missing header columns if needed. */
function ensureSheet(key) {
  const { name, headers } = SHEETS[key];
  const spreadsheet = getSpreadsheet();
  let sheet = spreadsheet.getSheetByName(name);
  if (!sheet) sheet = spreadsheet.insertSheet(name);

  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight('bold');
    sheet.setFrozenRows(1);
    return sheet;
  }

  const actual = readHeaderRow(sheet);
  const missing = headers.filter((header) => actual.indexOf(header) === -1);
  if (missing.length) {
    const startColumn = lastHeaderColumn(actual) + 1;
    sheet.getRange(1, startColumn, 1, missing.length).setValues([missing]).setFontWeight('bold');
  }
  return sheet;
}

function getSheet(key) {
  const sheet = getSpreadsheet().getSheetByName(SHEETS[key].name);
  return sheet || ensureSheet(key);
}

function readHeaderRow(sheet) {
  const lastColumn = sheet.getLastColumn();
  if (lastColumn < 1 || sheet.getLastRow() < 1) return [];
  return sheet.getRange(1, 1, 1, lastColumn).getValues()[0].map((header) => String(header).trim());
}

function lastHeaderColumn(headers) {
  for (let index = headers.length - 1; index >= 0; index--) {
    if (headers[index] !== '') return index + 1;
  }
  return 0;
}

/** Header name -> 1-based column number, based on the sheet's real header row (column order may differ). */
function columnMap(key, sheet) {
  const actual = readHeaderRow(sheet);
  const map = {};
  SHEETS[key].headers.forEach((header) => {
    const index = actual.indexOf(header);
    if (index === -1) throw new Error('missing_header:' + SHEETS[key].name + '.' + header);
    map[header] = index + 1;
  });
  return map;
}

function readRecords(key) {
  const sheet = getSheet(key);
  const values = sheet.getDataRange().getValues();
  if (values.length < 2) return [];

  const columns = columnMap(key, sheet);
  const idIndex = columns.id - 1;

  return values
    .slice(1)
    .filter((row) => row[idIndex] !== '' && row[idIndex] !== null)
    .map((row) => rowToRecord(key, columns, row));
}

function findRecordWithRow(key, matchHeader, matchValue) {
  const sheet = getSheet(key);
  const values = sheet.getDataRange().getValues();
  if (values.length < 2) return null;

  const columns = columnMap(key, sheet);
  const matchIndex = columns[matchHeader] - 1;

  for (let rowIndex = 1; rowIndex < values.length; rowIndex++) {
    const row = values[rowIndex];
    const cell = readCell(row[matchIndex]);
    if (cell !== null && String(cell) === String(matchValue)) {
      return { record: rowToRecord(key, columns, row), rowNumber: rowIndex + 1 };
    }
  }
  return null;
}

function rowToRecord(key, columns, row) {
  const record = {};
  SHEETS[key].headers.forEach((header) => {
    record[header] = readCell(row[columns[header] - 1]);
  });
  return record;
}

function appendRecord(key, record) {
  appendRecords(key, [record]);
}

function appendRecords(key, records) {
  if (!records || records.length === 0) return;
  const sheet = getSheet(key);
  const columns = columnMap(key, sheet);
  const width = Math.max(sheet.getLastColumn(), SHEETS[key].headers.length);

  const rows = records.map((record) => {
    const row = new Array(width).fill('');
    SHEETS[key].headers.forEach((header) => {
      const value = record[header];
      row[columns[header] - 1] = safeCell(value === undefined || value === null ? '' : value);
    });
    return row;
  });

  const startRow = sheet.getLastRow() + 1;
  const range = sheet.getRange(startRow, 1, rows.length, width);
  // Plain-text format keeps token hashes, ids and ISO timestamps byte-for-byte (no auto number/date conversion).
  range.setNumberFormat('@');
  range.setValues(rows);
}

function writeRowValue(key, rowNumber, header, value) {
  const sheet = getSheet(key);
  const column = columnMap(key, sheet)[header];
  const cell = sheet.getRange(rowNumber, column);
  cell.setNumberFormat('@');
  cell.setValue(safeCell(value));
}

function readCell(value) {
  if (value instanceof Date) return value.toISOString();
  if (value === '' || value === null || value === undefined) return null;
  return value;
}

function toNumberOrNull(value) {
  if (value === null || value === '') return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

/** Stops spreadsheet formula injection from guest-supplied text, including leading whitespace/tabs. */
function safeCell(value) {
  if (typeof value === 'string' && (/^\s*[=+\-@]/.test(value) || /^[\t\r\n]/.test(value))) {
    return "'" + value;
  }
  return value;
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

function assertTokenHash(tokenHash) {
  if (typeof tokenHash !== 'string' || !TOKEN_HASH_PATTERN.test(tokenHash)) throw new Error('invalid_input');
}

function checkAuthorization(secret) {
  const stored = PropertiesService.getScriptProperties().getProperty('API_SECRET');
  const expected = typeof stored === 'string' ? stored.trim() : '';
  if (expected.length < 32) return { ok: false, reason: 'api_secret_not_configured' };

  const provided = typeof secret === 'string' ? secret.trim() : '';
  if (!provided) return { ok: false, reason: 'secret_missing' };
  if (provided.length !== expected.length) return { ok: false, reason: 'secret_mismatch' };

  let difference = 0;
  for (let index = 0; index < provided.length; index++) {
    difference |= provided.charCodeAt(index) ^ expected.charCodeAt(index);
  }
  return difference === 0 ? { ok: true } : { ok: false, reason: 'secret_mismatch' };
}

function nowIso() {
  return new Date().toISOString();
}

function respond(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(ContentService.MimeType.JSON);
}
