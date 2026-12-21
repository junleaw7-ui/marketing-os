/* One chat box for every place a person says what they want (21 Dec 2026,
 * the owner's choice): the words, + at the bottom left (opens the photos and
 * files at once; a pasted screenshot or a dragged picture works too, without
 * being shown) and the microphone at the bottom right.
 * One line, like ChatGPT's (21 Dec 2026, the owner's choice): + , the words,
 * the mic and send sit in one rounded box; it grows as the words wrap.
 * add: false leaves out + where no file can go with the words.
 *
 *   CHATBOX.html({ id, inputId, cls, placeholder, label, value, send, accept, add, max })
 *   CHATBOX.wire(root, { onInput, onFiles, onSend }) → { value, files, clear, busy }
 *
 * onFiles(fileList) gets the picked, pasted or dropped files and returns the
 * chips to show ({ id, name, thumb }); without it a picture is saved to the
 * business's photos (/media/upload). Every chip has × to take it off.
 */
window.CHATBOX = (() => {
  const esc = (s) => escapeHtml(String(s == null ? '' : s));
  const ic = (name, size = 16) => (window.licon ? window.licon(name, size) : '');

  function html({ id = '', inputId = '', cls = '', placeholder = '', label = '', value = '', send = false, accept = 'image/*', add = true, max = 0 } = {}) {
    const tid = inputId || (id ? `cbx-${id}` : '');
    return `<div class="cbx" data-cbx="${esc(id)}">
      ${label ? `<label class="cbx-label"${tid ? ` for="${esc(tid)}"` : ''}>${esc(label)}</label>` : ''}
      <div class="cbx-box">
        <div class="cbx-files" hidden></div>
        <div class="cbx-line">
          ${add ? `<button type="button" class="cbx-btn cbx-add" title="Add a photo or screenshot" aria-label="Add a photo or screenshot">${ic('plus', 18)}</button>
          <input type="file" class="cbx-file" accept="${esc(accept)}" multiple hidden>` : ''}
          <textarea${tid ? ` id="${esc(tid)}"` : ''} class="cbx-text${cls ? ` ${esc(cls)}` : ''}" rows="1"${max ? ` maxlength="${Number(max)}"` : ''} data-no-mic placeholder="${esc(placeholder)}"${label ? '' : ` aria-label="${esc(placeholder || 'Your words')}"`}>${esc(value)}</textarea>
          ${window.VOICE && window.VOICE.supported ? `<button type="button" class="cbx-btn cbx-mic" title="Say it" aria-label="Say it" aria-pressed="false">${ic('mic')}</button>` : ''}
          ${send ? `<button type="button" class="cbx-btn cbx-send" title="Send" aria-label="Send" disabled>${ic('arrow-up')}</button>` : ''}
        </div>
      </div>
    </div>`;
  }

  async function uploadPictures(files) {
    const out = [];
    for (const f of files) {
      if (!/^image\//.test(f.type)) { showToast('Add a photo or a screenshot.', 'error'); continue; }
      const res = await postDashboard('/media/upload', { clientName: state.activeClient, name: (f.name || 'screenshot').replace(/\.[^.]+$/, ''), base64: await readFileBase64(f), ref: true });
      const it = res.item || (res.items && res.items[0]);
      if (it) out.push({ id: it.id, name: f.name || 'screenshot.png', thumb: `${it.url}?${mediaQ()}` });
    }
    return out;
  }

  // Files for a written run (files.js): a picture, PDF or sheet goes up to
  // /files/upload and its id goes with the words.
  async function uploadFiles(files) {
    const out = [];
    for (const f of files) {
      const res = await postDashboard('/files/upload', { clientName: state.activeClient, name: f.name || 'screenshot.png', data: await readFileBase64(f) });
      out.push({ id: res.file.id, name: f.name || 'screenshot.png', thumb: /^image\//.test(f.type) ? URL.createObjectURL(f) : '' });
    }
    return out;
  }

  function wire(root, { onInput = () => {}, onFiles = uploadPictures, onSend = null } = {}) {
    const box = root.matches && root.matches('.cbx') ? root : root.querySelector('.cbx');
    if (!box) return null;
    const ta = box.querySelector('.cbx-text');
    const input = box.querySelector('.cbx-file');
    const list = box.querySelector('.cbx-files');
    const send = box.querySelector('.cbx-send');
    const inner = box.querySelector('.cbx-box');
    let files = [];
    let busy = false;
    // The box grows with the words (up to about 8 lines, then it scrolls)
    // and its ends round less once it is more than one line.
    const fit = () => {
      ta.style.height = 'auto';
      // Empty, it stays one line even when its hint is long.
      const h = ta.value ? Math.min(ta.scrollHeight, 180) : 36;
      ta.style.height = `${h}px`;
      inner.classList.toggle('is-tall', h > 40 || files.length > 0);
    };
    const changed = () => {
      if (send) send.disabled = busy || (!ta.value.trim() && !files.length);
      fit();
      onInput({ text: ta.value, files });
    };
    const paint = () => {
      list.hidden = !files.length;
      list.innerHTML = files.map((f, i) => `<span class="cbx-chip">${f.thumb ? `<img src="${esc(f.thumb)}" alt="">` : ic('file', 14)}<span>${esc(f.name)}</span><button type="button" data-drop="${i}" aria-label="Take off ${esc(f.name)}">${ic('x', 12)}</button></span>`).join('');
    };
    async function take(fileList) {
      const picked = Array.from(fileList || []);
      if (!picked.length) return;
      box.classList.add('is-adding');
      try {
        const chips = await onFiles(picked);
        files = [...files, ...(chips || [])].slice(0, 4);
        paint();
        changed();
      } catch (err) { showToast(err.message || 'That file could not be added.', 'error'); }
      box.classList.remove('is-adding');
    }
    const addBtn = box.querySelector('.cbx-add');
    if (addBtn) {
      addBtn.addEventListener('click', () => input.click());
      input.addEventListener('change', () => { take(input.files); input.value = ''; });
    }
    list.addEventListener('click', (e) => {
      const b = e.target.closest('[data-drop]');
      if (!b) return;
      files.splice(Number(b.dataset.drop), 1);
      paint();
      changed();
    });
    ta.addEventListener('input', changed);
    // A screenshot pasted with Ctrl+V, or a picture dragged onto the box.
    if (addBtn) ta.addEventListener('paste', (e) => {
      const pics = Array.from((e.clipboardData && e.clipboardData.files) || []).filter((f) => /^image\//.test(f.type));
      if (pics.length) { e.preventDefault(); take(pics); }
    });
    if (addBtn) box.addEventListener('dragover', (e) => { if (e.dataTransfer && Array.from(e.dataTransfer.types || []).includes('Files')) { e.preventDefault(); box.classList.add('is-drop'); } });
    box.addEventListener('dragleave', () => box.classList.remove('is-drop'));
    if (addBtn) box.addEventListener('drop', (e) => { if (e.dataTransfer && e.dataTransfer.files.length) { e.preventDefault(); box.classList.remove('is-drop'); take(e.dataTransfer.files); } });
    const mic = box.querySelector('.cbx-mic');
    if (mic) mic.addEventListener('click', () => window.VOICE.toggleFor(ta, mic));
    if (send && onSend) {
      send.addEventListener('click', () => onSend({ text: ta.value.trim(), files }));
      ta.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !send.disabled) { e.preventDefault(); onSend({ text: ta.value.trim(), files }); } });
    }
    requestAnimationFrame(fit);
    return {
      value: () => ta.value.trim(),
      set: (text) => { ta.value = text; changed(); ta.focus(); },
      files: () => files.slice(),
      clear: () => { ta.value = ''; files = []; paint(); changed(); },
      busy: (on) => { busy = Boolean(on); ta.disabled = busy; changed(); },
      focus: () => ta.focus(),
    };
  }

  return { html, wire, uploadPictures, uploadFiles };
})();
