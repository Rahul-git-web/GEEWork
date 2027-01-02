const LAST_SEEN_APP_VERSION_KEY = "lastSeenAppVersion";
const STALE_CACHE_KEYS = [
  "trackingSettingsCache",
  "effectiveSettingsCache",
  "cachedTrackingSettings",
];

/**
 * Runs a safe, idempotent startup migration when `currentVersion` differs from
 * the persisted `lastSeenAppVersion` (or when missing).
 *
 * Preserves valid auth credentials (`authToken`, `refreshToken`, `deviceId`).
 * Persists `lastSeenAppVersion` ONLY after device sync and settings refresh succeed.
 */
async function runVersionedStartupMigration({
  store,
  currentVersion,
  isAuthenticated,
  clearStaleCaches,
  syncDeviceMetadata,
  refreshTrackingSettings,
  logInfo = () => {},
  logError = () => {},
}) {
  const safeCurrent = String(currentVersion || "").trim();
  const previousVersion = store.get(LAST_SEEN_APP_VERSION_KEY) || null;
  const needsMigration = Boolean(safeCurrent && previousVersion !== safeCurrent);

  if (!needsMigration) {
    return {
      migrated: false,
      previousVersion,
      currentVersion: safeCurrent,
      deviceSynced: false,
      settingsRefreshed: false,
    };
  }

  logInfo("VERSION_MIGRATION_START", {
    previousVersion: previousVersion || "none",
    currentVersion: safeCurrent,
    isAuthenticated: Boolean(isAuthenticated),
  });

  // 1. Clear stale non-credential caches only
  for (const key of STALE_CACHE_KEYS) {
    try {
      if (typeof store.delete === "function") {
        store.delete(key);
      }
    } catch {}
  }

  if (typeof clearStaleCaches === "function") {
    try {
      await clearStaleCaches({ previousVersion, currentVersion: safeCurrent });
    } catch (err) {
      logError(err, "VERSION_MIGRATION_CLEAR_CACHE");
    }
  }

  // Defer marking migration complete until an authenticated startup can sync
  // device metadata and re-fetch authoritative backend settings.
  if (!isAuthenticated) {
    logInfo("VERSION_MIGRATION_DEFERRED_UNAUTHENTICATED", {
      previousVersion: previousVersion || "none",
      currentVersion: safeCurrent,
    });
    return {
      migrated: false,
      deferred: true,
      previousVersion,
      currentVersion: safeCurrent,
      deviceSynced: false,
      settingsRefreshed: false,
    };
  }

  let deviceSynced = false;
  let settingsRefreshed = false;

  try {
    deviceSynced = Boolean(await syncDeviceMetadata());
  } catch (err) {
    logError(err, "VERSION_MIGRATION_DEVICE_SYNC");
  }

  try {
    settingsRefreshed = Boolean(await refreshTrackingSettings());
  } catch (err) {
    logError(err, "VERSION_MIGRATION_SETTINGS_REFRESH");
  }

  if (deviceSynced && settingsRefreshed) {
    store.set(LAST_SEEN_APP_VERSION_KEY, safeCurrent);
    logInfo("VERSION_MIGRATION_COMPLETE", {
      previousVersion: previousVersion || "none",
      currentVersion: safeCurrent,
    });
    return {
      migrated: true,
      previousVersion,
      currentVersion: safeCurrent,
      deviceSynced,
      settingsRefreshed,
    };
  }

  logInfo("VERSION_MIGRATION_INCOMPLETE_WILL_RETRY", {
    previousVersion: previousVersion || "none",
    currentVersion: safeCurrent,
    deviceSynced,
    settingsRefreshed,
  });

  return {
    migrated: false,
    previousVersion,
    currentVersion: safeCurrent,
    deviceSynced,
    settingsRefreshed,
  };
}

module.exports = {
  LAST_SEEN_APP_VERSION_KEY,
  STALE_CACHE_KEYS,
  runVersionedStartupMigration,
};
