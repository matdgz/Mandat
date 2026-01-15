// Background service worker: updates the action badge periodically

function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
function parseDate(d){ return new Date(d + 'T00:00:00'); }
function percentBetween(start, end, now = new Date()){
  const s = start.getTime();
  const e = end.getTime();
  const n = now.getTime();
  if (n <= s) return 0;
  if (n >= e) return 100;
  return clamp(Math.floor(((n - s) / (e - s)) * 100), 0, 100);
}

const presets = {
  macron: {
    second: { start: '2022-05-07', end: '2027-05-07' },
    first:  { start: '2017-05-14', end: '2022-05-14' }
  },
  trump: {
    first: { start: '2017-01-20', end: '2021-01-20' },
    second: { start: '2025-01-20', end: '2029-01-20' }
  }
};

async function updateBadge(){
  const res = await chrome.storage.local.get(['person','choice','customStart','customEnd']);
  const person = res.person || 'macron';
  const choice = res.choice || Object.keys(presets[person])[0];
  let pct = 0;
  if (choice === 'custom'){
    if (res.customStart && res.customEnd){
      pct = percentBetween(parseDate(res.customStart), parseDate(res.customEnd));
    }
  } else {
    const set = presets[person] || presets.macron;
    const p = set[choice];
    if (p) pct = percentBetween(parseDate(p.start), parseDate(p.end));
  }
  const text = Math.round(pct) + '%';
  try{
    await chrome.action.setBadgeText({text});
    await chrome.action.setBadgeBackgroundColor({color: '#2b6cb0'});
  }catch(e){
    // ignore in contexts where action API isn't available
  }
}

chrome.runtime.onInstalled.addListener(() => {
  updateBadge();
  chrome.alarms.create('updateBadge', { periodInMinutes: 60 });
});

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === 'updateBadge') updateBadge();
});

// also respond to storage changes
chrome.storage.onChanged.addListener(() => updateBadge());
