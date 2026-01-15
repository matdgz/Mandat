function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

const presets = {
  macron: {
    second: { label: 'Second (2022-05-07 → 2027-05-07)', start: '2022-05-07', end: '2027-05-07' },
    first:  { label: 'First (2017-05-14 → 2022-05-14)', start: '2017-05-14', end: '2022-05-14' },
    custom: { label: 'Custom', start: null, end: null }
  },
  trump: {
    first: { label: 'First (2017-01-20 → 2021-01-20)', start: '2017-01-20', end: '2021-01-20' },
    second: { label: 'Second (2025-01-20 → 2029-01-20)', start: '2025-01-20', end: '2029-01-20' },
    custom: { label: 'Custom', start: null, end: null }
  }
};

function parseDate(d) { return new Date(d + 'T00:00:00'); }

function percentBetween(start, end, now = new Date()){
  const s = start.getTime();
  const e = end.getTime();
  const n = now.getTime();
  if (n <= s) return 0;
  if (n >= e) return 100;
  return clamp(((n - s) / (e - s)) * 100, 0, 100);
}

function updateUI(pct){
  const bar = document.getElementById('progress');
  const txt = document.getElementById('percent');
  bar.style.width = pct.toFixed(2) + '%';
  txt.textContent = pct.toFixed(2) + '%';
}

function renderChoices(person, savedChoice){
  const choices = document.getElementById('choices');
  choices.innerHTML = '';
  const set = presets[person];
  for (const key of Object.keys(set)){
    const item = set[key];
    const id = `choice_${person}_${key}`;
    const checked = (savedChoice === key) || (!savedChoice && Object.keys(set)[0] === key);
    const label = document.createElement('label');
    label.innerHTML = `<input type="radio" name="mandate" value="${key}" ${checked? 'checked' : ''}> ${item.label}`;
    choices.appendChild(label);
  }
}

function getSelectedChoice(){
  const r = document.querySelector('input[name=mandate]:checked');
  return r ? r.value : null;
}

function showCustomIfNeeded(){
  const sel = getSelectedChoice();
  document.getElementById('customDates').classList.toggle('hidden', sel !== 'custom');
}

function computeFromSelection(){
  const person = document.getElementById('personSelect').value;
  const sel = getSelectedChoice();
  if (!sel) return 0;
  if (sel === 'custom'){
    const s = document.getElementById('startDate').value;
    const e = document.getElementById('endDate').value;
    if (!s || !e) return 0;
    return percentBetween(parseDate(s), parseDate(e));
  }
  const p = presets[person][sel];
  return percentBetween(parseDate(p.start), parseDate(p.end));
}

document.addEventListener('DOMContentLoaded', () => {
  chrome.storage.local.get(['person','choice','customStart','customEnd'], (res) => {
    const person = res.person || 'macron';
    document.getElementById('personSelect').value = person;
    renderChoices(person, res.choice);
    if (res.customStart) document.getElementById('startDate').value = res.customStart;
    if (res.customEnd) document.getElementById('endDate').value = res.customEnd;
    showCustomIfNeeded();
    updateUI( computeFromSelection() );
  });

  document.getElementById('personSelect').addEventListener('change', (e) => {
    const person = e.target.value;
    renderChoices(person);
    showCustomIfNeeded();
    updateUI(computeFromSelection());
  });

  document.body.addEventListener('change', (e) => {
    if (e.target && e.target.name === 'mandate'){
      showCustomIfNeeded();
      updateUI(computeFromSelection());
    }
  });

  document.getElementById('refresh').addEventListener('click', () => {
    updateUI(computeFromSelection());
  });

  document.getElementById('save').addEventListener('click', () => {
    const person = document.getElementById('personSelect').value;
    const choice = getSelectedChoice();
    const customStart = document.getElementById('startDate').value || '';
    const customEnd = document.getElementById('endDate').value || '';
    chrome.storage.local.set({ person, choice, customStart, customEnd }, () => {
      updateUI(computeFromSelection());
      window.close();
    });
  });
});
