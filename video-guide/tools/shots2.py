"""Fresh screenshots of today's build from the look-only copy (port 3100),
1440x810 at 2x, plus boxes.json: where each heading, button and card sits,
so scenes can point the camera and the spotlight at them."""
import json, re, sys
from playwright.sync_api import sync_playwright

B = 'http://127.0.0.1:3101'
OUT = 'C:/Users/USER/marketing-os-video/public/shots/'
PHOTO_POST = 'd0b87d76a2af'
VIDEO_POST = 'e8be7ba11095'
boxes = {}
only = set(sys.argv[1:])

DUMP = """() => {
  const out = [];
  const seen = new Set();
  for (const el of document.querySelectorAll('h1,h2,h3,h4,button,a.btn,.card,section,[role=tab],.seg-btn,.post-step,.chg-choice,.af-nav,.af-steps,.run-steps-box,label,.post-row,.post-card,.kpi,.needs-box')) {
    const r = el.getBoundingClientRect();
    if (r.width < 8 || r.height < 8 || r.bottom < 0 || r.top > 810 || r.right < 0 || r.left > 1440) continue;
    const st = getComputedStyle(el); if (st.visibility === 'hidden' || st.display === 'none' || +st.opacity === 0) continue;
    const text = (el.innerText || el.getAttribute('aria-label') || '').trim().split('\\n')[0].slice(0, 40);
    const key = el.tagName + text + Math.round(r.x) + Math.round(r.y);
    if (seen.has(key)) continue; seen.add(key);
    out.push({ tag: el.tagName.toLowerCase(), cls: String(el.className || '').split(' ').slice(0, 2).join('.'), text, box: [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)] });
  }
  return out;
}"""

def snap(page, name):
    if only and name not in only:
        return
    page.mouse.move(1430, 400)
    page.wait_for_timeout(500)
    page.screenshot(path=OUT + name + '.jpg', type='jpeg', quality=88)
    boxes[name] = page.evaluate(DUMP)
    print(name, len(boxes[name]))

def go(page, route, wait=3500):
    page.goto(B + '/' + route)
    page.reload()
    page.wait_for_load_state('networkidle')
    page.wait_for_timeout(wait)

def open_post(page, task):
    go(page, f'#/posts?open={task}', 2500)
    card = page.locator(f'.post-card[data-task="{task}"]')
    if card.locator('.post-row').get_attribute('aria-expanded') != 'true':
        card.locator('.post-row').click()
    page.wait_for_timeout(1500)
    card.scroll_into_view_if_needed()
    return card

