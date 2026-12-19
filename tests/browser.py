"""Production browser checks for Low Signal, the archive, and the PWA."""
import argparse
import copy
import json
import os
import re
import subprocess
from contextlib import contextmanager
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import copytree, which
from tempfile import TemporaryDirectory
from threading import Thread
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

root = Path(__file__).resolve().parents[1]
shots = root / 'docs/img'
storage = 'echolight.arcade.v2'
errors = []


class LocalAssets(SimpleHTTPRequestHandler):
    def log_message(self, *_args):
        pass


@contextmanager
def serve(directory):
    with ThreadingHTTPServer(('127.0.0.1', 0), partial(LocalAssets, directory=directory)) as server:
        Thread(target=server.serve_forever, daemon=True).start()
        try:
            yield f'http://127.0.0.1:{server.server_port}/'
        finally:
            server.shutdown()


def new_page(browser, **kwargs):
    tab = browser.new_page(**kwargs)
    tab.set_default_timeout(7000)
    tab.on('pageerror', lambda error: errors.append(str(error)))
    tab.add_init_script("""const fixture = sessionStorage.getItem('next')
    if (fixture) {
      localStorage.setItem('echolight.arcade.v2', fixture)
      sessionStorage.removeItem('next')
    }""")
    return tab


def capture(name):
    requested = (os.getenv('CAPTURE')
                 or os.getenv('LOW') and name.startswith('LowSignal-')
                 or os.getenv('TIDE') and name in ('Titel', 'BlackTide', 'Sturmdeich', 'Glockenriff', 'Sirene'))
    if requested:
        shots.mkdir(exist_ok=True)
        page.screenshot(path=shots / (name + '.png'), animations='disabled')


def review(name):
    directory = os.getenv('QA_REVIEW')
    if directory:
        Path(directory).mkdir(parents=True, exist_ok=True)
        page.screenshot(path=Path(directory) / (name + '.png'), animations='disabled')


def action(name):
    return page.locator(f'button[data-act="{name}"]:visible').last


def click(name):
    action(name).click()


def archive(name):
    if not page.locator('dialog.archive[open]').is_visible():
        click('archive')
    click(name)


def state():
    return page.evaluate('(key) => JSON.parse(localStorage.getItem(key))', storage)


def restore(save):
    page.evaluate('(save) => sessionStorage.setItem("next", JSON.stringify(save))', save)
    page.reload()


def load(scene, slot='active'):
    save = state()
    save[slot] = scene
    restore(save)
    if slot == 'tideActive':
        archive('tide')
        click('continue-tide')
    elif slot == 'lowActive':
        click('low-continue')
    else:
        archive('play')


