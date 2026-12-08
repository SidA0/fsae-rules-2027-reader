(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const active = new URLSearchParams(location.search).get('view') === 'deadlines';
  document.body.classList.toggle('deadlines-active', active);
  $('rules-view').hidden = active;
  $('deadlines-view').hidden = !active;
  $('rules-tab').setAttribute('aria-current', active ? 'false' : 'page');
  $('deadlines-tab').setAttribute('aria-current', active ? 'page' : 'false');
  if (!active) return;

  const escape = value => String(value).replace(/[&<>"']/g, ch => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[ch]);
  let rows = [];
  function render() {
    const competition = $('deadline-competition').value;
    const query = $('deadline-search').value.trim().toLowerCase();
    const required = $('deadline-required').checked;
    const visible = rows.filter(row => (competition === 'all' || row.competition === competition || row.competition === 'National') && (!required || row.required) && (!query || `${row.label} ${row.competition}`.toLowerCase().includes(query)));
    $('deadline-count').textContent = `${visible.length} of ${rows.length} deadlines`;
    $('deadline-empty').hidden = visible.length > 0;
    $('deadline-list').innerHTML = visible.map(row => `<article class="deadline-row"><div class="deadline-date"><span>Due · ET</span><strong>${escape(row.due)}</strong></div><div class="deadline-detail"><h2>${escape(row.label.replace(/\s*\*\s*\[R\]|\s*\[R\]|\s*\*$/, ''))}</h2><div class="deadline-tags"><span>${escape(row.competition === 'National' ? 'Both competitions' : row.competition === 'Formula SAE 2027' ? 'Combustion' : 'Electric')}</span>${row.required ? '<span class="required">Required [R]</span>' : ''}${row.gfr ? '<span class="gfr">GFR</span>' : ''}${row.dailyPenalty ? '<span>Daily penalty *</span>' : ''}</div></div><div class="deadline-cancel"><span>Cancellation · ET</span><strong>${escape(row.cancellation)}</strong></div></article>`).join('');
  }
  $('deadline-competition').addEventListener('change', render);
  $('deadline-search').addEventListener('input', render);
  $('deadline-required').addEventListener('change', render);
  fetch('deadlines.json').then(response => { if (!response.ok) throw new Error('Could not load deadlines.'); return response.json(); }).then(data => {
    if (!Array.isArray(data.deadlines)) throw new Error('Deadline data is invalid.');
    rows = data.deadlines;
    $('deadline-updated').textContent = `Official page pulled ${new Intl.DateTimeFormat('en-US', {dateStyle:'medium', timeZone:'America/New_York'}).format(new Date(data.fetchedAt))}`;
    render();
  }).catch(error => { $('deadline-count').textContent = error.message; $('deadline-list').innerHTML = '<p>Open the official FSAE deadlines page using the link below.</p>'; });
})();
