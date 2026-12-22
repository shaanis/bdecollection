import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  DEFAULT_SCRIPT_URL,
  DEFAULT_API_KEY,
  POLL_INTERVAL_MS,
  STORAGE_KEYS,
  STATUS_LIST,
  DEMO_USERS,
} from './lib/constants';
import {
  fromExcel,
  normalizeProject,
  normalizePayment,
  dataSignature,
  todayIso,
  uid,
  num,
  norm,
  money,
  exportProjectsCSV,
} from './lib/helpers';
import { gsGetList, gsPost } from './lib/sheetsApi';
import LoginView from './components/LoginView';
import Sidebar from './components/Sidebar';
import TopBar from './components/TopBar';
import DashboardView from './components/DashboardView';
import ApprovalsView from './components/ApprovalsView';
import ProjectsView from './components/ProjectsView';
import CollectionsView from './components/CollectionsView';
import WhatsAppView from './components/WhatsAppView';
import AgeingView from './components/AgeingView';
import UsersView from './components/UsersView';
import SyncBackupView from './components/SyncBackupView';
import ProjectModal from './components/ProjectModal';
import StatusModal from './components/StatusModal';
import PasswordModal from './components/PasswordModal';
import ConfirmModal from './components/ConfirmModal';
import Toasts from './components/Toasts';

function buildCountOptions(projects, key, extras = []) {
  const counts = {};
  projects.forEach((p) => {
    const v = norm(p[key]);
    if (v) counts[v] = (counts[v] || 0) + 1;
  });
  const names = [...new Set([...extras, ...Object.keys(counts)].filter(Boolean))].sort((a, b) =>
    a.localeCompare(b)
  );
  return names.map((value) => ({ value, count: counts[value] || 0 }));
}

