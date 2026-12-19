"""Browser smoke tests for the standalone production file and rendered UI."""
import json
import os
from pathlib import Path
import subprocess
from threading import Thread
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
from shutil import which

from playwright.sync_api import sync_playwright, expect

root = Path(__file__).resolve().parents[1]
shots = root / 'docs/img'
stages = json.loads(subprocess.check_output(['node', 'tests/fixtures.mjs'], cwd=root))
storage = 'echolight.arcade.v2'
errors = []


def capture(name):
    if os.getenv('CAPTURE'):
        shots.mkdir(exist_ok=True)
        page.screenshot(path=shots / (name + '.png'))


def click(a):
    page.locator(f'button[data-act="{a}"]:visible').last.click()


def state():
    return page.evaluate('(k)=>JSON.parse(localStorage.getItem(k))', storage)


def load(scene):
    page.evaluate("""([k,w])=>{
    const s=JSON.parse(localStorage.getItem(k));s.active=w;
    sessionStorage.setItem("next",JSON.stringify(s))
    }""", [storage, scene])
    page.reload()
    click('play')


with ThreadingHTTPServer(('127.0.0.1', 0), partial(SimpleHTTPRequestHandler, directory=root/'dist')) as server, sync_playwright() as p:
    Thread(target=server.serve_forever, daemon=True).start()
    url=f'http://127.0.0.1:{server.server_port}/'
    browser = p.chromium.launch(executable_path=os.getenv('CHROMIUM') or which('chromium'))
    page = browser.new_page(viewport={'width':1280,'height':720})
    page.set_default_timeout(7000)
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.add_init_script("""const nextFixture=sessionStorage.getItem('next')
    if(nextFixture) {
      localStorage.setItem('echolight.arcade.v2',nextFixture)
      sessionStorage.removeItem('next')
    }""")
    page.goto(url)
    expect(page).to_have_title('Echolight')
    page.wait_for_timeout(700)
    capture('Titel')
    for action in ['shop','help','records','settings','journal']:
        click(action)
        expect(page.locator('dialog')).to_be_visible()
        if action == 'settings':
            page.locator('input[data-key="music"]').fill('27')
        page.keyboard.press('Escape')
    click('play')
    page.wait_for_timeout(600)
    capture('Mondkai')
    page.keyboard.down('d')
    page.wait_for_timeout(250)
    page.keyboard.down('Space')
    page.wait_for_timeout(205)
    page.keyboard.up('Space')
    page.keyboard.down('Space')
    page.keyboard.down('j')
    page.wait_for_timeout(185)
    page.keyboard.up('d')
    page.keyboard.up('Space')
    page.keyboard.up('j')
    page.keyboard.press('Escape')
    snap=state()
    assert snap['active']['player']['x']>40 and snap['music']==27
    click('home')
    page.reload()
    click('play')
    click('pause')
    assert abs(state()['active']['player']['x']-snap['active']['player']['x'])<25
    click('abandon')
    click('new')
    assert state()['attempts']==2
    for i, name in ((2,'Anker'),(3,'Schmelzwerk'),(5,'Pyra'),(6,'Himmelsbruecke'),(8,'Nox')):
        load(stages[i])
        page.keyboard.down('j')
        page.wait_for_timeout(830)
        capture(name)
        page.keyboard.up('j')
    # Approach a hatch in a cleared area, save in its chamber and return.
    import copy
    pier=copy.deepcopy(stages[0])
    pier['enemies']=[]
    i,landing=next((i,f) for i,f in enumerate(pier['map']['platforms']) if f['x']==1378)
    pier['player'].update(x=1492,y=landing['y'],ground=i)
    pier['cam']=1321
    load(pier)
    page.keyboard.press('s')
    expect(page.locator('.where strong')).to_have_text('Tauchglocke')
    page.wait_for_timeout(450)
    capture('Tauchglocke')
    page.keyboard.press('q')
    expect(page.locator('.arm')).to_have_text('Fächer')
    click('pause')
    click('home')
    page.reload()
    click('play')
    expect(page.locator('.arm')).to_have_text('Fächer')
    expect(page.locator('.where strong')).to_have_text('Tauchglocke')
    page.keyboard.press('s')
    expect(page.locator('.where strong')).to_have_text('01 · Mondkai')
    assert state()['active']['player']['x']==1492
    page.keyboard.press('s')
    expect(page.locator('.where strong')).to_have_text('Tauchglocke')
    vault=state()['active']
    vault['player'].update(x=574,y=156,ground=-1)
    vault['cam']=148
    load(vault)
    page.keyboard.press('s')
    expect(page.locator('dialog h2')).to_have_text('Tauchglocke')
    assert state()['echoes']==1 and not state()['active']['vault']
    click('close')
    expect(page.locator('.arm')).to_have_text('Lanze')
    # Explicit save fixtures cover rewards, game over, purchases and the ending.
    won=stages[0]
    won['end']='clear'
    load(won)
    choices=page.locator('dialog [data-act^="mod-"]')
    expect(choices).to_have_count(3)
    page.wait_for_timeout(300)
    capture('Module')
    choices.first.click()
    assert state()['active']['run']['stage']==1
    fail=stages[1]
    fail['player']['y']=281
    fail['run'].update(hp=1, coins=50)
    load(fail)
    click('garage')
    before=state()['money']
    click('buy-0')
    assert state()['rank'][0]==1 and state()['money']==before-35
    click('close')
    final=stages[8]
    final['enemies'][0]['hp']=0.1
    load(final)
    page.keyboard.down('j')
    expect(page.locator('dialog h2')).to_have_text('Licht zurück')
    page.keyboard.up('j')
    click('home')
    click('records')
    click('hard')
    assert state()['hard']
    page.evaluate('''()=>{const k='echolight.arcade.v2';const s=JSON.parse(localStorage.getItem(k));s.echoes=7;localStorage.setItem(k,JSON.stringify(s))}''')
    load(final)
    page.keyboard.down('j')
    expect(page.locator('[data-act=rescue]')).to_be_visible()
    page.keyboard.up('j')
    wins=state()['wins']
    page.reload()
    click('play')
    click('rescue')
    assert state()['wins']==wins+1 and not state()['active']
    expect(page.locator('dialog h2')).to_have_text('Elf Namen')
    assert state()['rescued']
    print('Desktop, save/load, module choice, defeat, workshop and ending passed.')
    page.close()
    page=browser.new_page(viewport={'width':844,'height':390},has_touch=True)
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.add_init_script("""const nextFixture=sessionStorage.getItem('next')
    if(nextFixture) {
      localStorage.setItem('echolight.arcade.v2',nextFixture)
      sessionStorage.removeItem('next')
    }""")
    page.goto(url)
    page.locator('.big').tap()
    page.wait_for_timeout(600)
    capture('Mobil')
    page.locator('.arm').tap()
    expect(page.locator('.arm')).to_have_text('Fächer')
    page.locator('[data-control="dash"]').tap()
    page.wait_for_timeout(260)
    click('pause')
    assert state()['active']['player']['x']>85
    click('close')
    for w,h in [(320,480),(360,640),(390,844),(540,720),(820,1024),(568,320),(640,360),(915,412),(1280,720)]:
        page.set_viewport_size(dict(width=w,height=h))
        bad=page.locator('button[data-control], [data-act="pause"], .arm').evaluate_all("""
          els=>els.filter(e=>{
            const b=e.getBoundingClientRect()
            return b.x<0||b.right>innerWidth+1||b.bottom>innerHeight+1||
              !e.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2))
          }).map(e=>e.ariaLabel)
        """)
        assert not bad,(w,h,bad)
    print('Touch controls, 9 sizes passed.')
    browser.close()
    server.shutdown()
    assert not errors,errors

