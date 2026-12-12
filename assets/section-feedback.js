// Per-section feedback for the long review pages. Every .section-feedback
// block gets its own saved textarea; the fixed bar copies all non-empty
// sections in one paste-ready block.
(() => {
  const bar = document.getElementById('sf-bar');
  if (!bar) return;
  const fields = [...document.querySelectorAll('.section-feedback')].map(el => ({
    el,
    key: el.dataset.section,
    title: el.dataset.title || el.dataset.section,
    input: el.querySelector('textarea')
  })).filter(field => field.input);
  if (!fields.length) return;

  const copyBtn = document.getElementById('sf-copy-all');
  const clearBtn = document.getElementById('sf-clear-all');
  const count = document.getElementById('sf-count');
  const status = document.getElementById('sf-status');
  const KEY = 'dp-review-v3-sections';
  const version = bar.dataset.version || 'Version 3';

  let data = {};
  try { data = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) {}

  const notes = () => fields
    .map(field => ({ ...field, value: field.input.value.trim() }))
    .filter(field => field.value);

  const update = () => {
    const n = notes().length;
    count.textContent = n + ' section' + (n === 1 ? '' : 's') + ' noted';
    copyBtn.disabled = n === 0;
    clearBtn.disabled = n === 0;
  };

  const save = () => {
    const next = {};
    notes().forEach(field => next[field.key] = field.value);
    data = next;
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch (e) {}
    update();
  };

  fields.forEach(field => {
    if (typeof data[field.key] === 'string') field.input.value = data[field.key];
    field.input.addEventListener('input', save);
  });

  const build = () => {
    const found = notes();
    const lines = [
      'Feedback on the Delivery Pilot review',
      'Version: ' + version,
      'Page: ' + location.href,
      'Copied: ' + new Date().toLocaleString('en-GB'),
      'Sections with notes: ' + found.length,
      ''
    ];
    found.forEach(field => {
      lines.push('## ' + field.title);
      lines.push(field.value);
      lines.push('');
    });
    return lines.join('\n').trim();
  };

  const copied = n => {
    status.textContent = 'Copied ' + n + ' section' + (n === 1 ? '' : 's') + '. Paste it into the chat.';
    setTimeout(() => status.textContent = '', 5000);
  };

  copyBtn.addEventListener('click', async () => {
    const found = notes();
    if (!found.length) { status.textContent = 'Add a note to at least one section first.'; return; }
    const text = build();
    try {
      await navigator.clipboard.writeText(text);
      copied(found.length);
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
        copied(found.length);
      } catch (e2) {
        status.textContent = 'Copy blocked. Select the text and copy it manually.';
      }
      area.remove();
    }
  });

  clearBtn.addEventListener('click', () => {
    if (!confirm('Clear all section feedback?')) return;
    fields.forEach(field => field.input.value = '');
    save();
    status.textContent = 'Cleared.';
    setTimeout(() => status.textContent = '', 2000);
  });

  update();
})();
