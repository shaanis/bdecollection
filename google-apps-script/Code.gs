/**
 * ECHONIX BDE & BDM Collection Control — Google Sheets Backend (V9 Auth & Approvals)
 *
 * Manages FOUR tabs inside your Google Sheet:
 *   1. Projects          (all project records)
 *   2. Payments          (approved daily collection transactions)
 *   3. ApprovalRequests  (BDE/BDM submitted collection requests pending approval)
 *   4. Users             (Email/Password accounts with salted SHA-256 hashes & roles)
 *
 * Setup / Upgrade from V7:
 *   1. Open Google Sheet → Extensions → Apps Script
 *   2. Replace Code.gs with this file and Save (Ctrl+S)
 *   3. Select setupSheets() and click Run once (safe — keeps existing Projects/Payments!)
 *   4. Deploy → Manage deployments → Edit (pencil) → Version: New version → Deploy
 *      (Keeps your exact same /exec Web App URL!)
 *
 * Default Accounts created ONLY if Users tab has 0 rows:
 *   Sales Head (Admin): admin@echonix.in       / Admin@123
 *   Accountant:         accountant@echonix.in  / Account@123
 *   (Change these passwords immediately inside the app's Team & Users tab!)
 */

const PROJECTS_SHEET = 'Projects';
const PAYMENTS_SHEET = 'Payments';
const REQUESTS_SHEET = 'ApprovalRequests';
const USERS_SHEET = 'Users';

const SESSION_TTL_SECONDS = 21600; // 6 hours

// Optional extra shared key (leave empty '' when using email/password login)
const API_KEY = '';

const PROJECT_HEADERS = [
  'id', 'month', 'year', 'customer', 'bde', 'bdm', 'location', 'capacity',
  'mobile', 'type', 'cost', 'received', 'balance', 'status', 'bank',
  'discount', 'remarks', 'legacyBde', 'updatedAt'
];
const PROJECT_TEXT_COLS = [
  'id', 'month', 'customer', 'bde', 'bdm', 'location',
  'mobile', 'type', 'status', 'remarks', 'legacyBde', 'updatedAt'
];
const PROJECT_NUM_COLS = ['year', 'capacity', 'cost', 'received', 'balance', 'discount'];

const PAYMENT_HEADERS = [
  'id', 'projectId', 'date', 'amount', 'mode', 'note',
  'customer', 'bde', 'bdm', 'approvedBy', 'requestId', 'updatedAt'
];
const PAYMENT_TEXT_COLS = [
  'id', 'projectId', 'date', 'mode', 'note', 'customer',
  'bde', 'bdm', 'approvedBy', 'requestId', 'updatedAt'
];
const PAYMENT_NUM_COLS = ['amount'];

const REQUEST_HEADERS = [
  'id', 'projectId', 'customer', 'bde', 'bdm', 'date', 'amount', 'mode', 'note',
  'submittedById', 'submittedByName', 'submittedByEmail', 'submittedAt',
  'status', 'reviewedByName', 'reviewedByEmail', 'reviewedAt', 'reviewNote'
];
const REQUEST_TEXT_COLS = [
  'id', 'projectId', 'customer', 'bde', 'bdm', 'date', 'mode', 'note',
  'submittedById', 'submittedByName', 'submittedByEmail', 'submittedAt',
  'status', 'reviewedByName', 'reviewedByEmail', 'reviewedAt', 'reviewNote'
];
const REQUEST_NUM_COLS = ['amount'];

const USER_HEADERS = [
  'id', 'name', 'email', 'passwordHash', 'role', 'scopeName',
  'active', 'createdAt', 'updatedAt'
];
const USER_TEXT_COLS = [
  'id', 'name', 'email', 'passwordHash', 'role', 'scopeName',
  'active', 'createdAt', 'updatedAt'
];

/**
 * Run ONCE manually from Apps Script editor.
 * Safe to re-run when upgrading from V7 — preserves all existing rows!
 */
function setupSheets() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const pSheet = ensureSheet_(ss, PROJECTS_SHEET, PROJECT_HEADERS, PROJECT_TEXT_COLS);
  const tSheet = ensureSheet_(ss, PAYMENTS_SHEET, PAYMENT_HEADERS, PAYMENT_TEXT_COLS);
  const rSheet = ensureSheet_(ss, REQUESTS_SHEET, REQUEST_HEADERS, REQUEST_TEXT_COLS);
  const uSheet = ensureSheet_(ss, USERS_SHEET, USER_HEADERS, USER_TEXT_COLS);

  seedDefaultUsersIfEmpty_(uSheet);

  pSheet.autoResizeColumns(1, Math.min(PROJECT_HEADERS.length, 10));
  tSheet.autoResizeColumns(1, PAYMENT_HEADERS.length);
  rSheet.autoResizeColumns(1, Math.min(REQUEST_HEADERS.length, 10));
  uSheet.autoResizeColumns(1, USER_HEADERS.length);

  return 'Setup complete: Projects, Payments, ApprovalRequests, and Users tabs are ready.';
}

/**
 * Auto-generates missing IDs & updatedAt on manual edits inside Google Sheets.
 */
function onEdit(e) {
  try {
    if (!e || !e.range) return;
    const sheet = e.range.getSheet();
    const name = sheet.getName();
    if ([PROJECTS_SHEET, PAYMENTS_SHEET, REQUESTS_SHEET].indexOf(name) === -1) return;

    const startRow = e.range.getRow();
    const numRows = e.range.getNumRows();
    if (startRow + numRows - 1 < 2) return;

    const colMap = getHeaderMap_(sheet);
    const tsCol = name === REQUESTS_SHEET ? colMap.submittedAt : colMap.updatedAt;
    if (!colMap.id) return;

    const lastCol = sheet.getLastColumn();
    const nowIso = new Date().toISOString();
    const prefix = name === PROJECTS_SHEET ? 'P' : name === PAYMENTS_SHEET ? 'T' : 'R';

    for (let r = Math.max(2, startRow); r < startRow + numRows; r++) {
      const vals = sheet.getRange(r, 1, 1, lastCol).getValues()[0];
      const hasData = vals.some((v, idx) => {
        const col = idx + 1;
        if (col === colMap.id || col === tsCol) return false;
        return v !== '' && v !== null && v !== undefined;
      });
      if (!hasData) continue;

      const idCell = sheet.getRange(r, colMap.id);
      if (!String(idCell.getValue() || '').trim()) {
        idCell.setNumberFormat('@').setValue(generateId_(prefix));
      }
      if (tsCol && name !== REQUESTS_SHEET) {
        sheet.getRange(r, tsCol).setNumberFormat('@').setValue(nowIso);
      }
    }
  } catch (err) {
    console.error('onEdit error:', err);
  }
}

