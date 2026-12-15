const $ = (id) => document.getElementById(id);
const say = (t) => { $('say').textContent = t || ''; };
const connect = (code, address) => chrome.runtime.sendMessage({ type: 'connect', code, address });

function show(out, saved) {
  $('connect').hidden = true;
  $('ready').hidden = false;
  const options = [new Option(`The one open in Marketing OS${out.current ? ` (${out.current})` : ''}`, 'open'), ...out.businesses.map((b) => new Option(b.name, `b:${b.id}`))];
  $('business').replaceChildren(...options);
  const want = typeof saved.business === 'string' ? `b:${saved.business}` : 'open';
  $('business').value = options.some((o) => o.value === want) ? want : 'open';
}

async function start() {
  const saved = await chrome.storage.local.get(['code', 'address', 'business']);
  if (!saved.code) { $('connect').hidden = false; $('code').focus(); return; }
  const got = await connect(saved.code, saved.address);
  if (got.error) { say(got.error); $('connect').hidden = false; $('code').value = saved.code; return; }
  show(got.out, saved);
}

// The code, with another address in front only when Marketing OS does not run
// on port 3000 (Settings shows it like that): 3100/XXXX-XXXX-XXXX.
$('connect').addEventListener('submit', async (e) => {
  e.preventDefault();
  say('');
  const [, port, code] = $('code').value.trim().match(/^(?:(\d{2,5})\/)?(.*)$/);
  if (!code) { say('Type your code first.'); return; }
  const address = port ? `http://127.0.0.1:${port}` : '';
  const got = await connect(code, address);
  if (got.error) { say(got.error); return; }
  await chrome.storage.local.set({ code, address });
  show(got.out, {});
});
$('business').addEventListener('change', async (e) => {
  if (e.target.value === 'open') await chrome.storage.local.remove('business');
  else await chrome.storage.local.set({ business: e.target.value.slice(2) });
});
$('off').addEventListener('click', async () => {
  await chrome.storage.local.clear();
  $('ready').hidden = true;
  $('connect').hidden = false;
  $('code').value = '';
  $('code').focus();
});
start();
