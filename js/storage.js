const sessionsKey = 'vrt.sessions.v1';
const settingsKey = 'vrt.settings.v1';
function read(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
  catch { return fallback; }
}
export function safeSet(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch { return false; }
}
export function getSessions() {
  const value = read(sessionsKey, []);
  return Array.isArray(value) ? value.filter(item => item && typeof item === 'object') : [];
}
function saveSessions(sessions) {
  for (let i = 0; i <= sessions.length; i++) {
    if (safeSet(sessionsKey, sessions.slice(i))) return true;
  }
  return false;
}
export const addSession = session => saveSessions([...getSessions(), session]);
export function updateLastSession(patch, sessionTs) {
  const sessions = getSessions();
  const index = sessionTs === undefined ? sessions.length - 1 : sessions.findLastIndex(session => session.ts === sessionTs);
  if (index < 0) return false;
  sessions[index] = {...sessions[index], ...patch};
  return saveSessions(sessions);
}
export const clearSessions = () => safeSet(sessionsKey, []);
export function getSettings() {
  return {sound:true, lastLevels:{}, bulkLevel:null, bulkDurationSec:null, safetyAck:false, safetyAckTs:null, seenModes:{}, ...read(settingsKey,{})};
}
export const saveSettings = patch => safeSet(settingsKey, {...getSettings(), ...patch});
export const rememberLevel = (mode, level) => saveSettings({lastLevels:{...getSettings().lastLevels,[mode]:level}});
export function hasSafetyAck(settings, now = Date.now()) {
  const age = now - settings.safetyAckTs;
  return settings.safetyAck === true && Number.isFinite(settings.safetyAckTs) && age >= 0 && age < 30 * 86400000;
}
