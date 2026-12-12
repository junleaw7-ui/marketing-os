/* Quick results: one typed line, such as "serum post 1.2k views 40 likes",
 * read by fixed rules into numbers and the post they belong to. Nothing is
 * guessed by a model: a number is kept only when a word beside it says what
 * it is, and the owner sees what was read before anything is saved.
 * Used by Home (public/app.js) and by scripts/quick-results-test.js.
 */
(function (root) {
  // The word after (or before) a number says what it counts.
  const KINDS = {
    views: 'views', view: 'views', plays: 'views', play: 'views', tontonan: 'views', 次观看: 'views', 观看: 'views',
    likes: 'likes', like: 'likes', reactions: 'likes', reaction: 'likes', suka: 'likes', 赞: 'likes',
    comments: 'comments', comment: 'comments', komen: 'comments', 评论: 'comments',
    replies: 'replies', reply: 'replies', balasan: 'replies', 回复: 'replies',
    orders: 'orders', order: 'orders', sales: 'orders', sale: 'orders', pesanan: 'orders', 订单: 'orders',
  };
  const APPS = {
    ig: 'instagram', insta: 'instagram', instagram: 'instagram',
    fb: 'facebook', facebook: 'facebook',
    tiktok: 'tiktok', tt: 'tiktok',
    wa: 'whatsapp', whatsapp: 'whatsapp',
    email: 'email', gmail: 'email',
    xhs: 'xiaohongshu', xiaohongshu: 'xiaohongshu', 小红书: 'xiaohongshu',
    shopee: 'shopee', lazada: 'lazada', linkedin: 'linkedin',
  };
  const STOP = new Set(['post', 'posts', 'the', 'a', 'an', 'on', 'for', 'and', 'with', 'got', 'had', 'has', 'have', 'its', 'it', 'our', 'my', 'of', 'in', 'at', 'to', 'yang', 'dan', 'untuk', 'reel', 'reels', 'story', 'video']);
  const words = (s) => String(s || '').toLowerCase().normalize('NFKC').match(/[\p{L}\p{N}]+/gu) || [];

  // "1.2k" -> 1200, "1,250" -> 1250, "2m" -> 2000000. Whole numbers only.
  function amount(num, unit) {
    const n = Number(String(num).replace(/,/g, ''));
    if (!Number.isFinite(n)) return null;
    const x = unit === 'k' ? n * 1e3 : unit === 'm' ? n * 1e6 : n;
    return Math.round(x);
  }

  // Numbers: "1.2k views 40 likes" or "views 1.2k, likes 40": the line is
  // read as a row of numbers and count words, and the way the first pair is
  // written (number first or word first) is how every pair is read. Returns
  // the numbers, the text left once they are taken out, and any number with
  // no word beside it.
  function readNumbers(text) {
    const src = String(text || '').toLowerCase().normalize('NFKC');
    const re = /(\d[\d,]*(?:\.\d+)?)(?:\s*([km])(?![\p{L}]))?|[\p{L}]+/gu;
    const toks = [];
    let m;
    while ((m = re.exec(src))) {
      if (m[1] !== undefined) toks.push({ n: amount(m[1], m[2]), at: m.index, end: re.lastIndex });
      else if (KINDS[m[0]]) toks.push({ k: KINDS[m[0]], at: m.index, end: re.lastIndex });
      else toks.push({ w: m[0], at: m.index, end: re.lastIndex });
    }
    const firstPair = toks.findIndex((t, i) => (t.n !== undefined && toks[i + 1] && toks[i + 1].k) || (t.k && toks[i + 1] && toks[i + 1].n !== undefined));
    const numFirst = firstPair < 0 || toks[firstPair].n !== undefined;
    const found = {};
    const clash = [];
    const used = new Set();
    for (let i = 0; i < toks.length - 1; i += 1) {
      const [x, y] = numFirst ? [toks[i], toks[i + 1]] : [toks[i + 1], toks[i]];
      if (used.has(i) || x.n === undefined || x.n === null || !y.k) continue;
      if (found[y.k] !== undefined && found[y.k] !== x.n) clash.push(y.k);
      found[y.k] = x.n;
      used.add(i); used.add(i + 1);
    }
    const rest = toks.filter((t, i) => !used.has(i) && t.w).map((t) => t.w).join(' ');
    const loose = toks.filter((t, i) => !used.has(i) && t.n !== undefined).map((t) => t.n);
    return { numbers: found, rest, loose, clash };
  }

  // Which post: the posts' topic and app words that the line also has.
  // posts: [{ id, topic, platform }]. Returns the best ones, best first;
  // more than one when they score the same.
  function matchPosts(rest, posts) {
    const said = words(rest).filter((w) => !STOP.has(w));
    const apps = new Set(said.map((w) => APPS[w]).filter(Boolean));
    const topicWords = said.filter((w) => !APPS[w]);
    const scored = posts.map((p) => {
      const own = new Set(words(p.topic).filter((w) => !STOP.has(w)));
      const plat = words(p.platform).map((w) => APPS[w] || w);
      let score = 0;
      topicWords.forEach((w) => {
        if (own.has(w)) score += 2;
        else if (w.length >= 4 && [...own].some((o) => o.startsWith(w) || w.startsWith(o))) score += 1;
      });
      const appOk = !apps.size || plat.some((x) => apps.has(x));
      return { post: p, score: appOk ? score + (apps.size ? 1 : 0) : -1 };
    }).filter((s) => s.score > 0);
    if (!scored.length) return [];
    const top = Math.max(...scored.map((s) => s.score));
    return scored.filter((s) => s.score === top).map((s) => s.post);
  }

  // The whole line: { numbers, matches, problem }. problem is a sentence to
  // show when there is nothing to save yet.
  function parseQuickResults(text, posts) {
    const { numbers, rest, loose, clash } = readNumbers(text);
    if (clash.length) return { numbers, matches: [], problem: `Two different numbers for ${clash[0]}. Type it once.` };
    if (!Object.keys(numbers).length) {
      return { numbers, matches: [], problem: loose.length ? 'Say what each number is, e.g. 1.2k views 40 likes.' : 'Type the numbers, e.g. 1.2k views 40 likes.' };
    }
    const matches = matchPosts(rest, posts || []);
    return { numbers, matches, problem: matches.length ? '' : 'Which post? Add a word from its topic, or pick it below.' };
  }

  const api = { parseQuickResults, readNumbers, matchPosts, amount };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.QUICK_RESULTS = api;
}(typeof window !== 'undefined' ? window : globalThis));
