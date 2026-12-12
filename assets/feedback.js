// Shared feedback box for the review pages. The section carries data-version
// and data-label; the optional #fb-version select lets the hub ask which
// version the feedback is about.
(() => {
  const section = document.getElementById('feedback');
  if (!section) return;
  const ids = ['fb-numbers', 'fb-missing', 'fb-next'];
  const fields = ids.map(id => document.getElementById(id));
  if (fields.some(field => !field)) return;

  const version = section.dataset.version || 'review';
  const fallbackLabel = section.dataset.label || version;
  const key = 'dp-review-feedback-' + version;
  const select = document.getElementById('fb-version');
  const status = text => { document.getElementById('fb-status').textContent = text; };

  const save = () => {
    try {
      const data = {};
      ids.forEach((id, i) => data[id] = fields[i].value);
      if (select) data.version = select.value;
      localStorage.setItem(key, JSON.stringify(data));
    } catch (e) {}
  };

  try {
    const data = JSON.parse(localStorage.getItem(key) || '{}');
    ids.forEach((id, i) => { if (typeof data[id] === 'string') fields[i].value = data[id]; });
    if (select && typeof data.version === 'string') select.value = data.version;
  } catch (e) {}

  fields.forEach(field => field.addEventListener('input', save));
  if (select) select.addEventListener('change', save);

  const build = () => {
    const [numbers, missing, next] = fields.map(field => field.value.trim());
    const label = select ? select.value : fallbackLabel;
    return [
      'Feedback on the Delivery Pilot review',
      'Version: ' + label,
      'Page: ' + location.href,
      'Copied: ' + new Date().toLocaleString('en-GB'),
      '',
      '1. Numbers or claims that don\'t add up:',
      numbers || '(none)',
      '',
      '2. What\'s missing or wrong:',
      missing || '(none)',
      '',
      '3. What I want changed next:',
      next || '(none)'
    ].join('\n');
  };

  const copied = () => { status('Copied. Paste it into the chat.'); setTimeout(() => status(''), 4000); };

  document.getElementById('fb-copy').addEventListener('click', async () => {
    const text = build();
    try {
      await navigator.clipboard.writeText(text);
      copied();
    } catch (e) {
      const area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.top = '-1000px';
      document.body.appendChild(area);
      area.select();
      try {
        document.execCommand('copy');
        copied();
      } catch (e2) {
        status('Copy blocked. Select the text and copy it manually.');
      }
      area.remove();
    }
  });

  document.getElementById('fb-clear').addEventListener('click', () => {
    if (!confirm('Clear all feedback?')) return;
    fields.forEach(field => field.value = '');
    save();
    status('Cleared.');
    setTimeout(() => status(''), 2000);
  });
})();
