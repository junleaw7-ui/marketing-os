// A Save to Marketing OS button on every ad shown in Facebook Ad Library.
// An ad is found by its library number (the only long number written after a
// colon in any language), and its card is the widest box around that number
// that holds no second ad. Reads only what is on the screen, on a press.
(() => {
  const NUMBER = /[:：]\s*(\d{14,20})\s*$/;
  const MAX_CARD = 760; // a card is never wider than this; the page is

  function numberIn(node) {
    const t = (node.nodeValue || '').trim();
    if (!t || t.length > 80) return '';
    const m = t.match(NUMBER);
    return m ? m[1] : '';
  }
  function findNumbers(root) {
    const found = [];
    const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) {
      const id = numberIn(walk.currentNode);
      const el = walk.currentNode.parentElement;
      // A long number in the ad's own words (a phone) is not its library number.
      if (id && !/^pre/.test(getComputedStyle(el).whiteSpace)) found.push({ id, el });
    }
    return found;
  }
  const media = (el) => el.querySelector('video') || bigPictures(el).length;
  function cardOf(el, all) {
    let card = null;
    for (let box = el; box && box !== document.body; box = box.parentElement) {
      if (all.some((x) => x.el !== el && box.contains(x.el))) break;
      if (box.offsetWidth > MAX_CARD && card) break;
      if (media(box)) card = box;
    }
    return card;
  }
  // The brand's small round picture is left out.
  function bigPictures(el) {
    return [...el.querySelectorAll('img')].filter((i) => /\.fbcdn\.net$/i.test(hostOf(i.currentSrc || i.src)) && (i.offsetWidth || i.naturalWidth) >= 120);
  }
  function hostOf(url) { try { return new URL(url).hostname; } catch (e) { return ''; } }
  function brandOf(card) {
    for (const a of card.querySelectorAll('a[href]')) {
      const u = (() => { try { return new URL(a.href); } catch (e) { return null; } })();
      const text = a.textContent.trim();
      if (u && u.hostname === 'www.facebook.com' && !u.pathname.startsWith('/ads/') && text && text.length <= 80) return text;
    }
    return '';
  }
  // The ad's own words: the longest block that keeps its line breaks.
  function wordsOf(card) {
    let best = '';
    for (const el of card.querySelectorAll('div, span')) {
      if (el.closest('.mos-save')) continue;
      if (!/^pre/.test(getComputedStyle(el).whiteSpace)) continue;
      const t = el.innerText.trim();
      if (t.length > best.length) best = t;
    }
    return best.slice(0, 1500);
  }
  function read(card, adId) {
    const v = card.querySelector('video');
    const src = v ? v.currentSrc || v.src || (v.querySelector('source') || {}).src || '' : '';
    const images = bigPictures(card).map((i) => i.currentSrc || i.src);
    if (v && v.poster) images.unshift(v.poster);
    return {
      adId, brand: brandOf(card), words: wordsOf(card), link: `https://www.facebook.com/ads/library/?id=${adId}`,
      video: /^https:/.test(src) ? src : '', images: [...new Set(images)],
    };
  }

  function addButton(card, adId) {
    const box = document.createElement('div');
    box.className = 'mos-save';
    box.dataset.ad = adId;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = 'Save to Marketing OS';
    const say = document.createElement('p');
    say.setAttribute('role', 'status');
    box.append(btn, say);
    btn.addEventListener('click', async (e) => {
      e.preventDefault();
      e.stopPropagation();
      btn.disabled = true;
      btn.textContent = 'Saving…';
      say.textContent = '';
      let got;
      try { got = await chrome.runtime.sendMessage({ type: 'save', ad: read(card, adId) }); } catch (err) { got = { error: 'The button was updated. Refresh this page and press Save again.' }; }
      if (!got || got.error) {
        btn.disabled = false;
        btn.textContent = 'Save to Marketing OS';
        say.textContent = (got && got.error) || 'Could not save this ad.';
        return;
      }
      btn.textContent = got.out.already ? 'Already saved' : 'Saved';
      box.classList.add('is-done');
      say.textContent = got.out.coverOnly ? 'Only the cover came through. Use Record in Marketing OS for the video.' : `In ${got.out.business}.`;
    });
    card.appendChild(box);
  }

  function scan() {
    const all = findNumbers(document.body);
    for (const x of all) {
      const card = cardOf(x.el, all);
      if (card && !card.querySelector('.mos-save')) addButton(card, x.id);
    }
  }
  let soon = 0;
  new MutationObserver(() => { clearTimeout(soon); soon = setTimeout(scan, 400); }).observe(document.body, { childList: true, subtree: true });
  scan();
})();
