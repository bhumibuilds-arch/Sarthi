// offlineStorage.js
// Persistent Browser IndexedDB Storage for FloodWatch NDRF Offline Rescue Mode
// Manages offline packages, vector geometries, offline field reports, and automatic sync.

const DB_NAME = 'FloodWatch_OfflineDB';
const DB_VERSION = 1;

let dbInstance = null;

/**
 * Initializes and returns the IndexedDB database instance
 */
export function initOfflineDB() {
  return new Promise((resolve, reject) => {
    if (dbInstance) {
      resolve(dbInstance);
      return;
    }

    if (typeof window === 'undefined' || !window.indexedDB) {
      reject(new Error('IndexedDB is not supported in this browser environment.'));
      return;
    }

    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = event.target.result;

      // 1. Store for Regional Offline Packages (Vector map, roads, inundation polygons)
      if (!db.objectStoreNames.contains('offline_packages')) {
        db.createObjectStore('offline_packages', { keyPath: 'regionId' });
      }

      // 2. Store for Field Reports created offline
      if (!db.objectStoreNames.contains('field_reports')) {
        const reportStore = db.createObjectStore('field_reports', { keyPath: 'reportId' });
        reportStore.createIndex('syncStatus', 'syncStatus', { unique: false });
        reportStore.createIndex('timestamp', 'timestamp', { unique: false });
      }

      // 3. Store for Saved / Precalculated Routes
      if (!db.objectStoreNames.contains('saved_routes')) {
        db.createObjectStore('saved_routes', { keyPath: 'planId' });
      }

      // 4. Store for App Metadata & Preferences
      if (!db.objectStoreNames.contains('app_metadata')) {
        db.createObjectStore('app_metadata', { keyPath: 'key' });
      }
    };

    request.onsuccess = (event) => {
      dbInstance = event.target.result;
      resolve(dbInstance);
    };

    request.onerror = (event) => {
      console.error('[IndexedDB] Initialization error:', event.target.error);
      reject(event.target.error);
    };
  });
}

/**
 * Helper to perform an IndexedDB transaction
 */
async function performTx(storeName, mode, callback) {
  const db = await initOfflineDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, mode);
    const store = tx.objectStore(storeName);
    let result = null;

    callback(store, (res) => {
      result = res;
    });

    tx.oncomplete = () => resolve(result);
    tx.onerror = (event) => {
      console.error(`[IndexedDB] Transaction error on ${storeName}:`, event.target.error);
      reject(event.target.error);
    };
  });
}

// ==========================================
// REGIONAL OFFLINE PACKAGE MANAGEMENT
// ==========================================

/**
 * Saves a regional package for offline rescue operations
 */
export async function saveOfflinePackage(packageData) {
  if (!packageData || !packageData.regionId) {
    throw new Error('Invalid package data: regionId is required');
  }

  const enhanced = {
    ...packageData,
    savedAt: new Date().toISOString(),
    isReadyOffline: true
  };

  await performTx('offline_packages', 'readwrite', (store) => {
    store.put(enhanced);
  });

  return enhanced;
}

/**
 * Retrieves a regional package from local IndexedDB
 */
export async function getOfflinePackage(regionId) {
  return performTx('offline_packages', 'readonly', (store, finish) => {
    const req = store.get(regionId);
    req.onsuccess = () => finish(req.result || null);
  });
}

/**
 * Retrieves all stored regional packages
 */
export async function getAllOfflinePackages() {
  return performTx('offline_packages', 'readonly', (store, finish) => {
    const req = store.getAll();
    req.onsuccess = () => finish(req.result || []);
  });
}

/**
 * Deletes a regional package from local IndexedDB
 */
export async function deleteOfflinePackage(regionId) {
  return performTx('offline_packages', 'readwrite', (store) => {
    store.delete(regionId);
  });
}

// ==========================================
// OFFLINE FIELD REPORTING
// ==========================================

/**
 * Saves or updates a field report locally in IndexedDB
 */
export async function saveFieldReportLocally(report) {
  const now = new Date();
  const timeFormatted = now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false }) + ' IST';
  const dateFormatted = now.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

  const reportId = report.reportId || `REP-OFFLINE-${Date.now().toString(36).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`;

  const localReport = {
    ...report,
    reportId,
    createdAt: report.createdAt || `${dateFormatted}, ${timeFormatted}`,
    timestamp: report.timestamp || Date.now(),
    syncStatus: report.syncStatus || 'saved_offline', // 'saved_offline' | 'pending' | 'syncing' | 'synced' | 'failed'
    syncedAt: report.syncedAt || null,
    syncAttempts: report.syncAttempts || 0,
    lastSyncError: null
  };

  await performTx('field_reports', 'readwrite', (store) => {
    store.put(localReport);
  });

  return localReport;
}

/**
 * Retrieves all field reports stored in IndexedDB
 */
