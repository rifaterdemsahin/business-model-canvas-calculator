// Annotation layer for review-v4: select text in a section, attach a note,
// keep the highlight, and generate a revision prompt. Notes and their text
// offsets are stored in localStorage; the highlight is drawn with the CSS
// Custom Highlight API so the page's DOM is never rewritten.
(() => {
  const main = document.querySelector('main');
  if (!main) return;
  const sections = [...main.querySelectorAll('section')].filter(s => s.id !== 'notes');
  if (!sections.length) return;
  sections.forEach((section, i) => {
    if (!section.dataset.annotateId) section.dataset.annotateId = 'sec-' + i;
  });

  const addBtn = document.getElementById('add-note');
  const dialog = document.getElementById('note-dialog');
  const quoteEl = document.getElementById('note-quote');
  const textEl = document.getElementById('note-text');
  const saveBtn = document.getElementById('note-save');
  const cancelBtn = document.getElementById('note-cancel');
  const listEl = document.getElementById('notes-list');
  const promptEl = document.getElementById('prompt-out');
  const barCount = document.getElementById('v4-count');
  const barStatus = document.getElementById('v4-status');
  const notesStatus = document.getElementById('notes-status');
  const barPrompt = document.getElementById('v4-prompt');
  const barClear = document.getElementById('v4-clear');
  const genPrompt = document.getElementById('gen-prompt');
  const copyPrompt = document.getElementById('copy-prompt');
  const downloadNotes = document.getElementById('download-notes');
  const clearNotes = document.getElementById('clear-notes');
  const KEY = 'dp-review-v4-notes';

  let notes = [];
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || '[]');
    if (Array.isArray(saved)) notes = saved;
  } catch (e) {}

  let pending = null;
  let dialogInfo = null;
  let editing = null;
  let highlight = null;
  const ranges = new Map();

  if ('highlights' in CSS && typeof Highlight !== 'undefined') {
    highlight = new Highlight();
    CSS.highlights.set('review-notes', highlight);
  }

  const save = () => {
    try { localStorage.setItem(KEY, JSON.stringify(notes)); } catch (e) {}
  };
  const status = (text, ms = 4500) => {
    if (barStatus) barStatus.textContent = text;
    if (notesStatus) notesStatus.textContent = text;
    if (ms) setTimeout(() => {
      if (barStatus) barStatus.textContent = '';
      if (notesStatus) notesStatus.textContent = '';
    }, ms);
  };
  const esc = value => String(value)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  const titleOf = section => (section.querySelector('h2')?.textContent || 'Section').trim();

  const sectionOf = node => {
    const el = node.nodeType === 1 ? node : node.parentElement;
    const section = el?.closest('section');
    return section && sections.includes(section) ? section : null;
  };

  const firstText = node => {
    const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
    return walker.nextNode();
  };
  const lastText = node => {
    const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
    let last = null, current;
    while ((current = walker.nextNode())) last = current;
    return last;
  };
  const normaliseRange = range => {
    const copy = range.cloneRange();
    if (copy.startContainer.nodeType !== 3) {
      const node = firstText(copy.startContainer);
      if (node) copy.setStart(node, 0);
    }
    if (copy.endContainer.nodeType !== 3) {
      const node = lastText(copy.endContainer);
      if (node) copy.setEnd(node, node.length);
    }
    return copy;
  };

  const selectionInfo = () => {
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0 || sel.isCollapsed) return null;
    const range = normaliseRange(sel.getRangeAt(0));
    const section = sectionOf(range.commonAncestorContainer) || sectionOf(range.startContainer);
    if (!section) return null;
    const quote = sel.toString().replace(/\s+/g, ' ').trim();
    if (quote.length < 3) return null;
    return { range, section, quote };
  };

  const offsetIn = (section, node, offset) => {
    let total = 0;
    const walker = document.createTreeWalker(section, NodeFilter.SHOW_TEXT);
    let current;
    while ((current = walker.nextNode())) {
      if (current === node) return total + Math.min(offset, current.length);
      total += current.length;
    }
    return null;
  };

  const rangeFromOffsets = (section, start, end) => {
    const walker = document.createTreeWalker(section, NodeFilter.SHOW_TEXT);
    let total = 0, startNode = null, startOffset = 0, endNode = null, endOffset = 0, current;
    while ((current = walker.nextNode())) {
      const next = total + current.length;
      if (startNode === null && start >= total && start <= next) {
        startNode = current;
        startOffset = Math.max(0, start - total);
      }
      if (endNode === null && end >= total && end <= next) {
        endNode = current;
        endOffset = Math.max(0, end - total);
      }
      total = next;
    }
    if (!startNode || !endNode) return null;
    try {
      const range = document.createRange();
      range.setStart(startNode, Math.min(startOffset, startNode.length));
      range.setEnd(endNode, Math.min(endOffset, endNode.length));
      return range;
    } catch (e) {
      return null;
    }
  };

  const rebuild = () => {
    if (!highlight) return;
    const next = new Highlight();
    for (const range of ranges.values()) next.add(range);
    CSS.highlights.set('review-notes', next);
  };

  const addRange = note => {
    if (!highlight || !note.offsets) return;
    const section = document.querySelector('[data-annotate-id="' + note.sectionId + '"]');
    if (!section) return;
    const range = rangeFromOffsets(section, note.offsets.start, note.offsets.end);
    if (!range) return;
    ranges.set(note.id, range);
    rebuild();
  };

  notes.forEach(note => {
    if (!note.sectionId) {
      const section = sections[note.sectionIndex];
      if (section) note.sectionId = section.dataset.annotateId;
    }
    addRange(note);
  });

  const render = () => {
    if (barCount) barCount.textContent = notes.length + ' note' + (notes.length === 1 ? '' : 's');
    if (barPrompt) barPrompt.disabled = notes.length === 0;
    if (barClear) barClear.disabled = notes.length === 0;
    if (genPrompt) genPrompt.disabled = notes.length === 0;
    if (copyPrompt) copyPrompt.disabled = notes.length === 0;
    if (clearNotes) clearNotes.disabled = notes.length === 0;
    if (!notes.length) {
      listEl.innerHTML = '<p class="mute">No notes yet. Highlight a sentence in any section above, then click “Add note”.</p>';
      return;
    }
    const groups = new Map();
    notes.slice().sort((a, b) => (a.sectionIndex || 0) - (b.sectionIndex || 0)).forEach(note => {
      const key = note.sectionTitle || 'Section';
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(note);
    });
    listEl.innerHTML = [...groups].map(([title, items]) => `
      <div class="note-group">
        <h3>${esc(title)}</h3>
        ${items.map(note => `
          <article class="note-item" data-id="${esc(note.id)}">
            <blockquote>“${esc(note.quote)}”</blockquote>
            <p>${esc(note.note)}</p>
            <div class="note-actions">
              <button type="button" data-act="edit" data-id="${esc(note.id)}">Edit</button>
              <button type="button" data-act="delete" data-id="${esc(note.id)}">Delete</button>
            </div>
          </article>`).join('')}
      </div>`).join('');
  };

  const openDialog = (info, note) => {
    pending = info;
    dialogInfo = info;
    editing = note || null;
    quoteEl.textContent = info.quote;
    textEl.value = note ? note.note : '';
    addBtn.hidden = true;
    dialog.showModal();
    setTimeout(() => textEl.focus(), 50);
  };

  const positionButton = () => {
    const info = selectionInfo();
    if (!info) { addBtn.hidden = true; pending = null; return; }
    pending = info;
    const rect = info.range.getBoundingClientRect();
    const left = Math.max(8, Math.min(window.innerWidth - 156, rect.left + rect.width / 2 - 64));
    const top = Math.max(8, Math.min(window.innerHeight - 54, rect.top - 46));
    addBtn.style.left = left + 'px';
    addBtn.style.top = top + 'px';
    addBtn.hidden = false;
  };

  let selectionTimer;
  document.addEventListener('selectionchange', () => {
    clearTimeout(selectionTimer);
    selectionTimer = setTimeout(positionButton, 120);
  });
  document.addEventListener('mouseup', positionButton);
  window.addEventListener('scroll', () => { addBtn.hidden = true; }, { passive: true });

  addBtn.addEventListener('mousedown', event => event.preventDefault());
  addBtn.addEventListener('click', () => {
    if (!pending) return;
    openDialog(pending, null);
  });

  saveBtn.addEventListener('click', () => {
    const text = textEl.value.trim();
    if (!text) {
      status('Write a note first.');
      textEl.focus();
      return;
    }
    if (editing) {
      editing.note = text;
      editing.updatedAt = new Date().toISOString();
      save();
      render();
      status('Note updated.');
    } else if (dialogInfo) {
      const info = dialogInfo;
      const offsets = (() => {
        const start = offsetIn(info.section, info.range.startContainer, info.range.startOffset);
        const end = offsetIn(info.section, info.range.endContainer, info.range.endOffset);
        return start != null && end != null && end > start ? { start, end } : null;
      })();
      const note = {
        id: 'note-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7),
        sectionId: info.section.dataset.annotateId,
        sectionTitle: titleOf(info.section),
        sectionIndex: sections.indexOf(info.section),
        quote: info.quote,
        note: text,
        offsets,
        createdAt: new Date().toISOString()
      };
      notes.push(note);
      save();
      addRange(note);
      render();
      status('Note added.');
    }
    dialog.close();
  });

  cancelBtn.addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => { pending = null; dialogInfo = null; editing = null; });

  listEl.addEventListener('click', event => {
    const button = event.target.closest('button[data-act]');
    if (!button) return;
    const note = notes.find(item => item.id === button.dataset.id);
    if (!note) return;
    if (button.dataset.act === 'edit') {
      const section = document.querySelector('[data-annotate-id="' + note.sectionId + '"]');
      if (section) openDialog({ section, quote: note.quote, range: null }, note);
    }
    if (button.dataset.act === 'delete') {
      notes = notes.filter(item => item.id !== note.id);
      ranges.delete(note.id);
      rebuild();
      save();
      render();
      status('Note deleted.');
    }
  });

  const buildPrompt = () => {
    const groups = new Map();
    notes.slice().sort((a, b) => (a.sectionIndex || 0) - (b.sectionIndex || 0)).forEach(note => {
      const key = note.sectionTitle || 'Section';
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(note);
    });
    const lines = [
      'You are revising the Delivery Pilot review into a better version (version 5).',
      '',
      'Base: the community-first review (version 3), annotated in the version 4 workspace.',
      'Use the annotated feedback below. Keep the structure and the evidence labels (my number / benchmark / assumption).',
      '',
      'Requirements:',
      '- Return a complete, self-contained HTML page using the same visual system as the current review.',
      '- Keep the full business model canvas, the itemised delivery time, the customer development model, the YouTube / HyperFrames / reverse response marketing section and the validation scorecard.',
      '- Apply every note. If two notes conflict, choose the more specific or more recent one and flag the trade-off in a short changelog.',
      '- Reconcile any numbers that no longer add up, and mark new estimates as assumptions.',
      '- Keep the community-first framing: the first job is learning, not a profit forecast.',
      '- Do not invent measured metrics; if a number is unknown, label it as an assumption.',
      '',
      '## Annotated feedback'
    ];
    for (const [title, items] of groups) {
      lines.push('', '### ' + title);
      items.forEach(note => {
        lines.push('> ' + note.quote.replace(/\n/g, ' '));
        lines.push('Feedback: ' + note.note.replace(/\n/g, ' '));
        lines.push('');
      });
    }
    return lines.join('\n').trim();
  };

  const generate = () => {
    if (!notes.length) { status('Add at least one note first.'); return; }
    promptEl.value = buildPrompt();
    document.getElementById('notes').scrollIntoView({ behavior: 'smooth', block: 'start' });
    status('Prompt generated from ' + notes.length + ' note' + (notes.length === 1 ? '' : 's') + '.');
  };

  const copyText = async text => {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (e) {
      const area = document.createElement('textarea');
      area.value = text;
      area.style.position = 'fixed';
      area.style.top = '-1000px';
      document.body.appendChild(area);
      area.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch (e2) {}
      area.remove();
      return ok;
    }
  };

  genPrompt.addEventListener('click', generate);
  barPrompt.addEventListener('click', generate);
  copyPrompt.addEventListener('click', async () => {
    if (!promptEl.value) generate();
    if (!promptEl.value) return;
    const ok = await copyText(promptEl.value);
    status(ok ? 'Prompt copied. Paste it back into the chat.' : 'Copy blocked; select the prompt and copy it manually.');
  });
  downloadNotes.addEventListener('click', () => {
    if (!notes.length) { status('Add at least one note first.'); return; }
    const blob = new Blob([JSON.stringify({ page: location.href, version: 'v4', notes }, null, 2)], { type: 'application/json' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'delivery-pilot-review-notes.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 5000);
  });
  const clearAll = () => {
    if (!notes.length) return;
    if (!confirm('Clear all highlighted notes?')) return;
    notes = [];
    ranges.clear();
    rebuild();
    save();
    render();
    promptEl.value = '';
    status('All notes cleared.');
  };
  clearNotes.addEventListener('click', clearAll);
  barClear.addEventListener('click', clearAll);
  document.getElementById('v4-notes').addEventListener('click', () => {
    document.getElementById('notes').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  if (!highlight) status('Highlight display is not supported in this browser; notes still save.', 0);
  render();
})();