def test_archive(url):
    page.goto(url)
    expect(page).to_have_title('Echolight')
    page.wait_for_timeout(700)
    capture('Titel')
    click('settings')
    page.locator('input[data-key="music"]').fill('27')
    page.keyboard.press('Escape')
    for action in ['shop', 'help', 'records', 'journal']:
        archive(action)
        expect(page.locator('dialog')).to_be_visible()
        page.keyboard.press('Escape')
    archive('play')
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
    archive('play')
    click('pause')
    assert abs(state()['active']['player']['x']-snap['active']['player']['x'])<25
    # Play the timed expedition without displacing the paused campaign.
    click('home')
    campaign = state()['active']
    archive('tide')
    page.wait_for_timeout(320)
    capture('BlackTide')
    click('trial-race')
    expect(page.locator('.arm')).to_have_text('Bumerang')
    expect(page.locator('.boost')).to_have_text(re.compile(r'^(02:00|01:5[0-9])$'))
    page.keyboard.press('q')
    expect(page.locator('.arm')).to_have_text('Splitter')
    page.keyboard.down('j')
    page.wait_for_timeout(700)
    capture('Sturmdeich')
    page.keyboard.up('j')
    click('pause')
    click('journal')
    expect(page.locator('dialog h2')).to_have_text('Black Tide')
    click('close')
    click('home')
    run = state()['tideActive']['run']
    assert state()['active']==campaign
    page.reload()
    archive('tide')
    click('continue-tide')
    expect(page.locator('.arm')).to_have_text('Splitter')
    click('pause')
    assert state()['tideActive']['run']['seed']==run['seed']
    click('home')
    archive('tide')
    click('trial-depth')
    click('close')
    assert state()['tideAttempts']==1
    click('trial-depth')
    click('begin-depth')
    assert state()['tideAttempts']==2 and state()['tideActive']['run']['trial']=='depth'
    expire=copy.deepcopy(stages[9])
    expire['run'].update(trial='race',elapsed=119.95,coins=7)
    load(expire, 'tideActive')
    expect(page.locator('dialog h2')).to_have_text('Zeit abgelaufen')
    assert state()['money']==7 and not state()['tideActive']
    click('new')
    assert state()['money']==7 and state()['tideActive']['run']['trial']=='race'
    gate=copy.deepcopy(stages[9])
    gate['end']='clear'
    load(gate, 'tideActive')
    page.locator('dialog [data-act^="mod-"]').first.click()
    expect(page.locator('.where strong')).to_contain_text('Glockenriff')
    assert state()['tideActive']['run']['mods'][0]>=12
    page.wait_for_timeout(620)
    capture('Glockenriff')
    load(stages[11], 'tideActive')
    expect(page.locator('.where strong')).to_contain_text('SIRENE')
    page.keyboard.down('j')
    page.wait_for_timeout(2860)
    capture('Sirene')
    page.keyboard.up('j')
    final_tide=copy.deepcopy(stages[11])
    final_tide['enemies'][0]['hp']=0.1
    final_tide['run'].update(weapon=0, elapsed=80)
    load(final_tide, 'tideActive')
    page.keyboard.down('j')
    expect(page.locator('dialog h2')).to_have_text('Der dritte Schlag')
    page.keyboard.up('j')
    finished=state()
    assert finished['tideWins']==1 and finished['wins']==0 and not finished['tideActive']
    assert finished['times']['crossing']>80 and finished['money']>=32
    campaign['run']['tideWon']=True
    assert finished['active']==campaign and finished['furthest']==1
    click('home')
    page.reload()
    archive('play')
    page.keyboard.press('q')
    expect(page.locator('.arm')).to_have_text('Fächer')
    page.keyboard.press('q')
    expect(page.locator('.arm')).to_have_text('Bumerang')
    click('pause')
    print('Black Tide slots, challenges, timeout, modules, victory, unlock and restart passed.')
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
    archive('play')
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
    won=copy.deepcopy(stages[0])
    won['end']='clear'
    load(won)
    choices=page.locator('dialog [data-act^="mod-"]')
    expect(choices).to_have_count(3)
    page.wait_for_timeout(300)
    capture('Module')
    choices.first.click()
    assert state()['active']['run']['stage']==1
    fail=copy.deepcopy(stages[1])
    fail['player']['y']=281
    fail['run'].update(hp=1, coins=50)
    load(fail)
    click('garage')
    before=state()['money']
    click('buy-0')
    assert state()['rank'][0]==1 and state()['money']==before-35
    click('close')
    final=copy.deepcopy(stages[8])
    final['enemies'][0]['hp']=0.1
    load(final)
    page.keyboard.down('j')
    expect(page.locator('dialog h2')).to_have_text('Licht zurück')
    page.keyboard.up('j')
    click('home')
    archive('records')
    click('hard')
    assert state()['hard']
    page.evaluate('''()=>{const k='echolight.arcade.v2';const s=JSON.parse(localStorage.getItem(k));s.echoes=7;localStorage.setItem(k,JSON.stringify(s))}''')
    load(final)
    page.keyboard.down('j')
    expect(page.locator('[data-act=rescue]')).to_be_visible()
    page.keyboard.up('j')
    wins=state()['wins']
    page.reload()
    archive('play')
    click('rescue')
    assert state()['wins']==wins+1 and not state()['active']
    expect(page.locator('dialog h2')).to_have_text('Elf Namen')
    assert state()['rescued']
    print('Desktop, save/load, module choice, defeat, workshop and ending passed.')