function scopeProjectsForUser(allProjects, user) {
  if (!user) return [];
  const role = user.role;
  if (role === 'admin' || role === 'accountant') return allProjects;
  const scope = norm(user.scopeName).toLowerCase();
  if (!scope) return [];
  if (role === 'bdm') return allProjects.filter((p) => norm(p.bdm).toLowerCase() === scope);
  return allProjects.filter((p) => norm(p.bde).toLowerCase() === scope);
}

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [preselectedCollectId, setPreselectedCollectId] = useState('');

  // Raw data (in live mode, already server-scoped by Code.gs; in demo mode, scoped client-side)
  const [projects, setProjects] = useState([]);
  const [payments, setPayments] = useState([]);
  const [requests, setRequests] = useState([]);
  const [users, setUsers] = useState(DEMO_USERS);
  const [bootLoading, setBootLoading] = useState(true);

  // Auth state
  const [currentUser, setCurrentUser] = useState(null);
  const [token, setToken] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');

  // Google Sheets sync state
  const [gsUrl, setGsUrl] = useState('');
  const [gsKey, setGsKey] = useState('');
  const [autoSync, setAutoSync] = useState(true);
  const [syncStatus, setSyncStatus] = useState('idle');
  const [syncError, setSyncError] = useState('');
  const [lastSync, setLastSync] = useState('');
  const [sheetEmptyWarning, setSheetEmptyWarning] = useState(false);

  const [dashFilters, setDashFilters] = useState({
    date: todayIso(),
    bde: '',
    bdm: '',
    status: '',
  });

  // Modals
  const [projectModalOpen, setProjectModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  const [modalSaving, setModalSaving] = useState(false);
  const [modalConflict, setModalConflict] = useState(null);
  const [statusProject, setStatusProject] = useState(null);
  const [statusSaving, setStatusSaving] = useState(false);
  const [paymentSaving, setPaymentSaving] = useState(false);
  const [processingReqId, setProcessingReqId] = useState('');
  const [userSaving, setUserSaving] = useState(false);
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [confirmState, setConfirmState] = useState({ open: false });
  const [toasts, setToasts] = useState([]);

  // Refs for polling
  const projectsRef = useRef([]);
  const requestsRef = useRef([]);
  const lastSigRef = useRef('');
  const isSyncingRef = useRef(false);
  const isMutatingRef = useRef(false);
  const editingIdRef = useRef('');
  const gsUrlRef = useRef('');
  const gsKeyRef = useRef('');
  const tokenRef = useRef('');
  const userRef = useRef(null);

  projectsRef.current = projects;
  requestsRef.current = requests;
  editingIdRef.current = projectModalOpen && editingProject?.id ? editingProject.id : '';
  gsUrlRef.current = gsUrl;
  gsKeyRef.current = gsKey;
  tokenRef.current = token;
  userRef.current = currentUser;

  const isLive = Boolean(gsUrl);
  const role = currentUser?.role || 'bde';
  const isAdmin = role === 'admin';
  const isApprover = role === 'admin' || role === 'accountant';

  const notify = useCallback((message, type = 'info') => {
    const id = uid('N');
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3800);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const persistLocalData = useCallback((nextP, nextT, nextR) => {
    localStorage.setItem(STORAGE_KEYS.data, JSON.stringify({ projects: nextP, payments: nextT }));
    if (nextR !== undefined) {
      localStorage.setItem(STORAGE_KEYS.requests, JSON.stringify(nextR));
    }
  }, []);

  const forceLogout = useCallback(
    (msg) => {
      localStorage.removeItem(STORAGE_KEYS.token);
      localStorage.removeItem(STORAGE_KEYS.user);
      setToken('');
      setCurrentUser(null);
      tokenRef.current = '';
      userRef.current = null;
      setSyncStatus('idle');
      if (msg) {
        setAuthError(msg);
        notify(msg, 'warn');
      }
    },
    [notify]
  );

  const applyServerPayload = useCallback(
    (data, source = 'poll') => {
      const normP = (data.projects || []).map(normalizeProject);
      const normT = (data.payments || []).map(normalizePayment);
      const normR = Array.isArray(data.requests) ? data.requests : [];
      const nextSig = JSON.stringify([dataSignature(normP, normT), normR]);
      const changed = nextSig !== lastSigRef.current;

      // Live notification for Accountant/Admin when a new pending request arrives!
      if (source === 'poll' && userRef.current && (userRef.current.role === 'admin' || userRef.current.role === 'accountant')) {
        const prevPendingIds = new Set(
          requestsRef.current.filter((r) => r.status === 'Pending').map((r) => r.id)
        );
        const brandNew = normR.filter((r) => r.status === 'Pending' && !prevPendingIds.has(r.id));
        if (brandNew.length > 0) {
          const newest = brandNew[brandNew.length - 1];
          notify(
            `New cash request: ${newest.submittedByName || newest.bde} · ${money(newest.amount)} (${newest.customer})`,
            'warn'
          );
        }
      }

      // Modal conflict check
      const openId = editingIdRef.current;
      if (openId && source === 'poll') {
        const exists = normP.find((p) => p.id === openId);
        if (!exists) {
          setModalConflict({
            message: 'This project was deleted in Google Sheet while open.',
            canReload: false,
          });
        } else {
          const prev = projectsRef.current.find((p) => p.id === openId);
          if (prev && JSON.stringify(prev) !== JSON.stringify(exists)) {
            setModalConflict({
              message: 'This project was updated in Google Sheet.',
              canReload: true,
            });
          }
        }
      }

      setProjects(normP);
      setPayments(normT);
      setRequests(normR);
      if (Array.isArray(data.users)) setUsers(data.users);
      lastSigRef.current = nextSig;
      persistLocalData(normP, normT, normR);

      if (data.user) {
        setCurrentUser(data.user);
        localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(data.user));
      }

      if (changed && source === 'poll' && !brandNewCheck(requestsRef.current, normR)) {
        notify('Synced latest updates from Google Sheet', 'ok');
      }
    },
    [notify, persistLocalData]
  );

  function brandNewCheck(prevR, nextR) {
    const prevIds = new Set((prevR || []).filter((r) => r.status === 'Pending').map((r) => r.id));
    return (nextR || []).some((r) => r.status === 'Pending' && !prevIds.has(r.id));
  }

  const syncFromSheet = useCallback(
    async ({ silent = false, allowEmptyWarning = false } = {}) => {
      const url = gsUrlRef.current;
      const tok = tokenRef.current;
      const key = gsKeyRef.current;
      if (!url || !tok || isSyncingRef.current || isMutatingRef.current) return false;

      isSyncingRef.current = true;
      if (!silent) setSyncStatus('syncing');

      try {
        const data = await gsGetList(url, { token: tok, apiKey: key });
        if (!data.ok) {
          if (data.code === 'UNAUTHORIZED') {
            forceLogout(data.error || 'Session expired. Please sign in again.');
            return false;
          }
          throw new Error(data.error || 'Failed to sync');
        }
        const nowStr = new Date().toLocaleTimeString('en-IN', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        });
        setSyncError('');
        setLastSync(nowStr);

        if (
          allowEmptyWarning &&
          (data.projects || []).length === 0 &&
          (data.payments || []).length === 0 &&
          projectsRef.current.length > 0 &&
          userRef.current?.role === 'admin'
        ) {
          setSheetEmptyWarning(true);
          setSyncStatus('connected');
          return true;
        }
        setSheetEmptyWarning(false);
        applyServerPayload(data, silent ? 'poll' : 'manual');
        setSyncStatus('connected');
        return true;
      } catch (err) {
        setSyncStatus('error');
        setSyncError(err.message || String(err));
        if (!silent) notify('Sync failed: ' + (err.message || err), 'err');
        return false;
      } finally {
        isSyncingRef.current = false;
      }
    },
    [applyServerPayload, forceLogout, notify]
  );

  // Boot app
  useEffect(() => {
    let mounted = true;
    (async () => {
      const savedAuto = localStorage.getItem(STORAGE_KEYS.auto);
      const initialAuto = savedAuto === null ? true : savedAuto === '1';
      const initialUrl = norm(DEFAULT_SCRIPT_URL || localStorage.getItem(STORAGE_KEYS.url));
      const initialKey = norm(DEFAULT_SCRIPT_URL ? DEFAULT_API_KEY : localStorage.getItem(STORAGE_KEYS.key) || DEFAULT_API_KEY);
      const savedToken = localStorage.getItem(STORAGE_KEYS.token) || '';
      let savedUser = null;
      try {
        const uRaw = localStorage.getItem(STORAGE_KEYS.user);
        if (uRaw) savedUser = JSON.parse(uRaw);
      } catch {
        savedUser = null;
      }

      let loadedP = [];
      let loadedT = [];
      let loadedR = [];
      let loadedUsers = DEMO_USERS;

      try {
        const dRaw = localStorage.getItem(STORAGE_KEYS.data);
        if (dRaw) {
          const parsed = JSON.parse(dRaw);
          loadedP = Array.isArray(parsed.projects) ? parsed.projects.map(normalizeProject) : [];
          loadedT = Array.isArray(parsed.payments) ? parsed.payments.map(normalizePayment) : [];
        }
      } catch {}
      try {
        const rRaw = localStorage.getItem(STORAGE_KEYS.requests);
        if (rRaw) loadedR = JSON.parse(rRaw);
      } catch {}
      try {
        const duRaw = localStorage.getItem(STORAGE_KEYS.demoUsers);
        if (duRaw) loadedUsers = JSON.parse(duRaw);
      } catch {}

      if (!loadedP.length && !initialUrl) {
        try {
          const res = await fetch('/data.json');
          if (res.ok) {
            const rows = await res.json();
            loadedP = rows.map(fromExcel);
            localStorage.setItem(
              STORAGE_KEYS.data,
              JSON.stringify({ projects: loadedP, payments: loadedT })
            );
          }
        } catch {}
      }

      if (!mounted) return;
      setAutoSync(initialAuto);
      setGsUrl(initialUrl);
      setGsKey(initialKey);
      gsUrlRef.current = initialUrl;
      gsKeyRef.current = initialKey;
      setProjects(loadedP);
      setPayments(loadedT);
      setRequests(loadedR);
      setUsers(loadedUsers);
      projectsRef.current = loadedP;
      requestsRef.current = loadedR;
      lastSigRef.current = JSON.stringify([dataSignature(loadedP, loadedT), loadedR]);

      if (initialUrl && savedToken && savedUser) {
        setToken(savedToken);
        setCurrentUser(savedUser);
        tokenRef.current = savedToken;
        userRef.current = savedUser;
        await syncFromSheet({ silent: false, allowEmptyWarning: true });
      } else if (!initialUrl && savedUser) {
        setCurrentUser(savedUser);
      }
      setBootLoading(false);
    })();
    return () => {
      mounted = false;
    };
  }, [syncFromSheet]);

  // 10s polling when logged in & connected
  useEffect(() => {
    if (!gsUrl || !token || !autoSync) return;
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') {
        syncFromSheet({ silent: true });
      }
    }, POLL_INTERVAL_MS);
    const onVis = () => {
      if (document.visibilityState === 'visible') syncFromSheet({ silent: true });
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [gsUrl, token, autoSync, syncFromSheet]);

  /* ================= Scoped Data for Current User ================= */
  const visibleProjects = useMemo(
    () => (isLive ? projects : scopeProjectsForUser(projects, currentUser)),
    [isLive, projects, currentUser]
  );

  const visibleProjectIds = useMemo(
    () => new Set(visibleProjects.map((p) => p.id)),
    [visibleProjects]
  );

  const visiblePayments = useMemo(
    () => (isLive ? payments : isApprover ? payments : payments.filter((t) => visibleProjectIds.has(t.projectId))),
    [isLive, isApprover, payments, visibleProjectIds]
  );

  const visibleRequests = useMemo(() => {
    if (isLive || isApprover) return requests;
    const email = norm(currentUser?.email).toLowerCase();
    return requests.filter(
      (r) => visibleProjectIds.has(r.projectId) || norm(r.submittedByEmail).toLowerCase() === email
    );
  }, [isLive, isApprover, requests, visibleProjectIds, currentUser]);

  const bdeOptions = useMemo(() => buildCountOptions(visibleProjects, 'bde'), [visibleProjects]);
  const bdmOptions = useMemo(() => buildCountOptions(visibleProjects, 'bdm'), [visibleProjects]);
  const allBdeNames = useMemo(() => buildCountOptions(projects, 'bde').map((o) => o.value), [projects]);
  const allBdmNames = useMemo(() => buildCountOptions(projects, 'bdm').map((o) => o.value), [projects]);
  const statusOptions = useMemo(
    () => buildCountOptions(visibleProjects, 'status', STATUS_LIST),
    [visibleProjects]
  );
  const pendingCount = useMemo(
    () => visibleProjects.filter((p) => num(p.balance) > 0).length,
    [visibleProjects]
  );
  const pendingRequestsCount = useMemo(
    () => visibleRequests.filter((r) => r.status === 'Pending').length,
    [visibleRequests]
  );

  /* ================= Auth Handlers ================= */
  const handleSaveSheetUrl = (url, key) => {
    setGsUrl(url);
    setGsKey(key);
    gsUrlRef.current = url;
    gsKeyRef.current = key;
    localStorage.setItem(STORAGE_KEYS.url, url);
    localStorage.setItem(STORAGE_KEYS.key, key);
    setAuthError('');
    notify('Google Sheet URL saved! Now sign in with your email & password.', 'ok');
  };

  const handleLogin = async (email, password) => {
    setAuthError('');
    if (!gsUrl) {
      // Demo fallback if no Sheet URL configured
      const found = users.find((u) => norm(u.email).toLowerCase() === email.toLowerCase());
      if (found) {
        handleDemoLogin(found);
        return;
      }
      setAuthError('Connect your Google Sheet Web App URL (gear icon) or pick a quick preview role below.');
      return;
    }

    setAuthLoading(true);
    try {
      const res = await gsPost(
        gsUrl,
        { action: 'login', email, password },
        { apiKey: gsKey }
      );
      if (!res.ok) {
        const msg = String(res.error || '');
        if (/unknown action:\s*login/i.test(msg)) {
          setAuthError(
            'Backend is still running the old Apps Script version. Update Code.gs to V9, run setupSheets(), then Deploy → Manage deployments → Edit → Version: New version → Deploy.'
          );
        } else {
          setAuthError(msg || 'Invalid email or password.');
        }
        return;
      }
      setToken(res.token);
      tokenRef.current = res.token;
      setCurrentUser(res.user);
      userRef.current = res.user;
      localStorage.setItem(STORAGE_KEYS.token, res.token);
      localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(res.user));
      applyServerPayload(res, 'manual');
      setSyncStatus('connected');
      setLastSync(
        new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
      );
      setActiveTab('dashboard');
      notify(`Welcome, ${res.user.name}!`, 'ok');
    } catch (err) {
      setAuthError('Could not connect to Google Sheet: ' + (err.message || err));
    } finally {
      setAuthLoading(false);
    }
  };

  const handleDemoLogin = (userObj) => {
    setAuthError('');
    setCurrentUser(userObj);
    userRef.current = userObj;
    localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(userObj));
    setActiveTab('dashboard');
    notify(`Signed in as ${userObj.name} (Offline Preview)`, 'info');
  };

  const handleLogout = async () => {
    if (gsUrl && token) {
      try {
        await gsPost(gsUrl, { action: 'logout' }, { token, apiKey: gsKey });
      } catch {}
    }
    forceLogout('');
    setActiveTab('dashboard');
    notify('Signed out', 'info');
  };

  const handleChangeOwnPassword = async (currentPassword, newPassword) => {
    if (!gsUrl) {
      notify('Connect Google Sheet first to manage real passwords.', 'warn');
      return true;
    }
    setPasswordSaving(true);
    try {
      const res = await gsPost(
        gsUrl,
        { action: 'changeOwnPassword', currentPassword, newPassword },
        { token, apiKey: gsKey }
      );
      if (!res.ok) {
        notify(res.error || 'Could not update password', 'err');
        return false;
      }
      notify('Password updated successfully!', 'ok');
      return true;
    } catch (err) {
      notify('Error: ' + (err.message || err), 'err');
      return false;
    } finally {
      setPasswordSaving(false);
    }
  };

  /* ================= Sheet Connection (Admin) ================= */
  const handleConnect = async (url, key) => {
    setGsUrl(url);
    setGsKey(key);
    gsUrlRef.current = url;
    gsKeyRef.current = key;
    localStorage.setItem(STORAGE_KEYS.url, url);
    localStorage.setItem(STORAGE_KEYS.key, key);
    if (!token) {
      forceLogout('Sheet URL updated. Please sign in with your Google Sheet account.');
      return;
    }
    await syncFromSheet({ silent: false, allowEmptyWarning: true });
  };

  const handleDisconnect = () => {
    setConfirmState({
      open: true,
      title: 'Disconnect Google Sheet?',
      message: 'Live sync will stop and you will return to Offline Preview mode.',
      confirmLabel: 'Disconnect',
      danger: true,
      onConfirm: () => {
        setConfirmState({ open: false });
        localStorage.removeItem(STORAGE_KEYS.url);
        localStorage.removeItem(STORAGE_KEYS.key);
        localStorage.removeItem(STORAGE_KEYS.token);
        setGsUrl('');
        setGsKey('');
        setToken('');
        setSyncStatus('idle');
        setSyncError('');
        setSheetEmptyWarning(false);
        setLastSync('');
        notify('Disconnected from Google Sheet', 'info');
      },
    });
  };

  const handlePushLocal = () => {
    if (!gsUrl || !isAdmin) return;
    setConfirmState({
      open: true,
      title: 'Upload Local Data to Google Sheet?',
      message: `Upload ${projects.length} projects and ${payments.length} payments to your Google Sheet (merge mode)?`,
      confirmLabel: `Upload ${projects.length} Projects`,
      onConfirm: async () => {
        setConfirmState({ open: false });
        isMutatingRef.current = true;
        setSyncStatus('syncing');
        try {
          const res = await gsPost(
            gsUrl,
            { action: 'bulkPush', replace: false, projects, payments },
            { token, apiKey: gsKey }
          );
          if (!res.ok) throw new Error(res.error || 'Upload failed');
          applyServerPayload(res, 'mutation');
          setSheetEmptyWarning(false);
          setSyncStatus('connected');
          notify(`Uploaded ${projects.length} projects to Google Sheet`, 'ok');
        } catch (err) {
          setSyncStatus('error');
          notify('Upload failed: ' + (err.message || err), 'err');
        } finally {
          isMutatingRef.current = false;
        }
      },
    });
  };

  /* ================= Approval Request Handlers ================= */
  const handleSubmitRequest = async (reqData) => {
    if (!isLive) {
      const newReq = {
        id: uid('R'),
        ...reqData,
        submittedById: currentUser?.id || '',
        submittedByName: currentUser?.name || '',
        submittedByEmail: currentUser?.email || '',
        submittedAt: new Date().toISOString(),
        status: 'Pending',
        reviewedByName: '',
        reviewedByEmail: '',
        reviewedAt: '',
        reviewNote: '',
      };
      const nextR = [newReq, ...requests];
      setRequests(nextR);
      persistLocalData(projects, payments, nextR);
      notify('Collection request sent to Accountant / Sales Head! (Demo mode)', 'ok');
      return true;
    }

    isMutatingRef.current = true;
    setPaymentSaving(true);
    setSyncStatus('syncing');
    try {
      const res = await gsPost(
        gsUrl,
        { action: 'submitCollectionRequest', request: reqData },
        { token, apiKey: gsKey }
      );
      if (!res.ok) {
        if (res.code === 'UNAUTHORIZED') { forceLogout(res.error); return false; }
        throw new Error(res.error || 'Failed to submit request');
      }
      applyServerPayload(res, 'mutation');
      setSyncStatus('connected');
      notify('Collection request sent to Accountant & Sales Head for approval!', 'ok');
      return true;
    } catch (err) {
      setSyncStatus('error');
      notify('Error: ' + (err.message || err), 'err');
      return false;
    } finally {
      isMutatingRef.current = false;
      setPaymentSaving(false);
    }
  };

  const handleApproveRequest = async (req, reviewNote = '') => {
    if (!isApprover) return;
    setProcessingReqId(req.id);
    if (!isLive) {
      const nowIso = new Date().toISOString();
      const payRec = {
        id: uid('T'),
        projectId: req.projectId,
        date: req.date,
        amount: num(req.amount),
        mode: req.mode,
        note: req.note ? `${req.note} (Req by ${req.submittedByName})` : `Req by ${req.submittedByName}`,
        customer: req.customer,
        bde: req.bde,
        bdm: req.bdm,
        approvedBy: currentUser?.name || '',
        requestId: req.id,
        updatedAt: nowIso,
      };
      const nextT = [...payments, payRec];
      const nextP = projects.map((p) =>
        p.id === req.projectId
          ? {
              ...p,
              received: num(p.received) + num(req.amount),
              balance: Math.max(0, num(p.balance) - num(req.amount)),
            }
          : p
      );
      const nextR = requests.map((r) =>
        r.id === req.id
          ? {
              ...r,
              status: 'Approved',
              reviewedByName: currentUser?.name || '',
              reviewedByEmail: currentUser?.email || '',
              reviewedAt: nowIso,
              reviewNote,
            }
          : r
      );
      setProjects(nextP);
      setPayments(nextT);
      setRequests(nextR);
      persistLocalData(nextP, nextT, nextR);
      setProcessingReqId('');
      notify(`Approved ${money(req.amount)} for ${req.customer}! (Demo mode)`, 'ok');
      return;
    }

    isMutatingRef.current = true;
    setSyncStatus('syncing');
    try {
      const res = await gsPost(
        gsUrl,
        { action: 'approveRequest', id: req.id, reviewNote },
        { token, apiKey: gsKey }
      );
      if (!res.ok) {
        if (res.code === 'UNAUTHORIZED') { forceLogout(res.error); return; }
        throw new Error(res.error || 'Approval failed');
      }
      applyServerPayload(res, 'mutation');
      setSyncStatus('connected');
      notify(`Approved & updated Google Sheet: ${money(req.amount)} (${req.customer})`, 'ok');
    } catch (err) {
      setSyncStatus('error');
      notify('Error: ' + (err.message || err), 'err');
    } finally {
      isMutatingRef.current = false;
      setProcessingReqId('');
    }
  };

  const handleRejectRequest = async (req, reviewNote = '') => {
    if (!isApprover) return;
    setProcessingReqId(req.id);
    if (!isLive) {
      const nowIso = new Date().toISOString();
      const nextR = requests.map((r) =>
        r.id === req.id
          ? {
              ...r,
              status: 'Rejected',
              reviewedByName: currentUser?.name || '',
              reviewedByEmail: currentUser?.email || '',
              reviewedAt: nowIso,
              reviewNote,
            }
          : r
      );
      setRequests(nextR);
      persistLocalData(projects, payments, nextR);
      setProcessingReqId('');
      notify(`Rejected request for ${req.customer} (Demo mode)`, 'warn');
      return;
    }

    isMutatingRef.current = true;
    setSyncStatus('syncing');
    try {
      const res = await gsPost(
        gsUrl,
        { action: 'rejectRequest', id: req.id, reviewNote },
        { token, apiKey: gsKey }
      );
      if (!res.ok) {
        if (res.code === 'UNAUTHORIZED') { forceLogout(res.error); return; }
        throw new Error(res.error || 'Reject failed');
      }
      applyServerPayload(res, 'mutation');
      setSyncStatus('connected');
      notify(`Rejected collection request for ${req.customer}`, 'warn');
    } catch (err) {
      setSyncStatus('error');
      notify('Error: ' + (err.message || err), 'err');
    } finally {
      isMutatingRef.current = false;
      setProcessingReqId('');
    }
  };

  /* ================= Direct Payment CRUD (Approvers only) ================= */
  const handleAddPayment = async (payData) => {
    if (!isApprover) return handleSubmitRequest(payData);
    const payment = { ...payData, id: uid('T'), approvedBy: currentUser?.name || '', updatedAt: new Date().toISOString() };

    if (!isLive) {
      const nextT = [...payments, payment];
      const nextP = projects.map((x) =>
        x.id === payment.projectId
          ? { ...x, received: num(x.received) + num(payment.amount), balance: Math.max(0, num(x.balance) - num(payment.amount)) }
          : x
      );
      setProjects(nextP);
      setPayments(nextT);
      persistLocalData(nextP, nextT, requests);
      notify('Verified collection saved (Demo mode)', 'ok');
      return true;
    }

    isMutatingRef.current = true;
    setPaymentSaving(true);
    setSyncStatus('syncing');
    try {
      const res = await gsPost(gsUrl, { action: 'addPayment', payment }, { token, apiKey: gsKey });
      if (!res.ok) {
        if (res.code === 'UNAUTHORIZED') { forceLogout(res.error); return false; }
        throw new Error(res.error || 'Save failed');
      }
      applyServerPayload(res, 'mutation');
      setSyncStatus('connected');
      notify('Verified collection posted to Google Sheet', 'ok');
      return true;
    } catch (err) {
      setSyncStatus('error');
      notify('Error: ' + (err.message || err), 'err');
      return false;
    } finally {
      isMutatingRef.current = false;
      setPaymentSaving(false);
    }
  };

  const handleDeletePayment = (t) => {
    if (!isApprover) return;
    setConfirmState({
      open: true,
      title: 'Delete Approved Transaction?',
      message: `Delete this ${money(t.amount)} payment and reverse its balance on the project?`,
      confirmLabel: 'Delete & Reverse',
      danger: true,
      onConfirm: async () => {
        setConfirmState({ open: false });
        if (!isLive) {
          const nextT = payments.filter((x) => x.id !== t.id);
          const nextP = projects.map((p) =>
            p.id === t.projectId
              ? { ...p, received: Math.max(0, num(p.received) - num(t.amount)), balance: num(p.balance) + num(t.amount) }
              : p
          );
          setProjects(nextP);
          setPayments(nextT);
          persistLocalData(nextP, nextT, requests);
          notify('Transaction deleted (Demo mode)', 'ok');
          return;
        }
        isMutatingRef.current = true;
        setSyncStatus('syncing');
        try {
          const res = await gsPost(gsUrl, { action: 'deletePayment', id: t.id }, { token, apiKey: gsKey });
          if (!res.ok) throw new Error(res.error || 'Delete failed');
          applyServerPayload(res, 'mutation');
          setSyncStatus('connected');
          notify('Transaction deleted & balance reversed in Google Sheet', 'ok');
        } catch (err) {
          setSyncStatus('error');
          notify('Error: ' + (err.message || err), 'err');
        } finally {
          isMutatingRef.current = false;
        }
      },
    });
  };

  /* ================= Project CRUD ================= */
  const handleSaveProject = async (data) => {
    const isEdit = Boolean(data.id);
    const project = { ...data, id: data.id || uid('P') };
    if (!isLive) {
      const next = isEdit ? projects.map((x) => (x.id === project.id ? project : x)) : [...projects, project];
      setProjects(next);
      persistLocalData(next, payments, requests);
      setProjectModalOpen(false);
      notify(isEdit ? 'Project updated (Demo mode)' : 'Project added (Demo mode)', 'ok');
      return;
    }

    isMutatingRef.current = true;
    setModalSaving(true);
    setSyncStatus('syncing');
    try {
      const res = await gsPost(
        gsUrl,
        isEdit ? { action: 'updateProject', id: project.id, project } : { action: 'addProject', project },
        { token, apiKey: gsKey }
      );
      if (!res.ok) {
        if (res.code === 'UNAUTHORIZED') { forceLogout(res.error); return; }
        if (res.code === 'NOT_FOUND') {
          applyServerPayload(res, 'mutation');
          setModalConflict({ message: 'Project was deleted in Google Sheet.', canReload: false });
          return;
        }
        throw new Error(res.error || 'Save failed');
      }
      applyServerPayload(res, 'mutation');
      setProjectModalOpen(false);
      setSyncStatus('connected');
      notify(isEdit ? 'Project updated in Google Sheet' : 'Project added to Google Sheet', 'ok');
    } catch (err) {
      setSyncStatus('error');
      notify('Error: ' + (err.message || err), 'err');
    } finally {
      isMutatingRef.current = false;
      setModalSaving(false);
    }
  };

  const handleQuickStatusSave = async (id, nextStatus) => {
    const p = projects.find((x) => x.id === id);
    if (!p) return;
    const updated = { ...p, status: nextStatus };
    if (!isLive) {
      const next = projects.map((x) => (x.id === id ? updated : x));
      setProjects(next);
      persistLocalData(next, payments, requests);
      setStatusProject(null);
      notify('Status updated (Demo mode)', 'ok');
      return;
    }
    isMutatingRef.current = true;
    setStatusSaving(true);
    setSyncStatus('syncing');
    try {
      const res = await gsPost(gsUrl, { action: 'updateProject', id, project: updated }, { token, apiKey: gsKey });
      if (!res.ok) throw new Error(res.error || 'Status update failed');
      applyServerPayload(res, 'mutation');
      setStatusProject(null);
      setSyncStatus('connected');
      notify('Status updated in Google Sheet', 'ok');
    } catch (err) {
      setSyncStatus('error');
      notify('Error: ' + (err.message || err), 'err');
    } finally {
      isMutatingRef.current = false;
      setStatusSaving(false);
    }
  };

  const handleDeleteProject = (p) => {
    if (!isAdmin) return;
    const linked = payments.filter((t) => t.projectId === p.id).length;
    setConfirmState({
      open: true,
      title: 'Delete Project?',
      message: `Delete "${p.customer || p.id}"?${linked ? `\n\nThis will also remove ${linked} linked payment(s).` : ''}`,
      confirmLabel: 'Delete Project',
      danger: true,
      onConfirm: async () => {
        setConfirmState({ open: false });
        if (!isLive) {
          const nextP = projects.filter((x) => x.id !== p.id);
          const nextT = payments.filter((t) => t.projectId !== p.id);
          setProjects(nextP);
          setPayments(nextT);
          persistLocalData(nextP, nextT, requests);
          setProjectModalOpen(false);
          notify('Project deleted (Demo mode)', 'ok');
          return;
        }
        isMutatingRef.current = true;
        setSyncStatus('syncing');
        try {
          const res = await gsPost(gsUrl, { action: 'deleteProject', id: p.id, deletePayments: true }, { token, apiKey: gsKey });
          if (!res.ok) throw new Error(res.error || 'Delete failed');
          applyServerPayload(res, 'mutation');
          setProjectModalOpen(false);
          setSyncStatus('connected');
          notify('Project deleted from Google Sheet', 'ok');
        } catch (err) {
          setSyncStatus('error');
          notify('Delete failed: ' + (err.message || err), 'err');
        } finally {
          isMutatingRef.current = false;
        }
      },
    });
  };

  /* ================= User Management CRUD (Admin only) ================= */
  const handleCreateUser = async (userData) => {
    if (!isLive) {
      const nu = { id: uid('U'), ...userData, active: true, createdAt: new Date().toISOString() };
      const next = [...users, nu];
      setUsers(next);
      localStorage.setItem(STORAGE_KEYS.demoUsers, JSON.stringify(next));
      notify(`Created demo user: ${nu.name}`, 'ok');
      return true;
    }
    setUserSaving(true);
    try {
      const res = await gsPost(gsUrl, { action: 'createUser', user: userData }, { token, apiKey: gsKey });
      if (!res.ok) { notify(res.error || 'Could not create user', 'err'); return false; }
      applyServerPayload(res, 'mutation');
      notify(`Account created for ${userData.name} (${userData.email})`, 'ok');
      return true;
    } catch (err) {
      notify('Error: ' + (err.message || err), 'err');
      return false;
    } finally {
      setUserSaving(false);
    }
  };

  const handleUpdateUser = async (id, patch) => {
    if (!isLive) {
      const next = users.map((u) => (u.id === id ? { ...u, ...patch } : u));
      setUsers(next);
      localStorage.setItem(STORAGE_KEYS.demoUsers, JSON.stringify(next));
      notify('User updated (Demo mode)', 'ok');
      return true;
    }
    setUserSaving(true);
    try {
      const res = await gsPost(gsUrl, { action: 'updateUser', id, user: patch }, { token, apiKey: gsKey });
      if (!res.ok) { notify(res.error || 'Update failed', 'err'); return false; }
      applyServerPayload(res, 'mutation');
      notify('User account updated', 'ok');
      return true;
    } catch (err) {
      notify('Error: ' + (err.message || err), 'err');
      return false;
    } finally {
      setUserSaving(false);
    }
  };

  const handleDeleteUser = (u) => {
    setConfirmState({
      open: true,
      title: 'Delete User Account?',
      message: `Remove login access for "${u.name}" (${u.email})?`,
      confirmLabel: 'Delete User',
      danger: true,
      onConfirm: async () => {
        setConfirmState({ open: false });
        if (!isLive) {
          const next = users.filter((x) => x.id !== u.id);
          setUsers(next);
          localStorage.setItem(STORAGE_KEYS.demoUsers, JSON.stringify(next));
          notify('User deleted (Demo mode)', 'ok');
          return;
        }
        setUserSaving(true);
        try {
          const res = await gsPost(gsUrl, { action: 'deleteUser', id: u.id }, { token, apiKey: gsKey });
          if (!res.ok) { notify(res.error || 'Delete failed', 'err'); return; }
          applyServerPayload(res, 'mutation');
          notify('User removed from Google Sheet', 'ok');
        } catch (err) {
          notify('Error: ' + (err.message || err), 'err');
        } finally {
          setUserSaving(false);
        }
      },
    });
  };

  const handleRestoreBackup = (rawProjects, rawPayments) => {
    if (!isAdmin) return;
    setConfirmState({
      open: true,
      title: 'Restore Backup?',
      message: `Replace data with ${rawProjects.length} projects and ${rawPayments.length} payments?`,
      confirmLabel: 'Restore Data',
      danger: true,
      onConfirm: async () => {
        setConfirmState({ open: false });
        const normP = rawProjects.map(normalizeProject);
        const normT = rawPayments.map(normalizePayment);
        if (!isLive) {
          setProjects(normP);
          setPayments(normT);
          persistLocalData(normP, normT, requests);
          notify('Backup restored (Demo mode)', 'ok');
          return;
        }
        isMutatingRef.current = true;
        setSyncStatus('syncing');
        try {
          const res = await gsPost(gsUrl, { action: 'bulkPush', replace: true, projects: normP, payments: normT }, { token, apiKey: gsKey });
          if (!res.ok) throw new Error(res.error || 'Restore failed');
          applyServerPayload(res, 'mutation');
          setSyncStatus('connected');
          notify('Backup restored to Google Sheet', 'ok');
        } catch (err) {
          setSyncStatus('error');
          notify('Restore failed: ' + (err.message || err), 'err');
        } finally {
          isMutatingRef.current = false;
        }
      },
    });
  };

  if (bootLoading) {
    return (
      <div className="min-h-screen bg-[#f4f6fa] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-slate-500">
          <div className="h-9 w-9 animate-spin rounded-full border-4 border-slate-200 border-t-amber-500" />
          <span className="text-sm font-semibold">Loading ECHONIX Collection Control…</span>
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <>
        <LoginView
          gsUrl={gsUrl}
          gsKey={gsKey}
          onSaveSheetUrl={handleSaveSheetUrl}
          onLogin={handleLogin}
          onDemoLogin={handleDemoLogin}
          authLoading={authLoading}
          authError={authError}
        />
        <Toasts toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  const syncLabel =
    syncStatus === 'connected'
      ? `Synced (${visibleProjects.length})`
      : syncStatus === 'syncing'
      ? 'Syncing…'
      : syncStatus === 'error'
      ? 'Sync Error'
      : 'Offline Preview';

  return (
    <div className="min-h-screen bg-[#f4f6fa]">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        currentUser={currentUser}
        projectCount={visibleProjects.length}
        pendingCount={pendingCount}
        pendingRequestsCount={pendingRequestsCount}
        syncStatus={syncStatus}
        lastSync={lastSync}
        onAddProject={() => { setEditingProject(null); setModalConflict(null); setProjectModalOpen(true); }}
        onExportCSV={() => exportProjectsCSV(visibleProjects)}
        onOpenPassword={() => setPasswordModalOpen(true)}
        onLogout={handleLogout}
      />

      <div className="lg:pl-64 flex flex-col min-h-screen">
        <TopBar
          activeTab={activeTab}
          onOpenMenu={() => setMobileMenuOpen(true)}
          currentUser={currentUser}
          pendingRequestsCount={pendingRequestsCount}
          syncStatus={syncStatus}
          syncLabel={syncLabel}
          onSyncNow={() => syncFromSheet({ silent: false })}
          onOpenSync={() => setActiveTab('sync')}
          onOpenApprovals={() => setActiveTab('approvals')}
          onAddProject={() => { setEditingProject(null); setModalConflict(null); setProjectModalOpen(true); }}
          gsUrl={gsUrl}
        />

        <main className="flex-1 px-4 py-5 sm:px-6 lg:px-8 max-w-[1600px] w-full mx-auto">
          {activeTab === 'dashboard' && (
            <DashboardView
              projects={visibleProjects}
              payments={visiblePayments}
              requests={visibleRequests}
              currentUser={currentUser}
              filters={dashFilters}
              onChangeFilter={(k, v) => setDashFilters((f) => ({ ...f, [k]: v }))}
              onOpenApprovals={() => setActiveTab('approvals')}
              bdeOptions={bdeOptions}
              bdmOptions={bdmOptions}
              statusOptions={statusOptions}
            />
          )}

          {activeTab === 'approvals' && (
            <ApprovalsView
              requests={visibleRequests}
              projects={visibleProjects}
              currentUser={currentUser}
              isApprover={isApprover}
              processingId={processingReqId}
              onApprove={handleApproveRequest}
              onReject={handleRejectRequest}
            />
          )}

          {activeTab === 'projects' && (
            <ProjectsView
              projects={visibleProjects}
              bdeOptions={bdeOptions}
              bdmOptions={bdmOptions}
              statusOptions={statusOptions}
              canAdd={isAdmin}
              canEdit={isApprover}
              canDelete={isAdmin}
              onAdd={() => { setEditingProject(null); setModalConflict(null); setProjectModalOpen(true); }}
              onEdit={(p) => { setEditingProject(p); setModalConflict(null); setProjectModalOpen(true); }}
              onQuickStatus={(p) => setStatusProject(p)}
              onDelete={handleDeleteProject}
              onRequestCollection={(p) => {
                setPreselectedCollectId(p.id);
                setActiveTab('collections');
              }}
            />
          )}

          {activeTab === 'collections' && (
            <CollectionsView
              projects={visibleProjects}
              payments={visiblePayments}
              requests={visibleRequests}
              currentUser={currentUser}
              preselectedProjectId={preselectedCollectId}
              bdeOptions={bdeOptions}
              bdmOptions={bdmOptions}
              saving={paymentSaving}
              onAddPayment={handleAddPayment}
              onSubmitRequest={handleSubmitRequest}
              onDeletePayment={handleDeletePayment}
              onOpenApprovals={() => setActiveTab('approvals')}
            />
          )}

          {activeTab === 'whatsapp' && (
            <WhatsAppView
              projects={visibleProjects}
              payments={visiblePayments}
              bdeOptions={bdeOptions}
              bdmOptions={bdmOptions}
              statusOptions={statusOptions}
              onNotify={notify}
            />
          )}

          {activeTab === 'ageing' && <AgeingView projects={visibleProjects} />}

          {activeTab === 'users' && isAdmin && (
            <UsersView
              users={users}
              currentUser={currentUser}
              bdeNames={allBdeNames}
              bdmNames={allBdmNames}
              saving={userSaving}
              onCreateUser={handleCreateUser}
              onUpdateUser={handleUpdateUser}
              onDeleteUser={handleDeleteUser}
            />
          )}

          {activeTab === 'sync' && isAdmin && (
            <SyncBackupView
              gsUrl={gsUrl}
              gsKey={gsKey}
              autoSync={autoSync}
              syncStatus={syncStatus}
              syncError={syncError}
              lastSync={lastSync}
              sheetEmptyWarning={sheetEmptyWarning}
              projects={projects}
              payments={payments}
              onConnect={handleConnect}
              onSyncNow={() => syncFromSheet({ silent: false })}
              onPushLocal={handlePushLocal}
              onDisconnect={handleDisconnect}
              onToggleAutoSync={(val) => {
                setAutoSync(val);
                localStorage.setItem(STORAGE_KEYS.auto, val ? '1' : '0');
              }}
              onRestoreBackup={handleRestoreBackup}
              onNotify={notify}
            />
          )}
        </main>
      </div>

      <ProjectModal
        open={projectModalOpen}
        project={editingProject}
        bdeNames={allBdeNames}
        bdmNames={allBdmNames}
        statusOptions={statusOptions.map((o) => o.value)}
        saving={modalSaving}
        conflictBanner={modalConflict}
        onReloadLatest={() => {
          const latest = projects.find((p) => p.id === editingProject?.id);
          if (latest) setEditingProject({ ...latest });
          setModalConflict(null);
          notify('Loaded latest version from Google Sheet', 'ok');
        }}
        onSave={handleSaveProject}
        onDelete={handleDeleteProject}
        onClose={() => { setProjectModalOpen(false); setModalConflict(null); }}
      />

      <StatusModal
        project={statusProject}
        statusOptions={statusOptions.map((o) => o.value)}
        saving={statusSaving}
        onSave={handleQuickStatusSave}
        onClose={() => setStatusProject(null)}
      />

      <PasswordModal
        open={passwordModalOpen}
        saving={passwordSaving}
        onSave={handleChangeOwnPassword}
        onClose={() => setPasswordModalOpen(false)}
      />

      <ConfirmModal
        open={confirmState.open}
        title={confirmState.title}
        message={confirmState.message}
        confirmLabel={confirmState.confirmLabel}
        danger={confirmState.danger}
        onConfirm={confirmState.onConfirm}
        onCancel={() => setConfirmState({ open: false })}
      />

      <Toasts toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