/**
 * HTTP GET:
 *   ?action=ping   -> public health check (no sensitive data)
 *   ?action=list   -> requires valid session token; returns role-scoped data!
 */
function doGet(e) {
  try {
    const params = (e && e.parameter) || {};
    if (!checkApiKey_(params.key || '')) {
      return json_({ ok: false, error: 'Unauthorized: invalid API key.' });
    }

    const action = String(params.action || 'ping').toLowerCase();
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const uSheet = ensureSheet_(ss, USERS_SHEET, USER_HEADERS, USER_TEXT_COLS);
    seedDefaultUsersIfEmpty_(uSheet);

    if (action === 'ping') {
      return json_({
        ok: true,
        authRequired: true,
        version: '9.0',
        serverTime: new Date().toISOString()
      });
    }

    // All data reads require authenticated session token
    const session = verifyToken_(params.token || '');
    if (!session) {
      return json_({ ok: false, code: 'UNAUTHORIZED', error: 'Please sign in to continue.' });
    }

    const pSheet = ensureSheet_(ss, PROJECTS_SHEET, PROJECT_HEADERS, PROJECT_TEXT_COLS);
    const tSheet = ensureSheet_(ss, PAYMENTS_SHEET, PAYMENT_HEADERS, PAYMENT_TEXT_COLS);
    const rSheet = ensureSheet_(ss, REQUESTS_SHEET, REQUEST_HEADERS, REQUEST_TEXT_COLS);

    if (action === 'me') {
      return json_({ ok: true, user: publicUser_(session), serverTime: new Date().toISOString() });
    }

    return buildScopedResponse_(pSheet, tSheet, rSheet, uSheet, session, {
      ok: true,
      serverTime: new Date().toISOString()
    });
  } catch (err) {
    return json_({ ok: false, error: errMsg_(err) });
  }
}

/**
 * HTTP POST (sent as text/plain JSON to avoid CORS OPTIONS preflight).
 */
