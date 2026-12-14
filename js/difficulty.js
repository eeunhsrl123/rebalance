export const MIN_LEVEL = 1;
export const MAX_LEVEL = 5;
export const DEFAULT_LEVEL = 3;
export const REQUIRED_REPS = 2;
export const SYMPTOM_CAUTION = 6;
export const SYMPTOM_HIGH = 8;
export const scoreTarget = level => level * 5;
export const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const history = (sessions, mode) => sessions.filter(session => session?.mode === mode).sort((a,b) => Number(a.ts)-Number(b.ts));
const levelOf = session => Number.isInteger(session.level) ? clamp(session.level, 1, 5) : DEFAULT_LEVEL;
const symptom = session => session.symptomScore == null ? null : Number(session.symptomScore);
export function safetyCeiling(sessions, mode) {
  const last = history(sessions, mode).at(-1);
  if (!last) return MAX_LEVEL;
  if (!last.completed || symptom(last) >= SYMPTOM_HIGH) return Math.max(MIN_LEVEL, levelOf(last)-1);
  return symptom(last) >= SYMPTOM_CAUTION ? levelOf(last) : MAX_LEVEL;
}
export function recommendLevel(sessions, mode, hasScore, maxLevel = MAX_LEVEL) {
  const records = history(sessions, mode);
  const last = records.at(-1);
  const cap = Math.min(maxLevel, safetyCeiling(sessions, mode));
  if (!last) return clamp(DEFAULT_LEVEL, MIN_LEVEL, cap);
  const level = levelOf(last);
  if (!last.completed || symptom(last) >= SYMPTOM_CAUTION) return clamp(level, MIN_LEVEL, cap);
  let promote = hasScore && symptom(last) !== null && symptom(last) < SYMPTOM_CAUTION && Number(last.score) >= scoreTarget(level);
  if (!hasScore) {
    let consecutive = 0;
    let reported = false;
    for (const record of records.reverse()) {
      const value = symptom(record);
      if (!record.completed || levelOf(record) !== level || (value !== null && !(value < SYMPTOM_CAUTION))) break;
      consecutive++;
      reported ||= value !== null;
    }
    promote = consecutive >= REQUIRED_REPS && reported;
  }
  return clamp(level + Number(promote), MIN_LEVEL, cap);
}
export function resolveStartLevel({sessions, mode, hasScore, bulkLevel, reduceMotion}) {
  const bulk = Number.isInteger(bulkLevel) && bulkLevel >= MIN_LEVEL && bulkLevel <= MAX_LEVEL;
  const ceiling = safetyCeiling(sessions, mode);
  const base = bulk ? Math.min(bulkLevel, ceiling) : recommendLevel(sessions, mode, hasScore);
  return {level:Math.max(MIN_LEVEL, base - Number(Boolean(reduceMotion))), source:bulk?'bulk':'auto', capped:bulk && bulkLevel>ceiling};
}
const weights = {vor:3,gazeshift:2,optokinetic:2,saccade:2,pursuit:2,ballgame:1};
export function recommendModeId(sessions, entries = Object.entries(weights).map(([id,weight]) => ({id,weight}))) {
  return entries.map(entry => {
    const records = history(sessions, entry.id);
    const multiplier = records.length && symptom(records.at(-1)) >= SYMPTOM_CAUTION ? 1.5 : 1;
    return {...entry,key:(records.length+1)/entry.weight*multiplier};
  }).sort((a,b) => a.key-b.key || b.weight-a.weight)[0]?.id;
}