def test_low(url):
    page.goto(url)
    expect(page.locator('html')).to_have_attribute('lang', 'de')
    expect(action('low-new')).to_have_accessible_name('Neues Spiel')
    expect(action('low-continue')).to_have_count(0)
    expect(page.get_by_test_id('fps-display')).to_be_hidden()
    expect(page.get_by_test_id('debug-display')).to_be_hidden()
    capture('LowSignal-Titel')

    # Simulate data written by version 2.2, before the Low Signal fields existed.
    campaign = copy.deepcopy(stages[0])
    tide = copy.deepcopy(stages[9])
    for world in (campaign, tide):
        world['run'].pop('visited', None)
    legacy = {'rank': [1, 0, 0], 'money': 23, 'attempts': 3, 'tideAttempts': 2,
              'active': campaign, 'tideActive': tide}
    restore(legacy)
    click('low-new')
    title = page.locator('.low-viewport .where strong')
    viewport = page.locator('.low-viewport')
    expect(title).to_have_text('Mondkai')
    expect(viewport.locator('.money')).to_have_count(0)
    expect(viewport).to_have_attribute('data-tutorial', 'on')
    expect(page.locator('.low-radio')).to_contain_text('bist du da?', ignore_case=True)
    expect(viewport.locator('.tip')).to_contain_text('Laufen')
    assert state()['lowActive']['run']['visited'] == [12]
    capture('LowSignal-Tutorial')
    click('pause')
    expect(page.locator('.low-chart [aria-current="location"]')).to_have_attribute('data-room', '12')
    expect(page.locator('.low-chart [data-room="17"]')).to_contain_text('Unbekannt')
    capture('LowSignal-Karte')
    click('low-help')
    expect(page.locator('dialog')).to_contain_text('Magnetlasso')
    expect(page.locator('dialog')).to_contain_text('Elektropeitsche')
    click('close')
    click('home')
    original = state()
    assert original['active']['map'] == campaign['map']
    assert original['tideActive']['map'] == tide['map']
    assert original['money'] == 23 and original['rank'] == [1, 0, 0]

    click('language')
    expect(page.locator('html')).to_have_attribute('lang', 'en')
    expect(action('low-new')).to_have_accessible_name('New game')
    click('low-new')
    expect(page.locator('dialog h2')).to_have_text('Start a new game?')
    click('close')
    assert state()['lowActive'] == original['lowActive']
    click('low-new')
    click('low-replace')
    expect(title).to_have_text('Moon Pier')
    expect(page.locator('.low-radio')).to_contain_text('are you there?', ignore_case=True)
    expect(viewport.locator('.tip')).to_contain_text('Move')
    assert state()['lowActive']['run']['visited'] == [12]

    click('pause')
    click('low-help')
    expect(page.locator('dialog')).to_contain_text('Lasso pulls pickups, plugs, signal bells and foes')
    expect(page.locator('dialog')).to_contain_text('Whip hits several foes with chain sparks')
    expect(page.locator('dialog')).to_contain_text('Arc pierces foes and rings signal bells')
    expect(page.locator('dialog')).to_contain_text('Volt Lance breaks bulkheads and charges coils')
    expect(page.locator('dialog')).to_contain_text('Tide Nova clears shots around you')
    click('close')
    click('settings')
    for key in ('fps', 'debug'):
        page.locator(f'input[data-key="{key}"]').check()
    click('close')
    click('close')
    fps = page.get_by_test_id('fps-display')
    debug = page.get_by_test_id('debug-display')
    expect(fps).to_have_text(re.compile(r'^[1-9][0-9]* FPS$'))
    debug.click()
    console = page.get_by_test_id('debug-console')
    expect(console).to_be_visible()
    command = console.locator('input')
    command.fill('status')
    command.press('Enter')
    expect(console.locator('pre')).to_contain_text('Moon Pier')
    command.fill('position')
    command.press('Enter')
    expect(console.locator('pre')).to_contain_text(re.compile(r'LUX x=\d+.*y=\d+'))
    console.get_by_role('button', name='Close').click()
    expect(console).to_be_hidden()
    assert state()['fps'] and state()['debug']

    load(low['prologue'], 'lowActive')
    expect(title).to_have_text('Moon Pier')
    expect(viewport).to_have_attribute('data-tutorial', 'on')
    expect(debug).to_be_visible()
    click('pause')
    click('settings')
    for key in ('fps', 'debug'):
        page.locator(f'input[data-key="{key}"]').uncheck()
    click('close')
    click('close')
    expect(debug).to_be_hidden()
    expect(fps).to_be_hidden()
    page.keyboard.press('s')
    expect(title).to_have_text('Tower Foot')
    expect(action('swap')).to_have_text('Pulse')
    page.keyboard.press('q')
    expect(action('swap')).to_have_text('Lasso')
    page.keyboard.press('q')
    expect(action('swap')).to_have_text('Pulse')
    assert state()['lowActive']['run']['visited'] == [12, 13]
    assert state()['lowTutorials'] & 1
    page.keyboard.down('a')
    page.wait_for_timeout(500)
    page.keyboard.up('a')
    page.keyboard.press('s')
    expect(title).to_have_text('Moon Pier')
    expect(viewport).to_have_attribute('data-tutorial', 'off')
    expect(page.locator('.low-radio')).to_have_count(0)
    page.keyboard.down('a')
    page.wait_for_timeout(250)
    page.keyboard.up('a')
    expect(viewport.locator('.tip')).to_be_empty()
    click('pause')
    click('home')
    page.reload()
    expect(page.locator('html')).to_have_attribute('lang', 'en')
    click('low-continue')
    expect(viewport).to_have_attribute('data-tutorial', 'off')

    load(low['death'], 'lowActive')
    expect(page.locator('dialog h2')).to_have_text('Signal lost')
    assert state()['lowActive']['end'] == 'dead'
    page.reload()
    click('low-continue')
    expect(page.locator('dialog h2')).to_have_text('Signal lost')
    click('low-retry')
    expect(title).to_have_text('Pump Room')
    assert state()['lowActive']['run']['hp'] == state()['lowActive']['run']['max']
    assert state()['lowActive']['run']['visited'] == [12, 13, 14]

    load(low['trial'], 'lowActive')
    expect(title).to_have_text('Echo Trial')
    page.keyboard.down('j')
    expect(viewport.locator('.boost')).to_have_text('SHIELD')
    page.keyboard.up('j')
    click('pause')
    reward = state()['lowActive']
    assert reward['run']['low']['shield'] and reward['shield']
    assert reward['run']['coins'] == 0
    recorded = reward['run']['low']['rooms']['18']['defeated']
    assert len(recorded) == 1
    exit_door = low['trialExit']
    reward['player'].update(x=exit_door['x'], y=exit_door['y'], ground=0, vx=0, vy=0)
    reward['cam'] = 0
    load(reward, 'lowActive')
    page.keyboard.press('s')
    expect(title).to_have_text('Bell Gallery')
    page.keyboard.press('s')
    expect(title).to_have_text('Echo Trial')
    click('pause')
    returned = state()['lowActive']
    assert returned['run']['low']['shield'] and returned['run']['low']['rooms']['18']['defeated'] == recorded
    assert returned['run']['coins'] == reward['run']['coins'] and returned['run']['score'] == reward['run']['score']
    assert not any(enemy['elite'] for enemy in returned['enemies'])

    load(low['gallery'], 'lowActive')
    expect(title).to_have_text('Bell Gallery')
    capture('LowSignal-Galerie')
    if os.getenv('LOW') or os.getenv('CAPTURE'):
        load(low['boss'], 'lowActive')
        expect(title).to_have_text('The Third Bell · Clapper')
        page.wait_for_timeout(1100)
        capture('LowSignal-Kloeppel')
    load(low['bossWin'], 'lowActive')
    page.keyboard.down('j')
    expect(page.locator('dialog h2')).to_have_text('The third strike')
    page.keyboard.up('j')
    assert state()['lowCompleted'] and state()['lowActive']['run']['coins'] == 0
    page.reload()
    click('low-continue')
    expect(page.locator('dialog h2')).to_have_text('The third strike')
    assert state()['lowActive']['run']['coins'] == 0
    click('low-finish')
    expect(action('low-continue')).to_be_visible()
    assert state()['lowActive']['run']['low']['complete']
    click('low-continue')
    expect(page.locator('dialog h2')).to_have_text('The third strike')
    click('low-explore')
    expect(title).to_have_text('Bell Gallery')
    click('pause')
    click('home')
    result = state()
    assert result['lowCompleted'] and result['lowActive']['run']['low']['complete']
    assert result['lowActive']['run']['coins'] == 0
    assert all(result[key] == original[key] for key in ('active', 'tideActive', 'money', 'attempts', 'tideAttempts'))
    load(low['conduit'], 'lowActive')
    expect(title).to_have_text('Flooded Conduit')
    review('LowSignal-Flutgang')
    load(low['turbine'], 'lowActive')
    expect(title).to_have_text('Turbine Vault')
    expect(action('swap')).to_have_text('Arc')
    review('LowSignal-Turbinenkammer')
    load(low['lift'], 'lowActive')
    expect(title).to_have_text('Sunken Lift')
    click('pause')
    expect(page.locator('.low-chart [aria-current="location"]')).to_have_attribute('data-room', '22')
    expect(page.locator('dialog')).to_contain_text('Bells 0/1')
    assert page.locator('dialog').evaluate('(el) => el.scrollWidth <= el.clientWidth + 1'), 'low-chart desktop overflow'
    review('LowSignal-Karte-12-Quer')
    page.set_viewport_size({'width': 390, 'height': 844})
    assert page.locator('dialog').evaluate('(el) => el.scrollWidth <= el.clientWidth + 1'), 'low-chart portrait overflow'
    review('LowSignal-Karte-12-Hoch')
    page.set_viewport_size({'width': 1280, 'height': 720})
    click('close')
    load(low['herald'], 'lowActive')
    expect(title).to_have_text('Resonance Core · Herald')
    page.wait_for_timeout(1100)
    review('LowSignal-Herold')
    load(low['heraldWin'], 'lowActive')
    page.keyboard.down('j')
    expect(page.locator('dialog h2')).to_have_text('Resonance awakened')
    page.keyboard.up('j')
    assert state()['lowActive']['run']['low']['echoClear'] and state()['lowActive']['run']['max'] == 7
    click('low-explore')
    expect(title).to_have_text('Sunken Lift')
    load(low['shipyard'], 'lowActive')
    expect(title).to_have_text('Hull Yard')
    review('LowSignal-Werft')
    load(low['reef'], 'lowActive')
    expect(title).to_have_text('Lantern Reef')
    expect(action('swap')).to_have_text('Volt Lance')
    review('LowSignal-Glasriff')
    load(low['leviathan'], 'lowActive')
    expect(title).to_have_text('Cryo Vault · Leviathan')
    page.wait_for_timeout(1100)
    review('LowSignal-Leviathan')
    load(low['monolith'], 'lowActive')
    expect(title).to_have_text('Abyssal Core · Monolith')
    expect(action('swap')).to_have_text('Tide Nova')
    page.wait_for_timeout(1100)
    review('LowSignal-Monolith')
    click('pause')
    expect(page.locator('.low-map [data-room]')).to_have_count(28)
    expect(page.locator('dialog')).to_contain_text('Tapes 8/8')
    expect(page.locator('dialog')).to_contain_text('Bosses 4/5')
    assert page.locator('dialog').evaluate('(el) => el.scrollWidth <= el.clientWidth + 1'), '28-room map desktop overflow'
    review('LowSignal-Karte-28-Quer')
    page.set_viewport_size({'width': 320, 'height': 480})
    assert page.locator('dialog').evaluate('(el) => el.scrollWidth <= el.clientWidth + 1'), '28-room map 320px overflow'
    review('LowSignal-Karte-28-Hoch')
    page.set_viewport_size({'width': 1280, 'height': 720})
    click('low-log')
    expect(page.locator('dialog')).to_contain_text('Echo-Tapes · 8/8')
    expect(page.locator('dialog')).to_contain_text('Tape 08 · Final Tape')
    click('close')
    click('close')
    load(low['monolithWin'], 'lowActive')
    page.keyboard.down('j')
    expect(page.locator('dialog h2')).to_have_text('All eight tapes')
    page.keyboard.up('j')
    assert state()['lowActive']['run']['low']['abyssClear'] and state()['lowCompleted']
    click('low-explore')
    expect(title).to_have_text('Lighthouse Root')
    click('pause')
    click('home')
    archive('play')
    expect(page.locator('.where strong')).to_have_text('01 · Mondkai')
    expect(page.locator('.hud .money b')).to_have_text(str(campaign['run']['coins']))
    click('pause')
    click('home')
    archive('tide')
    click('continue-tide')
    expect(page.locator('.where strong')).to_contain_text('Sturmdeich')
    expect(page.locator('.hud .money b')).to_have_text(str(tide['run']['coins']))
    print('German and English starts, tutorials, diagnostics, legacy slots, death, rewards, deep harbor (28 rooms) and ending passed.')