function doPost(e) {
  const lock = LockService.getScriptLock();
  let locked = false;
  try {
    const payload = parseBody_(e);
    if (!checkApiKey_(payload.key || (e && e.parameter && e.parameter.key) || '')) {
      return json_({ ok: false, error: 'Unauthorized: invalid API key.' });
    }

    const action = String(payload.action || '').trim();
    if (!action) return json_({ ok: false, error: 'Missing action.' });

    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const pSheet = ensureSheet_(ss, PROJECTS_SHEET, PROJECT_HEADERS, PROJECT_TEXT_COLS);
    const tSheet = ensureSheet_(ss, PAYMENTS_SHEET, PAYMENT_HEADERS, PAYMENT_TEXT_COLS);
    const rSheet = ensureSheet_(ss, REQUESTS_SHEET, REQUEST_HEADERS, REQUEST_TEXT_COLS);
    const uSheet = ensureSheet_(ss, USERS_SHEET, USER_HEADERS, USER_TEXT_COLS);
    seedDefaultUsersIfEmpty_(uSheet);

    const nowIso = new Date().toISOString();

    /* ---------- PUBLIC AUTH ---------- */
    if (action === 'login') {
      const email = String(payload.email || '').trim().toLowerCase();
      const password = String(payload.password || '');
      if (!email || !password) {
        return json_({ ok: false, error: 'Email and password are required.' });
      }
      const user = findUserByEmail_(uSheet, email);
      if (!user || !isActive_(user.active)) {
        return json_({ ok: false, error: 'Invalid email or password.' });
      }
      if (!verifyPassword_(password, user.passwordHash)) {
        return json_({ ok: false, error: 'Invalid email or password.' });
      }
      const token = createSession_(user);
      return buildScopedResponse_(pSheet, tSheet, rSheet, uSheet, user, {
        ok: true,
        token: token,
        user: publicUser_(user),
        serverTime: nowIso
      });
    }

    if (action === 'logout') {
      destroyToken_(payload.token || '');
      return json_({ ok: true });
    }

    /* ---------- AUTHENTICATED ROUTES ---------- */
    const sessionUser = verifyToken_(payload.token || '');
    if (!sessionUser) {
      return json_({ ok: false, code: 'UNAUTHORIZED', error: 'Session expired. Please sign in again.' });
    }

    const role = String(sessionUser.role || '').toLowerCase();
    const isAdmin = role === 'admin';
    const isApprover = role === 'admin' || role === 'accountant';

    if (action === 'list') {
      return buildScopedResponse_(pSheet, tSheet, rSheet, uSheet, sessionUser, {
        ok: true,
        user: publicUser_(sessionUser),
        serverTime: nowIso
      });
    }

    if (action === 'changeOwnPassword') {
      const currentPw = String(payload.currentPassword || '');
      const newPw = String(payload.newPassword || '');
      if (newPw.length < 6) {
        return json_({ ok: false, error: 'New password must be at least 6 characters.' });
      }
      locked = lock.tryLock(15000);
      if (!locked) return busyError_();

      const fresh = findUserById_(uSheet, sessionUser.id);
      if (!fresh || !verifyPassword_(currentPw, fresh.passwordHash)) {
        return json_({ ok: false, error: 'Current password is incorrect.' });
      }
      const updated = Object.assign({}, fresh, {
        passwordHash: hashPassword_(newPw),
        updatedAt: nowIso
      });
      const rowIdx = findRowById_(uSheet, getHeaderMap_(uSheet).id, fresh.id);
      updateRecordRow_(uSheet, rowIdx, USER_HEADERS, USER_TEXT_COLS, updated);
      SpreadsheetApp.flush();
      return json_({ ok: true, message: 'Password updated successfully.' });
    }

    /* ---------- LOCKED WRITE ACTIONS ---------- */
    locked = lock.tryLock(20000);
    if (!locked) return busyError_();

    /* --- 1. COLLECTION APPROVAL REQUESTS (BDE / BDM / Approvers) --- */
    if (action === 'submitCollectionRequest') {
      const incoming = payload.request || {};
      const projectId = String(incoming.projectId || '').trim();
      const amount = toNum_(incoming.amount);
      if (!projectId || amount <= 0) {
        return json_({ ok: false, error: 'Valid project and positive amount are required.' });
      }

      const pColMap = getHeaderMap_(pSheet);
      const pRowIdx = findRowById_(pSheet, pColMap.id, projectId);
      if (pRowIdx === -1) {
        return json_({ ok: false, code: 'NOT_FOUND', error: 'Project not found in Google Sheet.' });
      }
      const pHeaders = getOrderedHeaders_(pSheet);
      const pObj = rowToObject_(
        pSheet.getRange(pRowIdx, 1, 1, pHeaders.length).getValues()[0],
        pHeaders, PROJECT_NUM_COLS, [], Session.getScriptTimeZone()
      );

      if (!canAccessProject_(sessionUser, pObj)) {
        return json_({ ok: false, code: 'FORBIDDEN', error: 'You are not allowed to submit collections for this project.' });
      }

      const reqRec = sanitizeRequest_({
        projectId: projectId,
        customer: pObj.customer,
        bde: pObj.bde,
        bdm: pObj.bdm,
        date: incoming.date || nowIso.slice(0, 10),
        amount: amount,
        mode: incoming.mode || 'Cash',
        note: incoming.note || '',
        submittedById: sessionUser.id,
        submittedByName: sessionUser.name,
        submittedByEmail: sessionUser.email,
        submittedAt: nowIso,
        status: 'Pending',
        reviewedByName: '',
        reviewedByEmail: '',
        reviewedAt: '',
        reviewNote: ''
      }, generateId_('R'));

      appendRecord_(rSheet, REQUEST_HEADERS, REQUEST_TEXT_COLS, reqRec);
      SpreadsheetApp.flush();

      return buildScopedResponse_(pSheet, tSheet, rSheet, uSheet, sessionUser, {
        ok: true,
        action: action,
        request: reqRec,
        serverTime: nowIso
      });
    }

    if (action === 'approveRequest') {
      if (!isApprover) return forbidden_('Only Accountant or Sales Head can approve collection requests.');
      const requestId = String(payload.id || '').trim();
      const reviewNote = String(payload.reviewNote || '').trim();
      if (!requestId) return json_({ ok: false, error: 'Missing request id.' });

      const rColMap = getHeaderMap_(rSheet);
      const rRowIdx = findRowById_(rSheet, rColMap.id, requestId);
      if (rRowIdx === -1) {
        return json_({ ok: false, code: 'NOT_FOUND', error: 'Approval request not found.' });
      }
      const rHeaders = getOrderedHeaders_(rSheet);
      const reqObj = rowToObject_(
        rSheet.getRange(rRowIdx, 1, 1, rHeaders.length).getValues()[0],
        rHeaders, REQUEST_NUM_COLS, ['date'], Session.getScriptTimeZone()
      );
      if (String(reqObj.status).toLowerCase() !== 'pending') {
        return json_({ ok: false, error: 'This request has already been ' + reqObj.status + '.' });
      }

      // Find matching project
      const pColMap = getHeaderMap_(pSheet);
      const pRowIdx = findRowById_(pSheet, pColMap.id, reqObj.projectId);
      if (pRowIdx === -1) {
        return json_({ ok: false, code: 'NOT_FOUND', error: 'Linked project was deleted from Google Sheet.' });
      }
      const pHeaders = getOrderedHeaders_(pSheet);
      const pObj = rowToObject_(
        pSheet.getRange(pRowIdx, 1, 1, pHeaders.length).getValues()[0],
        pHeaders, PROJECT_NUM_COLS, [], Session.getScriptTimeZone()
      );

      const amount = toNum_(reqObj.amount);
      // 1. Insert approved payment row
      const payRec = sanitizePayment_({
        projectId: reqObj.projectId,
        date: reqObj.date,
        amount: amount,
        mode: reqObj.mode,
        note: reqObj.note ? reqObj.note + ' (Req by ' + reqObj.submittedByName + ')' : 'Req by ' + reqObj.submittedByName,
        customer: pObj.customer,
        bde: pObj.bde,
        bdm: pObj.bdm,
        approvedBy: sessionUser.name,
        requestId: reqObj.id
      }, generateId_('T'), nowIso);
      appendRecord_(tSheet, PAYMENT_HEADERS, PAYMENT_TEXT_COLS, payRec);

      // 2. Atomically update project received & balance
      const updatedProject = sanitizeProject_(
        Object.assign({}, pObj, {
          received: toNum_(pObj.received) + amount,
          balance: Math.max(0, toNum_(pObj.balance) - amount)
        }),
        pObj.id,
        nowIso
      );
      updateRecordRow_(pSheet, pRowIdx, PROJECT_HEADERS, PROJECT_TEXT_COLS, updatedProject);

      // 3. Mark request Approved
      const updatedReq = sanitizeRequest_(
        Object.assign({}, reqObj, {
          status: 'Approved',
          reviewedByName: sessionUser.name,
          reviewedByEmail: sessionUser.email,
          reviewedAt: nowIso,
          reviewNote: reviewNote
        }),
        reqObj.id
      );
      updateRecordRow_(rSheet, rRowIdx, REQUEST_HEADERS, REQUEST_TEXT_COLS, updatedReq);

      SpreadsheetApp.flush();
      return buildScopedResponse_(pSheet, tSheet, rSheet, uSheet, sessionUser, {
        ok: true,
        action: action,
        request: updatedReq,
        payment: payRec,
        project: updatedProject,
        serverTime: nowIso
      });
    }

    if (action === 'rejectRequest') {
      if (!isApprover) return forbidden_('Only Accountant or Sales Head can reject collection requests.');
      const requestId = String(payload.id || '').trim();
      const reviewNote = String(payload.reviewNote || '').trim();
      if (!requestId) return json_({ ok: false, error: 'Missing request id.' });

      const rColMap = getHeaderMap_(rSheet);
      const rRowIdx = findRowById_(rSheet, rColMap.id, requestId);
      if (rRowIdx === -1) {
        return json_({ ok: false, code: 'NOT_FOUND', error: 'Approval request not found.' });
      }
      const rHeaders = getOrderedHeaders_(rSheet);
      const reqObj = rowToObject_(
        rSheet.getRange(rRowIdx, 1, 1, rHeaders.length).getValues()[0],
        rHeaders, REQUEST_NUM_COLS, ['date'], Session.getScriptTimeZone()
      );
      if (String(reqObj.status).toLowerCase() !== 'pending') {
        return json_({ ok: false, error: 'This request has already been ' + reqObj.status + '.' });
      }

      const updatedReq = sanitizeRequest_(
        Object.assign({}, reqObj, {
          status: 'Rejected',
          reviewedByName: sessionUser.name,
          reviewedByEmail: sessionUser.email,
          reviewedAt: nowIso,
          reviewNote: reviewNote
        }),
        reqObj.id
      );
      updateRecordRow_(rSheet, rRowIdx, REQUEST_HEADERS, REQUEST_TEXT_COLS, updatedReq);
      SpreadsheetApp.flush();

      return buildScopedResponse_(pSheet, tSheet, rSheet, uSheet, sessionUser, {
        ok: true,
        action: action,
        request: updatedReq,
        serverTime: nowIso
      });
    }

    /* --- 2. DIRECT PAYMENTS (Admin / Accountant only) --- */
    if (action === 'addPayment') {
      if (!isApprover) {
        return forbidden_('BDE/BDM must submit a collection approval request instead of direct posting.');
      }
      const incoming = payload.payment || {};
      const projectId = String(incoming.projectId || '').trim();
      const amount = toNum_(incoming.amount);
      if (!projectId || amount <= 0) {
        return json_({ ok: false, error: 'Valid projectId and positive amount are required.' });
      }

      const pColMap = getHeaderMap_(pSheet);
      const pRowIdx = findRowById_(pSheet, pColMap.id, projectId);
      if (pRowIdx === -1) {
        return json_({ ok: false, code: 'NOT_FOUND', error: 'Project not found in Google Sheet.' });
      }
      const pHeaders = getOrderedHeaders_(pSheet);
      const pObj = rowToObject_(
        pSheet.getRange(pRowIdx, 1, 1, pHeaders.length).getValues()[0],
        pHeaders, PROJECT_NUM_COLS, [], Session.getScriptTimeZone()
      );

      const payRec = sanitizePayment_(
        Object.assign({}, incoming, {
          customer: incoming.customer || pObj.customer || '',
          bde: incoming.bde || pObj.bde || '',
          bdm: incoming.bdm || pObj.bdm || '',
          approvedBy: sessionUser.name,
          requestId: ''
        }),
        String(incoming.id || '').trim() || generateId_('T'),
        nowIso
      );
      appendRecord_(tSheet, PAYMENT_HEADERS, PAYMENT_TEXT_COLS, payRec);

      const updatedProject = sanitizeProject_(
        Object.assign({}, pObj, {
          received: toNum_(pObj.received) + amount,
          balance: Math.max(0, toNum_(pObj.balance) - amount)
        }),
        projectId,
        nowIso
      );
      updateRecordRow_(pSheet, pRowIdx, PROJECT_HEADERS, PROJECT_TEXT_COLS, updatedProject);

      SpreadsheetApp.flush();
      return buildScopedResponse_(pSheet, tSheet, rSheet, uSheet, sessionUser, {
        ok: true, action: action, payment: payRec, project: updatedProject, serverTime: nowIso
      });
    }

    if (action === 'deletePayment') {
      if (!isApprover) return forbidden_('Only Accountant or Sales Head can delete approved payments.');
      const targetId = String(payload.id || '').trim();
      const tColMap = getHeaderMap_(tSheet);
      const tRowIdx = findRowById_(tSheet, tColMap.id, targetId);
      if (tRowIdx === -1) {
        return buildScopedResponse_(pSheet, tSheet, rSheet, uSheet, sessionUser, {
          ok: true, action: action, id: targetId, deleted: false, alreadyDeleted: true, serverTime: nowIso
        });
      }

      const tHeaders = getOrderedHeaders_(tSheet);
      const tObj = rowToObject_(
        tSheet.getRange(tRowIdx, 1, 1, tHeaders.length).getValues()[0],
        tHeaders, PAYMENT_NUM_COLS, ['date'], Session.getScriptTimeZone()
      );
      tSheet.deleteRow(tRowIdx);

      if (tObj.projectId) {
        const pColMap = getHeaderMap_(pSheet);
        const pRowIdx = findRowById_(pSheet, pColMap.id, String(tObj.projectId).trim());
        if (pRowIdx !== -1) {
          const pHeaders = getOrderedHeaders_(pSheet);
          const pObj = rowToObject_(
            pSheet.getRange(pRowIdx, 1, 1, pHeaders.length).getValues()[0],
            pHeaders, PROJECT_NUM_COLS, [], Session.getScriptTimeZone()
          );
          const revAmt = toNum_(tObj.amount);
          const updatedProject = sanitizeProject_(
            Object.assign({}, pObj, {
              received: Math.max(0, toNum_(pObj.received) - revAmt),
              balance: toNum_(pObj.balance) + revAmt
            }),
            String(tObj.projectId).trim(),
            nowIso
          );
          updateRecordRow_(pSheet, pRowIdx, PROJECT_HEADERS, PROJECT_TEXT_COLS, updatedProject);
        }
      }
      SpreadsheetApp.flush();
      return buildScopedResponse_(pSheet, tSheet, rSheet, uSheet, sessionUser, {
        ok: true, action: action, id: targetId, deleted: true, serverTime: nowIso
      });
    }

    /* --- 3. PROJECT CRUD (Admin / Accountant) --- */
    if (action === 'addProject') {
      if (!isAdmin) return forbidden_('Only Sales Head (Admin) can add new projects.');
      const incoming = payload.project || {};
      const rec = sanitizeProject_(incoming, String(incoming.id || '').trim() || generateId_('P'), nowIso);
      appendRecord_(pSheet, PROJECT_HEADERS, PROJECT_TEXT_COLS, rec);
      SpreadsheetApp.flush();
      return buildScopedResponse_(pSheet, tSheet, rSheet, uSheet, sessionUser, {
        ok: true, action: action, project: rec, serverTime: nowIso
      });
    }

    if (action === 'updateProject') {
      if (!isApprover) return forbidden_('Only Sales Head or Accountant can edit project records.');
      const incoming = payload.project || {};
      const targetId = String(payload.id || incoming.id || '').trim();
      const rowIdx = findRowById_(pSheet, getHeaderMap_(pSheet).id, targetId);
      if (rowIdx === -1) {
        return buildScopedResponse_(pSheet, tSheet, rSheet, uSheet, sessionUser, {
          ok: false, code: 'NOT_FOUND', error: 'Project was deleted or not found in Google Sheet.', serverTime: nowIso
        });
      }
      const rec = sanitizeProject_(incoming, targetId, nowIso);
      updateRecordRow_(pSheet, rowIdx, PROJECT_HEADERS, PROJECT_TEXT_COLS, rec);
      SpreadsheetApp.flush();
      return buildScopedResponse_(pSheet, tSheet, rSheet, uSheet, sessionUser, {
        ok: true, action: action, project: rec, serverTime: nowIso
      });
    }

    if (action === 'deleteProject') {
      if (!isAdmin) return forbidden_('Only Sales Head (Admin) can delete projects.');
      const targetId = String(payload.id || '').trim();
      const rowIdx = findRowById_(pSheet, getHeaderMap_(pSheet).id, targetId);
      let deleted = false;
      if (rowIdx !== -1) { pSheet.deleteRow(rowIdx); deleted = true; }
      let deletedPayments = 0;
      if (payload.deletePayments !== false) {
        deletedPayments = deleteByColumnValue_(tSheet, 'projectId', targetId);
      }
      SpreadsheetApp.flush();
      return buildScopedResponse_(pSheet, tSheet, rSheet, uSheet, sessionUser, {
        ok: true, action: action, id: targetId, deleted: deleted, deletedPayments: deletedPayments, serverTime: nowIso
      });
    }

    if (action === 'bulkPush') {
      if (!isAdmin) return forbidden_('Only Sales Head (Admin) can perform bulk uploads.');
      const incomingProjects = Array.isArray(payload.projects) ? payload.projects : [];
      const incomingPayments = Array.isArray(payload.payments) ? payload.payments : [];
      const replace = Boolean(payload.replace);

      if (replace) {
        clearDataRows_(pSheet);
        clearDataRows_(tSheet);
        writeBulkRows_(pSheet, PROJECT_HEADERS, PROJECT_TEXT_COLS,
          incomingProjects.map(p => sanitizeProject_(p, String(p.id || '').trim() || generateId_('P'), nowIso)));
        writeBulkRows_(tSheet, PAYMENT_HEADERS, PAYMENT_TEXT_COLS,
          incomingPayments.map(t => sanitizePayment_(t, String(t.id || '').trim() || generateId_('T'), nowIso)));
      } else {
        const existingP = getIdSet_(pSheet);
        writeBulkRows_(pSheet, PROJECT_HEADERS, PROJECT_TEXT_COLS,
          incomingProjects.filter(p => !existingP.has(String(p.id || '').trim()))
            .map(p => sanitizeProject_(p, String(p.id || '').trim() || generateId_('P'), nowIso)));
        const existingT = getIdSet_(tSheet);
        writeBulkRows_(tSheet, PAYMENT_HEADERS, PAYMENT_TEXT_COLS,
          incomingPayments.filter(t => !existingT.has(String(t.id || '').trim()))
            .map(t => sanitizePayment_(t, String(t.id || '').trim() || generateId_('T'), nowIso)));
      }
      SpreadsheetApp.flush();
      return buildScopedResponse_(pSheet, tSheet, rSheet, uSheet, sessionUser, {
        ok: true, action: action, serverTime: nowIso
      });
    }

    /* --- 4. USER MANAGEMENT (Admin / Sales Head only) --- */
    if (action === 'createUser') {
      if (!isAdmin) return forbidden_('Only Sales Head (Admin) can create user accounts.');
      const u = payload.user || {};
      const email = String(u.email || '').trim().toLowerCase();
      const name = String(u.name || '').trim();
      const password = String(u.password || '');
      const uRole = normalizeRole_(u.role);
      const scopeName = uRole === 'admin' || uRole === 'accountant' ? '*' : String(u.scopeName || '').trim();

      if (!name || !email || password.length < 6) {
        return json_({ ok: false, error: 'Name, valid email, and password (min 6 chars) are required.' });
      }
      if ((uRole === 'bde' || uRole === 'bdm') && !scopeName) {
        return json_({ ok: false, error: 'Please select the assigned ' + uRole.toUpperCase() + ' name.' });
      }
      if (findUserByEmail_(uSheet, email)) {
        return json_({ ok: false, error: 'An account with this email already exists.' });
      }

      const rec = {
        id: generateId_('U'),
        name: name,
        email: email,
        passwordHash: hashPassword_(password),
        role: uRole,
        scopeName: scopeName,
        active: 'true',
        createdAt: nowIso,
        updatedAt: nowIso
      };
      appendRecord_(uSheet, USER_HEADERS, USER_TEXT_COLS, rec);
      SpreadsheetApp.flush();
      return buildScopedResponse_(pSheet, tSheet, rSheet, uSheet, sessionUser, {
        ok: true, action: action, createdUser: publicUser_(rec), serverTime: nowIso
      });
    }

    if (action === 'updateUser') {
      if (!isAdmin) return forbidden_('Only Sales Head (Admin) can update user accounts.');
      const u = payload.user || {};
      const targetId = String(payload.id || u.id || '').trim();
      const existing = findUserById_(uSheet, targetId);
      if (!existing) return json_({ ok: false, error: 'User not found.' });

      const nextEmail = u.email !== undefined ? String(u.email).trim().toLowerCase() : existing.email;
      if (nextEmail !== existing.email && findUserByEmail_(uSheet, nextEmail)) {
        return json_({ ok: false, error: 'Another account already uses that email.' });
      }
      const uRole = u.role !== undefined ? normalizeRole_(u.role) : existing.role;
      const scopeName = uRole === 'admin' || uRole === 'accountant'
        ? '*'
        : String(u.scopeName !== undefined ? u.scopeName : existing.scopeName).trim();

      const updated = {
        id: existing.id,
        name: u.name !== undefined ? String(u.name).trim() : existing.name,
        email: nextEmail,
        passwordHash: u.newPassword && String(u.newPassword).length >= 6
          ? hashPassword_(String(u.newPassword))
          : existing.passwordHash,
        role: uRole,
        scopeName: scopeName,
        active: u.active !== undefined ? (isActive_(u.active) ? 'true' : 'false') : (isActive_(existing.active) ? 'true' : 'false'),
        createdAt: existing.createdAt,
        updatedAt: nowIso
      };
      const rowIdx = findRowById_(uSheet, getHeaderMap_(uSheet).id, existing.id);
      updateRecordRow_(uSheet, rowIdx, USER_HEADERS, USER_TEXT_COLS, updated);
      SpreadsheetApp.flush();
      return buildScopedResponse_(pSheet, tSheet, rSheet, uSheet, sessionUser, {
        ok: true, action: action, updatedUser: publicUser_(updated), serverTime: nowIso
      });
    }

    if (action === 'deleteUser') {
      if (!isAdmin) return forbidden_('Only Sales Head (Admin) can delete user accounts.');
      const targetId = String(payload.id || '').trim();
      if (targetId === sessionUser.id) {
        return json_({ ok: false, error: 'You cannot delete your own logged-in admin account.' });
      }
      const rowIdx = findRowById_(uSheet, getHeaderMap_(uSheet).id, targetId);
      if (rowIdx !== -1) uSheet.deleteRow(rowIdx);
      SpreadsheetApp.flush();
      return buildScopedResponse_(pSheet, tSheet, rSheet, uSheet, sessionUser, {
        ok: true, action: action, deletedId: targetId, serverTime: nowIso
      });
    }

    return json_({ ok: false, error: 'Unknown action: ' + action });
  } catch (err) {
    return json_({ ok: false, error: errMsg_(err) });
  } finally {
    if (locked) lock.releaseLock();
  }
}

