import { documentDirectory, getInfoAsync, makeDirectoryAsync, readAsStringAsync, writeAsStringAsync } from 'expo-file-system/legacy';

const LOG_DIR = documentDirectory + 'logs/';
const LOG_FILE = LOG_DIR + 'crash.log';
const MAX_LOG_BYTES = 50000;

const ensureDir = async () => {
  const info = await getInfoAsync(LOG_DIR);
  if (!info.exists) await makeDirectoryAsync(LOG_DIR, { intermediates: true });
};

export const initCrashLogger = () => {
  const prev = ErrorUtils.getGlobalHandler();
  ErrorUtils.setGlobalHandler(async (error, isFatal) => {
    await writeCrashLog(error, isFatal);
    prev?.(error, isFatal);
  });
};

export const writeCrashLog = async (error, isFatal = false) => {
  try {
    await ensureDir();
    const entry = `[${new Date().toISOString()}] ${isFatal ? '💥 FATAL' : '⚠️ ERROR'}: ${error?.message || error}\n${error?.stack || ''}\n\n`;
    let existing = '';
    try { existing = await readAsStringAsync(LOG_FILE); } catch {}
    const combined = existing + entry;
    await writeAsStringAsync(LOG_FILE, combined.length > MAX_LOG_BYTES ? combined.slice(-MAX_LOG_BYTES) : combined);
  } catch {}
};

export const readCrashLog = async () => {
  try { return await readAsStringAsync(LOG_FILE); } catch { return null; }
};

export const clearCrashLog = async () => {
  try { await writeAsStringAsync(LOG_FILE, ''); } catch {}
};

export const getCrashLogPath = () => LOG_FILE;