def touch_point(locator, identifier):
    box = locator.bounding_box()
    return {'id': identifier, 'x': box['x'] + box['width'] / 2, 'y': box['y'] + box['height'] / 2}


def test_touch(url):
    page.goto(url)
    review('LowSignal-Menue-Quer')
    page.set_viewport_size({'width': 390, 'height': 844})
    review('LowSignal-Menue-Hoch')
    for width, height in ((320, 480), (390, 844), (568, 320), (844, 390)):
        page.set_viewport_size({'width': width, 'height': height})
        archive('tide')
        assert page.locator('dialog').evaluate('(el) => el.scrollWidth <= el.clientWidth + 1'), (width, height)
        click('close')
    archive('tide')
    action('trial-crossing').tap()
    page.locator('.arm').tap()
    expect(page.locator('.arm')).to_have_text('Splitter')
    click('pause')
    click('home')
    action('low-new').tap()
    expect(page.get_by_test_id('touch-fire')).to_be_hidden()
    expect(page.get_by_test_id('touch-dash')).to_be_hidden()
    expect(page.get_by_test_id('touch-jump')).to_be_visible()
    capture('LowSignal-Mobil')
    capture('Mobil')
    page.set_viewport_size({'width': 390, 'height': 844})
    review('LowSignal-Spiel-Hoch')
    page.set_viewport_size({'width': 844, 'height': 390})
    click('pause')
    initial = state()['lowActive']['player']
    click('close')

    zone = page.get_by_test_id('touch-move-zone')
    stick = page.get_by_test_id('touch-stick')
    jump = page.get_by_test_id('touch-jump')
    cdp = page.context.new_cdp_session(page)
    move = touch_point(zone, 1)
    displaced = {**move, 'x': move['x'] + 52}
    jump_point = touch_point(jump, 2)

    def touch(kind, *points):
        cdp.send('Input.dispatchTouchEvent', {'type': kind, 'touchPoints': points})

    expect(stick).to_be_hidden()
    touch('touchStart', move)
    expect(stick).to_be_visible()
    touch('touchMove', displaced)
    page.wait_for_timeout(160)
    touch('touchStart', displaced, jump_point)
    expect(jump).to_have_class(re.compile(r'\bpressed\b'))
    expect(stick).to_be_visible()
    page.wait_for_timeout(130)
    if os.getenv('LOW') or os.getenv('CAPTURE'):
        capture('LowSignal-Touch')
    touch('touchCancel')
    expect(stick).to_be_hidden()
    expect(jump).not_to_have_class(re.compile(r'\bpressed\b'))
    page.keyboard.press('Escape')
    expect(page.locator('.low-chart')).to_be_visible()
    moved = state()['lowActive']['player']
    assert moved['x'] > initial['x'] + 20 and moved['y'] < initial['y'] - 12, moved
    click('close')
    page.wait_for_timeout(240)
    click('pause')
    assert abs(state()['lowActive']['player']['x'] - moved['x']) < 20
    click('close')
    touch('touchStart', move)
    expect(stick).to_be_visible()
    touch('touchEnd')
    expect(stick).to_be_hidden()
    cdp.detach()

    load(low['gallery'], 'lowActive')
    expect(page.get_by_test_id('touch-fire')).to_be_visible()
    weapon = action('swap')
    expect(weapon).to_have_text('Wirbel')
    weapon.tap()
    expect(weapon).to_have_text('Lasso')
    weapon.tap()
    expect(weapon).to_have_text('Peitsche')
    page.reload()
    action('low-continue').tap()
    expect(weapon).to_have_text('Peitsche')
    assert state()['lowActive']['run']['weapon'] == 8
    weapon.tap()
    expect(weapon).to_have_text('Puls')
    dash = page.get_by_test_id('touch-dash')
    expect(dash).to_be_visible()
    initial_x = state()['lowActive']['player']['x']
    dash.tap()
    page.wait_for_timeout(200)
    click('pause')
    assert state()['lowActive']['player']['x'] > initial_x + 22
    click('close')
    for width, height in ((320, 480), (360, 640), (390, 844), (540, 720), (820, 1024),
                          (568, 320), (640, 360), (915, 412), (1280, 720)):
        page.set_viewport_size({'width': width, 'height': height})
        bad = page.locator('button[data-control]:visible, [data-act="pause"]:visible, .arm:visible').evaluate_all("""
          els => els.filter(e => {
            const b = e.getBoundingClientRect()
            return b.x < 0 || b.right > innerWidth + 1 || b.bottom > innerHeight + 1 ||
              !e.contains(document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2))
          }).map(e => e.ariaLabel)
        """)
        assert not bad, (width, height, bad)
    print('Touch controls, multitouch, release and cancellation, unlocks and nine sizes passed.')