/* ==================== Auth & RBAC Helpers ==================== */

function seedDefaultUsersIfEmpty_(uSheet) {
  if (uSheet.getLastRow() >= 2) return;
  const nowIso = new Date().toISOString();
  const defaults = [
    {
      id: generateId_('U'),
      name: 'Sales Head (Admin)',
      email: 'admin@echonix.in',
      passwordHash: hashPassword_('Admin@123'),
      role: 'admin',
      scopeName: '*',
      active: 'true',
      createdAt: nowIso,
      updatedAt: nowIso
    },
    {
      id: generateId_('U'),
      name: 'Accountant',
      email: 'accountant@echonix.in',
      passwordHash: hashPassword_('Account@123'),
      role: 'accountant',
      scopeName: '*',
      active: 'true',
      createdAt: nowIso,
      updatedAt: nowIso
    }
  ];
  writeBulkRows_(uSheet, USER_HEADERS, USER_TEXT_COLS, defaults);
  SpreadsheetApp.flush();
}

function hashPassword_(password, fixedSalt) {
  const salt = fixedSalt || Utilities.getUuid().replace(/-/g, '').slice(0, 16);
  const bytes = Utilities.computeDigest(
    Utilities.DigestAlgorithm.SHA_256,
    salt + ':' + String(password || ''),
    Utilities.Charset.UTF_8
  );
  const hex = bytes.map(b => ('0' + (b & 0xff).toString(16)).slice(-2)).join('');
  return salt + ':' + hex;
}