export async function getAllFieldReports() {
  return performTx('field_reports', 'readonly', (store, finish) => {
    const req = store.getAll();
    req.onsuccess = () => {
      const list = req.result || [];
      // Sort newest first
      list.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
      finish(list);
    };
  });
}

/**
 * Retrieves only pending or unsynchronized field reports
 */
export async function getPendingFieldReports() {
  const all = await getAllFieldReports();
  return all.filter((r) => r.syncStatus !== 'synced');
}

/**
 * Updates status of a field report in IndexedDB
 */
export async function updateReportSyncStatus(reportId, newStatus, extra = {}) {
  const db = await initOfflineDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('field_reports', 'readwrite');
    const store = tx.objectStore('field_reports');
    const getReq = store.get(reportId);

    getReq.onsuccess = () => {
      const report = getReq.result;
      if (report) {
        report.syncStatus = newStatus;
        if (extra.syncedAt) report.syncedAt = extra.syncedAt;
        if (extra.lastSyncError) report.lastSyncError = extra.lastSyncError;
        report.syncAttempts = (report.syncAttempts || 0) + 1;
        store.put(report);
      }
    };

    tx.oncomplete = () => resolve(true);
    tx.onerror = (e) => reject(e.target.error);
  });
}

/**
 * Deletes a field report from local IndexedDB
 */
export async function deleteFieldReport(reportId) {
  return performTx('field_reports', 'readwrite', (store) => {
    store.delete(reportId);
  });
}

// ==========================================
// AUTOMATIC SYNCHRONIZATION
// ==========================================

/**
 * Synchronizes all pending local field reports with the backend server.
 * Returns { success, syncedCount, failedCount, results }
 */
export async function synchronizePendingReports(apiBase = '/api') {
  const pending = await getPendingFieldReports();

  if (pending.length === 0) {
    return {
      success: true,
      syncedCount: 0,
      failedCount: 0,
      message: 'All local field reports are already synchronized.'
    };
  }

  // Mark all pending as 'syncing'
  for (const report of pending) {
    await updateReportSyncStatus(report.reportId, 'syncing');
  }

  try {
    const response = await fetch(`${apiBase}/field-reports`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reports: pending })
    });

    if (!response.ok) {
      throw new Error(`Server returned HTTP ${response.status}: ${response.statusText}`);
    }

    const data = await response.json();
    const now = new Date();
    const syncTime = now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false }) + ' IST';

    // Mark as synced in local DB
    for (const report of pending) {
      await updateReportSyncStatus(report.reportId, 'synced', { syncedAt: syncTime });
    }

    return {
      success: true,
      syncedCount: pending.length,
      failedCount: 0,
      timestamp: syncTime,
      serverMessage: data.message || 'Field reports successfully uploaded to NDRF control room.'
    };
  } catch (err) {
    console.error('[OfflineSync] Sync failed:', err);
    // Mark as failed so user can inspect and retry
    for (const report of pending) {
      await updateReportSyncStatus(report.reportId, 'failed', {
        lastSyncError: err.message || 'Network connection unavailable.'
      });
    }

    return {
      success: false,
      syncedCount: 0,
      failedCount: pending.length,
      error: err.message || 'Sync failed due to network connectivity issues.'
    };
  }
}

// ==========================================
// SAVED ROUTES MANAGEMENT
// ==========================================

export async function saveRoutePlan(routePlan) {
  if (!routePlan || !routePlan.planId) {
    throw new Error('planId is required to save route');
  }
  await performTx('saved_routes', 'readwrite', (store) => {
    store.put({
      ...routePlan,
      savedAt: new Date().toISOString()
    });
  });
  return routePlan;
}

export async function getAllSavedRoutes() {
  return performTx('saved_routes', 'readonly', (store, finish) => {
    const req = store.getAll();
    req.onsuccess = () => finish(req.result || []);
  });
}

// ==========================================
// STORAGE USAGE ESTIMATOR
// ==========================================

export async function estimateStorageUsage() {
  try {
    if (navigator.storage && navigator.storage.estimate) {
      const estimate = await navigator.storage.estimate();
      const usedMB = (estimate.usage / (1024 * 1024)).toFixed(2);
      const quotaMB = (estimate.quota / (1024 * 1024)).toFixed(0);
      return {
        usedMB: Number(usedMB),
        quotaMB: Number(quotaMB),
        display: `${usedMB} MB used of ${quotaMB} MB quota`
      };
    }
  } catch (e) {
    // Fallback estimation
  }

  // Rough estimation based on stored objects
  const [packages, reports, routes] = await Promise.all([
    getAllOfflinePackages(),
    getAllFieldReports(),
    getAllSavedRoutes()
  ]);

  const rawBytes =
    JSON.stringify(packages).length +
    JSON.stringify(reports).length +
    JSON.stringify(routes).length;

  const kb = (rawBytes / 1024).toFixed(1);
  return {
    usedMB: Number((rawBytes / (1024 * 1024)).toFixed(3)),
    quotaMB: 50,
    display: `~${kb} KB used in browser IndexedDB`
  };
}