def start_pwa(url):
    page.goto(url)
    offline = page.locator('#offline')
    expect(offline).to_have_text('Offline bereit', timeout=15000)
    page.wait_for_function('!!navigator.serviceWorker.controller')
    assert page.evaluate('navigator.serviceWorker.getRegistration().then(r => r.updateViaCache)') == 'none'


def test_live(url):
    start_pwa(url)
    click('low-new')
    click('pause')
    seed = state()['lowActive']['run']['seed']
    page.context.set_offline(True)
    response = page.reload()
    assert response.from_service_worker
    click('low-continue')
    expect(page.locator('.where strong')).to_have_text('Mondkai')
    click('pause')
    assert state()['lowActive']['run']['seed'] == seed
    print('Live HTTPS PWA, new game, offline reload and resume passed.')


def test_pwa(url, site):
    start_pwa(url)
    offline = page.locator('#offline')
    click('language')
    expect(offline).to_have_text('Offline ready')
    click('low-new')
    click('pause')
    click('home')
    low_seed = state()['lowActive']['run']['seed']
    archive('tide')
    click('trial-depth')
    click('pause')
    click('home')
    tide_seed = state()['tideActive']['run']['seed']

    # Publish a second test build locally, then ask the browser to check for the update.
    worker = site / 'sw.js'
    code = worker.read_text()
    stamp = re.search(r"const version = prefix \+ '([0-9a-f]{16})'", code).group(1)
    new_stamp = '1' * 16 if stamp == '0' * 16 else '0' * 16
    index = site / 'index.html'
    index.write_text(index.read_text().replace('</head>', '<meta name="qa-update" content="next"></head>'))
    worker.write_text(code.replace(stamp, new_stamp))
    page.evaluate('window.previousController = navigator.serviceWorker.controller')
    page.evaluate('navigator.serviceWorker.getRegistration().then(registration => registration.update())')
    page.wait_for_function("""() => {
      const controller = navigator.serviceWorker.controller
      return controller && controller !== window.previousController && controller.state === 'activated'
    }""", timeout=15000)
    page.wait_for_function("""async ([oldVersion, newVersion]) => {
      const keys = await caches.keys()
      return keys.some(key => key.endsWith(newVersion)) && !keys.some(key => key.endsWith(oldVersion))
    }""", arg=[stamp, new_stamp], timeout=15000)

    page.context.set_offline(True)
    response = page.reload()
    assert response.from_service_worker
    expect(page.locator('meta[name="qa-update"]')).to_have_attribute('content', 'next')
    expect(offline).to_have_text('Offline ready')
    click('low-continue')
    expect(page.locator('.where strong')).to_have_text('Moon Pier')
    click('pause')
    assert state()['lowActive']['run']['seed'] == low_seed
    click('home')
    response = page.goto(url + '?launch=shortcut')
    assert response.from_service_worker
    archive('tide')
    click('continue-tide')
    expect(page.locator('.where strong')).to_contain_text('Sturmdeich')
    click('pause')
    assert state()['tideActive']['run']['seed'] == tide_seed
    print('PWA update, offline reload and both saved runs passed.')