function verifyPassword_(password, storedHash) {
  const s = String(storedHash || '');
  const idx = s.indexOf(':');
  if (idx <= 0) return false;
  const salt = s.slice(0, idx);
  return hashPassword_(password, salt) === s;
}

function createSession_(user) {
  const token = Utilities.getUuid().replace(/-/g, '') + generateId_('S');
  const cache = CacheService.getScriptCache();
  cache.put('sess_' + token, JSON.stringify({ id: user.id, email: user.email }), SESSION_TTL_SECONDS);
  return token;
}

function verifyToken_(token) {
  const t = String(token || '').trim();
  if (!t) return null;
  const cache = CacheService.getScriptCache();
  const raw = cache.get('sess_' + t);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const uSheet = ss.getSheetByName(USERS_SHEET);
    if (!uSheet) return null;
    const user = findUserById_(uSheet, parsed.id);
    if (!user || !isActive_(user.active)) return null;
    return user;
  } catch (e) {
    return null;
  }
}

function destroyToken_(token) {
  const t = String(token || '').trim();
  if (!t) return;
  CacheService.getScriptCache().remove('sess_' + t);
}

function publicUser_(u) {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
    scopeName: u.scopeName,
    active: isActive_(u.active),
    createdAt: u.createdAt || '',
    updatedAt: u.updatedAt || ''
  };
}

