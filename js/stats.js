export const DAILY_GOAL_MIN = 12;
export const DAILY_FULL_MIN = 20;
export const toDateKey = date => [date.getFullYear(),date.getMonth()+1,date.getDate()].map((part,i) => String(part).padStart(i?2:4,'0')).join('-');
function offset(key, days) {
  const [year,month,day] = key.split('-').map(Number);
  return new Date(year, month-1, day+days, 12);
}
const duration = session => {
  const value = Number(session?.durationSec);
  return Number.isFinite(value) && value > 0 ? value : 0;
};
const sum = sessions => sessions.reduce((total,session) => total + duration(session), 0);
export function computeStreak(sessions, todayKey = toDateKey(new Date())) {
  const days = new Set(sessions.filter(session => duration(session) > 0).map(session => session.date));
  const start = days.has(todayKey) ? 0 : 1;
  let count = 0;
  while (days.has(toDateKey(offset(todayKey, -start-count)))) count++;
  return count;
}
export function aggregateWeekly(sessions, todayKey = toDateKey(new Date())) {
  return Array.from({length:7}, (_,i) => {
    const date = offset(todayKey, i-6);
    const key = toDateKey(date);
    return {date:key,label:'일월화수목금토'[date.getDay()], minutes:sum(sessions.filter(session => session?.date === key))/60};
  });
}
export function dailyProgress(sessions, todayKey = toDateKey(new Date())) {
  const minutes = sum(sessions.filter(session => session?.date === todayKey))/60;
  return {minutes, percent:Math.min(100, minutes/DAILY_GOAL_MIN*100)};
}
export function totalStats(sessions, todayKey) {
  return {count:sessions.length, minutes:sum(sessions)/60, streak:computeStreak(sessions,todayKey)};
}
export function levelTrend(sessions, mode) {
  return sessions.filter(session => session?.mode === mode && Number(session.level)>=1 && Number(session.level)<=5)
    .sort((a,b) => Number(a.ts)-Number(b.ts)).map(session => Number(session.level));
}
