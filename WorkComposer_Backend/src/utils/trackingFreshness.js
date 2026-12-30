const parsePositiveMs = (rawValue, fallbackMs) => {
  if (rawValue === undefined || rawValue === null || String(rawValue).trim() === "") {
    return fallbackMs;
  }
  const parsed = Number(rawValue);
  return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : fallbackMs;
};

export const STALE_DEVICE_MS = parsePositiveMs(
  process.env.STALE_DEVICE_MS,
  5 * 60 * 1000,
);

export const STALE_SESSION_MS = parsePositiveMs(
  process.env.STALE_SESSION_MS,
  15 * 60 * 1000,
);

/**
 * Returns true only when a device is online, marked tracking, and its lastSync
 * timestamp is within STALE_DEVICE_MS of nowMs.
 */
export function isDeviceFresh(device, nowMs = Date.now()) {
  if (!device || device.isOnline !== true || device.isTracking !== true) {
    return false;
  }
  if (!device.lastSync) {
    return false;
  }
  const lastSyncMs = new Date(device.lastSync).getTime();
  if (!Number.isFinite(lastSyncMs)) {
    return false;
  }
  return nowMs - lastSyncMs < STALE_DEVICE_MS;
}

/**
 * Returns true only when a device is online and its lastSync timestamp is
 * within STALE_DEVICE_MS of nowMs (regardless of tracking flag).
 */
export function isDeviceOnlineFresh(device, nowMs = Date.now()) {
  if (!device || device.isOnline !== true) {
    return false;
  }
  if (!device.lastSync) {
    return false;
  }
  const lastSyncMs = new Date(device.lastSync).getTime();
  if (!Number.isFinite(lastSyncMs)) {
    return false;
  }
  return nowMs - lastSyncMs < STALE_DEVICE_MS;
}