function normalizeRole_(r) {
  const v = String(r || '').trim().toLowerCase();
  if (v === 'admin' || v === 'saleshead' || v === 'sales head') return 'admin';
  if (v === 'accountant' || v === 'accounts') return 'accountant';
  if (v === 'bdm') return 'bdm';
  return 'bde';
}

function isActive_(v) {
  const s = String(v === undefined || v === null ? 'true' : v).trim().toLowerCase();
  return s !== 'false' && s !== '0' && s !== 'no' && s !== 'inactive';
}

function canAccessProject_(user, proj) {
  const role = String(user.role || '').toLowerCase();
  if (role === 'admin' || role === 'accountant') return true;
  const scope = String(user.scopeName || '').trim().toLowerCase();
  if (!scope) return false;
  if (role === 'bdm') return String(proj.bdm || '').trim().toLowerCase() === scope;
  return String(proj.bde || '').trim().toLowerCase() === scope;
}

function buildScopedResponse_(pSheet, tSheet, rSheet, uSheet, sessionUser, extra) {
  const allProjects = listSheetRecords_(pSheet, PROJECT_HEADERS, PROJECT_NUM_COLS, [], 'P', true);
  const allPayments = listSheetRecords_(tSheet, PAYMENT_HEADERS, PAYMENT_NUM_COLS, ['date'], 'T', true);
  const allRequests = listSheetRecords_(rSheet, REQUEST_HEADERS, REQUEST_NUM_COLS, ['date'], 'R', true);

  const role = String(sessionUser.role || '').toLowerCase();
  const isFull = role === 'admin' || role === 'accountant';

  const scopedProjects = isFull ? allProjects : allProjects.filter(p => canAccessProject_(sessionUser, p));
  const allowedIds = new Set(scopedProjects.map(p => p.id));

  const scopedPayments = isFull ? allPayments : allPayments.filter(t => allowedIds.has(t.projectId));
  const scopedRequests = isFull
    ? allRequests
    : allRequests.filter(r =>
        allowedIds.has(r.projectId) ||
        String(r.submittedByEmail || '').trim().toLowerCase() === String(sessionUser.email || '').trim().toLowerCase()
      );

  const out = Object.assign({
    projects: scopedProjects,
    payments: scopedPayments,
    requests: scopedRequests
  }, extra || {});

  if (role === 'admin') {
    out.users = listUsers_(uSheet).map(publicUser_);
  }

  return json_(out);
}

function listUsers_(uSheet) {
  const lastRow = uSheet.getLastRow();
  if (lastRow < 2) return [];
  const headers = getOrderedHeaders_(uSheet);
  const vals = uSheet.getRange(2, 1, lastRow - 1, headers.length).getValues();
  const tz = Session.getScriptTimeZone();
  return vals
    .map(r => rowToObject_(r, headers, [], [], tz))
    .filter(u => u.id && u.email);
}

function findUserByEmail_(uSheet, email) {
  const target = String(email || '').trim().toLowerCase();
  return listUsers_(uSheet).find(u => String(u.email || '').trim().toLowerCase() === target) || null;
}