with sync_playwright() as p:
    br = p.chromium.launch(headless=True, channel='chrome')
    page = br.new_page(viewport={'width': 1440, 'height': 810}, device_scale_factor=2)
    page.add_init_script("localStorage.setItem('businessChosen','1'); localStorage.setItem('activeClient',''); localStorage.setItem('theme','light');")

    for route, name in [('#/', 'home'), ('#/calendar', 'calendar'), ('#/customers', 'customers'),
                        ('#/results', 'ads'),
                        ('#/settings?tab=messages', 'autoreply')]:
        if only and name not in only: continue
        go(page, route)
        snap(page, name)

    if not only or 'ideas' in only:
        # Customers filter (22 Dec 2026): a trend card under All has a Chinese line.
        go(page, '#/ideas')
        page.locator('.tr-pill', has_text='Customers').first.click()
        page.wait_for_timeout(1500)
        snap(page, 'ideas')
    if not only or 'insights' in only:
        go(page, '#/insights?tab=overview')
        page.get_by_role('button', name='Last 30 days').first.click()
        page.wait_for_timeout(2500)
        snap(page, 'insights')
    if not only or 'competitors' in only:
        go(page, '#/insights?tab=competitors')
        page.get_by_text("What's new", exact=False).first.click()
        page.wait_for_timeout(2000)
        snap(page, 'competitors')
    if not only or 'inbox' in only:
        go(page, '#/inbox?app=instagram')
        page.get_by_text('ivy.beautyjournal').first.click()
        page.wait_for_timeout(2500)
        snap(page, 'inbox')
    if not only or 'postsend' in only:
        go(page, '#/posts')
        page.get_by_text("'DR Essence' discount").first.click()
        page.wait_for_timeout(2000)
        card = page.locator('.post-card', has_text="'DR Essence' discount").first
        card.locator('.post-step', has_text='Post').first.click()
        page.wait_for_timeout(2000)
        snap(page, 'postsend')
    if not only or 'ready' in only:
        # The look-only copy refuses Check; a stand-in answer (screenshots only)
        # lets the Ready to post window show the post as Instagram will.
        page.route('**/schedule/prepare', lambda r: r.fulfill(status=200, content_type='application/json',
            body='{"action":{"id":"stand-in","warnings":[],"summary":"Instagram post, now"},"blockers":[]}'))
        go(page, '#/posts')
        page.get_by_text("'DR Essence' discount").first.click()
        page.wait_for_timeout(2000)
        card = page.locator('.post-card', has_text="'DR Essence' discount").first
        card.locator('.post-step', has_text='Post').first.click()
        page.wait_for_timeout(1500)
        card.get_by_role('button', name='Post', exact=True).last.click()
        page.wait_for_timeout(4000)
        snap(page, 'ready')
        page.unroute('**/schedule/prepare')
        page.keyboard.press('Escape')
    if not only or 'readywa' in only:
        go(page, '#/posts')
        page.get_by_text('Year-end reminder').first.click()
        page.wait_for_timeout(2000)
        card = page.locator('.post-card', has_text='Year-end reminder').first
        card.locator('.post-step', has_text=re.compile(r'Post|Send')).first.click()
        page.wait_for_timeout(1500)
        card.get_by_role('button', name=re.compile(r'^(Post|Send)')).last.click()
        page.wait_for_timeout(3000)
        snap(page, 'readywa')
        page.keyboard.press('Escape')
    if not only or 'newpost' in only:
        go(page, '#/')
        page.get_by_role('button', name='New post').first.click()
        page.wait_for_timeout(2500)
        snap(page, 'newpost')

    if not only or {'post', 'change', 'shelves'} & only:
        card = open_post(page, PHOTO_POST)
        page.evaluate("() => document.querySelector('.post-card[data-task=\"%s\"]').scrollIntoView({block:'start'})" % PHOTO_POST)
        page.wait_for_timeout(600)
        snap(page, 'post')
        card.locator('[data-act="make-picture"]').first.click()
        page.wait_for_selector('#st-change .chg-choice', timeout=15000)
        page.wait_for_timeout(1200)
        snap(page, 'change')
        page.locator('[data-choice="pick"]').click()
        page.wait_for_timeout(1500)
        snap(page, 'shelves')
        page.keyboard.press('Escape')
        page.wait_for_timeout(800)

    if not only or 'adfilm' in only:
        # The How step of a new video (22 Dec 2026, loop film): no drawn
        # storyboard, so no burned-in hook text shows.
        go(page, '#/posts', 2500)
        card = page.locator('.post-card', has_text='New in the shop:').first
        card.locator('.post-row').click()
        page.wait_for_timeout(2000)
        page.locator('.post-card.is-open').get_by_role('button', name='Add a video').first.click()
        page.wait_for_timeout(3000)
        page.get_by_text(re.compile('Make a new video', re.I)).first.click()
        page.wait_for_timeout(5000)
        page.locator('.photo-pick-btn').first.click()
        page.wait_for_timeout(800)
        opt = page.locator('.photo-pick-list [role=option]').filter(has_text=re.compile('Scalp Care Shampoo', re.I)).first
        if opt.count():
            opt.click()
            page.wait_for_timeout(2500)
        page.evaluate("() => { const h=[...document.querySelectorAll('h2,h3')].find(x=>/Make a video/.test(x.textContent)); if (h) h.scrollIntoView({block:'start'}); }")
        page.wait_for_timeout(800)
        snap(page, 'adfilm')

    if not only or 'askai' in only:
        go(page, '#/')
        page.locator('.ask-ai-btn, [data-ask-ai], button[aria-label*="Ask AI"]').first.click()
        page.wait_for_timeout(1800)
        snap(page, 'askai')

    # Loop film round 2 (22 Dec 2026): set up, trends, and what a worker sees.
    if not only or 'onboard' in only:
        go(page, '#/onboard')
        page.locator('#ob-about-url').fill('www.aphairbeauty.com.my')
        page.wait_for_timeout(400)
        snap(page, 'onboard')
    if not only or 'profile' in only:
        go(page, '#/profile')
        snap(page, 'profile')
    if not only or 'shop' in only:
        # Tools and accessories: an item photo under All has Chinese words.
        go(page, '#/shop')
        page.locator('button', has_text='Tools and accessories').first.click()
        page.wait_for_timeout(2000)
        snap(page, 'shop')
    if not only or 'trends' in only:
        go(page, '#/insights?tab=trends')
        snap(page, 'trends')
    if not only or 'askowner' in only:
        # A worker's Ready to post (stand-in answers, screenshots only): the
        # real page with the role a worker gets, and Check's answer.
        page.route('**/team/me', lambda r: r.fulfill(status=200, content_type='application/json',
            body='{"on":true,"signup":false,"online":false,"me":{"name":"Aina","role":"worker"},"members":[]}'))
        page.route('**/schedule/prepare', lambda r: r.fulfill(status=200, content_type='application/json',
            body='{"action":{"id":"stand-in","warnings":[],"summary":"Instagram post, now","ownerApproves":true},"blockers":[]}'))
        go(page, '#/posts')
        page.get_by_text("'DR Essence' discount").first.click()
        page.wait_for_timeout(2000)
        card = page.locator('.post-card', has_text="'DR Essence' discount").first
        card.locator('.post-step', has_text='Post').first.click()
        page.wait_for_timeout(1500)
        card.get_by_role('button', name='Post', exact=True).last.click()
        page.wait_for_timeout(4000)
        snap(page, 'askowner')
        page.unroute('**/schedule/prepare')
        page.unroute('**/team/me')
        page.keyboard.press('Escape')

    br.close()

old = {}
try:
    old = json.load(open(OUT + 'boxes.json', encoding='utf-8'))
except Exception:
    pass
old.update(boxes)
json.dump(old, open(OUT + 'boxes.json', 'w', encoding='utf-8'), indent=0)
