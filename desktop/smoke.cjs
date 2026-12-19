const { app, BrowserWindow } = require('electron')
const assert = require('node:assert/strict')
const path = require('node:path')
const fs = require('node:fs')
const folder = process.env.TESTDIR
app.setPath('userData', folder)
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
app.on('browser-window-created', (_, win) => {
  const errors = []
  const c = win.webContents
  c.on('console-message', (_e, d) => {
    if (d.level === 'error') errors.push(d.message)
  })
  c.once('did-finish-load', async () => {
    try {
      const js = (src) => c.executeJavaScript(src, true)
      const click = (a) => js("document.querySelector('[data-act=" + a + "]').click()")
      const state = () => js(`JSON.parse(localStorage.getItem('echolight.arcade.v2'))`)
      await wait(600)
      assert.equal(BrowserWindow.getAllWindows().length, 1)
      assert.equal(win.isVisible(), true)
      assert.equal(win.getTitle(), 'Echolight')
      assert.equal(await js('typeof require'), 'undefined')
      assert.equal(await js('document.querySelector("h1 img").alt'), 'Echolight')
      if (process.env.PHASE === 'write') {
        win.setContentSize(1080, 620)
        await click('settings')
        await js(
          `const slider=document.querySelector('[data-key=music]');slider.value=24;slider.dispatchEvent(new Event('input',{bubbles:true}))`,
        )
        await js(`document.querySelector('dialog [data-act=close]').click()`)
        await click('play')
        await wait(400)
        await js(`window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyD'}))`)
        await wait(320)
        await js(`window.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyD'}))`)
        await wait(120)
        const pic = await c.capturePage()
        fs.writeFileSync(path.join(folder, 'play.png'), pic.toPNG())
        assert.equal(await js('document.querySelector("canvas").width'), 480)
      } else {
        const saved = await state()
        assert.equal(saved.music, 24)
        assert.ok(saved.active.player.x > 45)
        assert.equal(await js('document.querySelector(".big").textContent.trim()'), 'Fortsetzen')
        assert.deepEqual(win.getContentSize(), [1080, 620])
        await click('play')
        await wait(300)
        await click('pause')
        assert.equal(await js('document.querySelector("dialog h2").textContent'), 'Pause')
        console.log('Resumed at x', saved.active.player.x)
      }
      assert.deepEqual(errors, [])
      console.log('SUCCESS', process.env.PHASE, 'app', c.getURL(), win.getContentSize())
      win.close()
    } catch (e) {
      console.error(e)
      app.exit(1)
    }
  })
})
require(path.join(process.env.ASAR, 'main.cjs'))