function findUserById_(uSheet, id) {
  const target = String(id || '').trim();
  return listUsers_(uSheet).find(u => String(u.id || '').trim() === target) || null;
}

/* ==================== Sheet Helpers ==================== */

function ensureSheet_(ss, name, headers, textCols) {
  let sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, headers.length)
      .setBackground('#0b192c').setFontColor('#ffffff').setFontWeight('bold').setHorizontalAlignment('left');
    applyColumnTextFormats_(sheet, textCols);
    return sheet;
  }
  const lastCol = sheet.getLastColumn();
  if (lastCol === 0 || sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, headers.length)
      .setBackground('#0b192c').setFontColor('#ffffff').setFontWeight('bold');
    applyColumnTextFormats_(sheet, textCols);
    return sheet;
  }
  const existing = sheet.getRange(1, 1, 1, lastCol).getValues()[0].map(h => String(h || '').trim());
  const missing = headers.filter(h => existing.indexOf(h) === -1);
  if (missing.length > 0) {
    sheet.getRange(1, lastCol + 1, 1, missing.length).setValues([missing]);
    sheet.getRange(1, lastCol + 1, 1, missing.length)
      .setBackground('#0b192c').setFontColor('#ffffff').setFontWeight('bold');
  }
  return sheet;
}

function applyColumnTextFormats_(sheet, textCols) {
  const colMap = getHeaderMap_(sheet);
  const maxRows = Math.max(sheet.getMaxRows() - 1, 1);
  textCols.forEach(c => { if (colMap[c]) sheet.getRange(2, colMap[c], maxRows, 1).setNumberFormat('@'); });
}

function applyRowTextFormats_(sheet, rowIndex, numRows, textCols) {
  const colMap = getHeaderMap_(sheet);
  textCols.forEach(c => { if (colMap[c]) sheet.getRange(rowIndex, colMap[c], numRows, 1).setNumberFormat('@'); });
}

function getOrderedHeaders_(sheet) {
  const lastCol = sheet.getLastColumn();
  if (lastCol === 0) return [];
  return sheet.getRange(1, 1, 1, lastCol).getValues()[0].map(h => String(h || '').trim());
}

function getHeaderMap_(sheet) {
  const map = {};
  getOrderedHeaders_(sheet).forEach((h, i) => { if (h) map[h] = i + 1; });
  return map;
}

function getIdSet_(sheet) {
  const set = new Set();
  const lastRow = sheet.getLastRow();
  const idCol = getHeaderMap_(sheet).id;
  if (lastRow < 2 || !idCol) return set;
  sheet.getRange(2, idCol, lastRow - 1, 1).getValues().forEach(r => {
    const id = String(r[0] || '').trim();
    if (id) set.add(id);
  });
  return set;
}

function findRowById_(sheet, idCol, targetId) {
  const lastRow = sheet.getLastRow();
  if (lastRow < 2 || !idCol) return -1;
  const ids = sheet.getRange(2, idCol, lastRow - 1, 1).getValues();
  for (let i = 0; i < ids.length; i++) {
    if (String(ids[i][0] || '').trim() === targetId) return i + 2;
  }
  return -1;
}

function deleteByColumnValue_(sheet, colName, value) {
  const lastRow = sheet.getLastRow();
  const col = getHeaderMap_(sheet)[colName];
  if (lastRow < 2 || !col) return 0;
  const vals = sheet.getRange(2, col, lastRow - 1, 1).getValues();
  let count = 0;
  for (let i = vals.length - 1; i >= 0; i--) {
    if (String(vals[i][0] || '').trim() === value) {
      sheet.deleteRow(i + 2);
      count++;
    }
  }
  return count;
}

function appendRecord_(sheet, knownHeaders, textCols, rec) {
  const ordered = getOrderedHeaders_(sheet);
  const row = ordered.map(h => rec[h] !== undefined ? rec[h] : '');
  const targetRow = sheet.getLastRow() + 1;
  applyRowTextFormats_(sheet, targetRow, 1, textCols);
  sheet.getRange(targetRow, 1, 1, row.length).setValues([row]);
}

function updateRecordRow_(sheet, rowIndex, knownHeaders, textCols, rec) {
  const ordered = getOrderedHeaders_(sheet);
  const existing = sheet.getRange(rowIndex, 1, 1, ordered.length).getValues()[0];
  const row = ordered.map((h, i) => knownHeaders.indexOf(h) !== -1 ? (rec[h] !== undefined ? rec[h] : '') : existing[i]);
  applyRowTextFormats_(sheet, rowIndex, 1, textCols);
  sheet.getRange(rowIndex, 1, 1, row.length).setValues([row]);
}

function clearDataRows_(sheet) {
  const lastRow = sheet.getLastRow();
  if (lastRow >= 2) sheet.deleteRows(2, lastRow - 1);
}

function writeBulkRows_(sheet, knownHeaders, textCols, recs) {
  if (!recs.length) return;
  const ordered = getOrderedHeaders_(sheet);
  const matrix = recs.map(rec => ordered.map(h => rec[h] !== undefined ? rec[h] : ''));
  const startRow = sheet.getLastRow() + 1;
  applyRowTextFormats_(sheet, startRow, matrix.length, textCols);
  sheet.getRange(startRow, 1, matrix.length, ordered.length).setValues(matrix);
}

function listSheetRecords_(sheet, knownHeaders, numCols, dateCols, idPrefix, backfillMissingIds) {
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return [];
  const headers = getOrderedHeaders_(sheet);
  const colMap = {};
  headers.forEach((h, i) => { if (h) colMap[h] = i + 1; });

  const values = sheet.getRange(2, 1, lastRow - 1, headers.length).getValues();
  const tz = Session.getScriptTimeZone();
  const idIdx = headers.indexOf('id');
  const updatedIdx = headers.indexOf('updatedAt');
  const backfills = [];
  const records = [];

  for (let i = 0; i < values.length; i++) {
    const row = values[i];
    const hasContent = row.some((v, c) => {
      const h = headers[c];
      if (!h || h === 'id' || h === 'updatedAt' || h === 'submittedAt') return false;
      return v !== '' && v !== null && v !== undefined;
    });
    if (!hasContent) continue;

    if (idIdx !== -1 && !String(row[idIdx] || '').trim()) {
      const newId = generateId_(idPrefix);
      const nowIso = new Date().toISOString();
      row[idIdx] = newId;
      if (updatedIdx !== -1 && !String(row[updatedIdx] || '').trim()) row[updatedIdx] = nowIso;
      backfills.push({ rowNum: i + 2, id: newId, updatedAt: nowIso });
    }
    records.push(rowToObject_(row, headers, numCols, dateCols, tz));
  }

  if (backfillMissingIds && backfills.length > 0 && colMap.id) {
    const lock = LockService.getScriptLock();
    if (lock.tryLock(5000)) {
      try {
        backfills.forEach(item => {
          sheet.getRange(item.rowNum, colMap.id).setNumberFormat('@').setValue(item.id);
          if (colMap.updatedAt) {
            const cur = sheet.getRange(item.rowNum, colMap.updatedAt).getValue();
            if (!String(cur || '').trim()) {
              sheet.getRange(item.rowNum, colMap.updatedAt).setNumberFormat('@').setValue(item.updatedAt);
            }
          }
        });
        SpreadsheetApp.flush();
      } finally {
        lock.releaseLock();
      }
    }
  }
  return records;
}