arguments = argparse.ArgumentParser(description=__doc__)
arguments.add_argument('suite', nargs='?', default='all', choices=('all', 'low', 'archive', 'touch', 'pwa'))
suite = arguments.parse_args().suite
live = os.getenv('ECHOLIGHT_LIVE')
if live:
    parsed = urlsplit(live)
    if parsed.scheme != 'https' or not parsed.hostname or parsed.username or parsed.password or parsed.query or parsed.fragment:
        arguments.error('ECHOLIGHT_LIVE requires an HTTPS URL without credentials, query, or fragment')
elif suite != 'pwa':
    fixtures = json.loads(subprocess.check_output(['node', 'tests/fixtures.mjs'], cwd=root))
    stages = fixtures['stages']
    low = fixtures['low']

with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=os.getenv('CHROMIUM') or which('chromium'))
    if live:
        page = new_page(browser, viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True)
        test_live(live)
        page.context.close()
    else:
        with serve(root / 'dist') as url:
            for name, desktop_test in (('low', test_low), ('archive', test_archive)):
                if suite in ('all', name):
                    page = new_page(browser, viewport={'width': 1280, 'height': 720})
                    desktop_test(url)
                    page.context.close()
            if suite in ('all', 'touch'):
                page = new_page(browser, viewport={'width': 844, 'height': 390}, has_touch=True, is_mobile=True)
                test_touch(url)
                page.context.close()
        if suite in ('all', 'pwa'):
            with TemporaryDirectory(prefix='echolight-pwa-test-') as temp:
                site = Path(temp) / 'site'
                copytree(root / 'pwa-dist', site)
                with serve(site) as pwa_url:
                    page = new_page(browser, viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True)
                    test_pwa(pwa_url, site)
                    page.context.close()
    browser.close()
    assert not errors, errors
