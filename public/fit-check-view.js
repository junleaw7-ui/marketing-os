/* "Fits your business?" (fit-check.js on the server): a small button on an
 * idea, a competitor point or a saved competitor ad. On the owner's click the
 * AI judges it against the brand and the Shop; fixed rules on the server keep
 * the verdict honest. The answer stays on the item.
 */
(function () {
  const esc = (s) => escapeHtml(String(s == null ? '' : s));
  const LABEL = { yes: ['circle-check', 'Fits your business'], partly: ['circle-alert', 'Partly fits'], no: ['circle-alert', 'Does not fit'] };
  let cache = { client: null, fits: {} };
  const keyOf = (kind, id) => `${kind}:${String(id).slice(0, 200)}`;

  async function load() {
    const c = state.activeClient || '';
    if (cache.client === c) return cache.fits;
    try { cache = { client: c, fits: (await getDash(`/fits?${mediaQ()}`)).fits || {} }; } catch (e) { cache = { client: c, fits: {} }; }
    return cache.fits;
  }

  // The verdict, or the button that asks for it.
  function html(kind, id) {
    const f = cache.client === (state.activeClient || '') ? cache.fits[keyOf(kind, id)] : null;
    if (!f) return `<button type="button" class="link-btn fit-ask" data-fit-kind="${esc(kind)}" data-fit-id="${esc(id)}">${licon('badge-check', 13)} Fits us?</button>`;
    const l = LABEL[f.fit] || LABEL.partly;
    return `<div class="fit-line is-${esc(f.fit)}">${licon(l[0], 13)}<span><b>${esc(l[1])}</b>${f.why ? `: ${esc(f.why)}` : ''}${f.product ? ` <span class="fit-prod">· ${esc(f.product)}</span>` : ''}</span>${f.careful ? `<small class="fit-careful">${esc(f.careful)}</small>` : ''}</div>`;
  }

  // Wires every button inside `root`, and fills the verdict in place.
  function wire(root, { text } = {}) {
    root.querySelectorAll('.fit-ask').forEach((b) => b.addEventListener('click', async (e) => {
      e.stopPropagation();
      const kind = b.dataset.fitKind; const id = b.dataset.fitId;
      b.disabled = true;
      b.innerHTML = `${licon('loader', 13)} Checking…`;
      try {
        if (cache.client !== (state.activeClient || '')) cache = { client: state.activeClient || '', fits: {} };
        const out = await postDashboard('/fit-check', { clientName: state.activeClient, kind, id, text: typeof text === 'function' ? text(kind, id) : '' });
        cache.fits[out.key] = out.fit;
        const tmp = document.createElement('div');
        tmp.innerHTML = html(kind, id);
        b.replaceWith(tmp.firstElementChild);
      } catch (err) {
        b.disabled = false;
        b.innerHTML = `${licon('badge-check', 13)} Fits us?`;
        showToast(err.message, 'error');
      }
    }));
  }

  window.FIT_CHECK = { load, html, wire };
})();