function rowToObject_(row, headers, numCols, dateCols, tz) {
  const obj = {};
  for (let c = 0; c < headers.length; c++) {
    const key = headers[c];
    if (!key) continue;
    const raw = row[c];
    if (dateCols.indexOf(key) !== -1) obj[key] = normalizeDate_(raw, tz);
    else if (numCols.indexOf(key) !== -1) obj[key] = toNum_(raw);
    else if (raw instanceof Date && !isNaN(raw.getTime())) obj[key] = raw.toISOString();
    else if (raw === null || raw === undefined) obj[key] = '';
    else if (key === 'month') obj[key] = normalizeMonth_(raw);
    else if (key === 'status') obj[key] = normalizeStatus_(raw);
    else obj[key] = String(raw).trim();
  }
  return obj;
}

function sanitizeProject_(input, id, nowIso) {
  const out = {};
  PROJECT_HEADERS.forEach(h => {
    if (h === 'id') out.id = id;
    else if (h === 'updatedAt') out.updatedAt = nowIso;
    else if (h === 'year') out.year = toNum_(input.year) || 2026;
    else if (h === 'month') out.month = normalizeMonth_(input.month);
    else if (h === 'status') out.status = normalizeStatus_(input.status);
    else if (PROJECT_NUM_COLS.indexOf(h) !== -1) out[h] = toNum_(input[h]);
    else out[h] = input[h] === null || input[h] === undefined ? '' : String(input[h]).trim();
  });
  return out;
}

function sanitizePayment_(input, id, nowIso) {
  const tz = Session.getScriptTimeZone();
  const out = {};
  PAYMENT_HEADERS.forEach(h => {
    if (h === 'id') out.id = id;
    else if (h === 'updatedAt') out.updatedAt = nowIso;
    else if (h === 'date') out.date = normalizeDate_(input.date, tz);
    else if (PAYMENT_NUM_COLS.indexOf(h) !== -1) out[h] = toNum_(input[h]);
    else out[h] = input[h] === null || input[h] === undefined ? '' : String(input[h]).trim();
  });
  return out;
}

function sanitizeRequest_(input, id) {
  const tz = Session.getScriptTimeZone();
  const out = {};
  REQUEST_HEADERS.forEach(h => {
    if (h === 'id') out.id = id;
    else if (h === 'date') out.date = normalizeDate_(input.date, tz);
    else if (h === 'status') {
      const s = String(input.status || 'Pending').trim().toLowerCase();
      out.status = s === 'approved' ? 'Approved' : s === 'rejected' ? 'Rejected' : 'Pending';
    } else if (REQUEST_NUM_COLS.indexOf(h) !== -1) out[h] = toNum_(input[h]);
    else out[h] = input[h] === null || input[h] === undefined ? '' : String(input[h]).trim();
  });
  return out;
}

function normalizeMonth_(value) {
  const s = String(value || '').trim();
  const aliases = {
    january:'Jan', jan:'Jan', february:'Feb', feb:'Feb', march:'Mar', mar:'Mar',
    april:'Apr', apr:'Apr', may:'May', june:'Jun', jun:'Jun', july:'Jul', jul:'Jul',
    august:'Aug', aug:'Aug', september:'Sep', sept:'Sep', sep:'Sep',
    october:'Oct', oct:'Oct', november:'Nov', nov:'Nov', december:'Dec', dec:'Dec'
  };
  return aliases[s.toLowerCase()] || s;
}

function normalizeStatus_(value) {
  const v = String(value || '').trim().toLowerCase().replace(/\s+/g, ' ');
  if (v === 'charging completed') return 'Charging Completed';
  if (v === 'work completed but not charged') return 'Work completed but not charged';
  if (v === 'work in progress' || v === 'eork in progress') return 'Work in Progress';
  if (v === 'pending') return 'Pending';
  if (v === 'cancelled' || v === 'canceled') return 'Cancelled';
  if (v === 'approved') return 'Approved';
  if (v === 'rejected') return 'Rejected';
  return String(value || '').trim();
}

function normalizeDate_(value, tz) {
  if (value === null || value === undefined || value === '') return '';
  if (value instanceof Date && !isNaN(value.getTime())) return Utilities.formatDate(value, tz, 'yyyy-MM-dd');
  const s = String(value).trim();
  if (!s) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const dmy = s.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
  if (dmy) return dmy[3] + '-' + dmy[2].padStart(2, '0') + '-' + dmy[1].padStart(2, '0');
  if (/^\d{4}-\d{2}-\d{2}T/.test(s)) return s.slice(0, 10);
  const parsed = new Date(s);
  if (!isNaN(parsed.getTime())) return Utilities.formatDate(parsed, tz, 'yyyy-MM-dd');
  return s;
}

function toNum_(v) {
  if (v === null || v === undefined || v === '') return 0;
  if (typeof v === 'number') return isFinite(v) ? v : 0;
  const n = Number(String(v).replace(/,/g, '').replace(/₹/g, '').trim());
  return isFinite(n) ? n : 0;
}

function generateId_(prefix) {
  return (prefix || 'P') + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function checkApiKey_(key) {
  if (!API_KEY) return true;
  return String(key || '') === String(API_KEY);
}

function forbidden_(msg) {
  return json_({ ok: false, code: 'FORBIDDEN', error: msg || 'Permission denied.' });
}

function busyError_() {
  return json_({ ok: false, error: 'Sheet is busy updating. Please try again in a second.' });
}

function parseBody_(e) {
  if (e && e.postData && e.postData.contents) return JSON.parse(e.postData.contents);
  if (e && e.parameter && e.parameter.payload) return JSON.parse(e.parameter.payload);
  return {};
}

function errMsg_(err) {
  return err && err.message ? err.message : String(err);
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
