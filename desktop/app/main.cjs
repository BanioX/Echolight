const {app,BrowserWindow,Menu,screen} = require('electron')
const fs = require('node:fs')
const path = require('node:path')

app.setName('Echolight')
if(process.platform==='win32') app.setAppUserModelId(process.execPath)

let game
function focusGame(){
  if (!game || game.isDestroyed()) return
  if (game.isMinimized()) game.restore()
  game.show()
  game.focus()
}

function openWindow(){
  Menu.setApplicationMenu(null)
  const file = path.join(app.getPath('userData'),'window.json')
  const area = screen.getPrimaryDisplay().workAreaSize
  let width=Math.min(1280,Math.floor(area.width*.92),Math.floor((area.height-64)*16/9))
  let height=Math.round(width*9/16)
  let maximize=false
  try{
    const saved=JSON.parse(fs.readFileSync(file,'utf8'))
    if(saved.width>=640 && saved.width<=area.width && saved.height>=360 && saved.height<=area.height-30){
      width=saved.width
      height=saved.height
    }
    maximize=saved.maximize===true
  }catch{}
  game = new BrowserWindow({
    width, height, useContentSize:true, minWidth:640, minHeight:410,
    title:'Echolight', center:true, show:false, backgroundColor:'#0b0a1c',
    autoHideMenuBar:true,
    webPreferences:{sandbox:true,nodeIntegration:false,contextIsolation:true,devTools:false,spellcheck:false}
  })
  const contents=game.webContents
  contents.setWindowOpenHandler(()=>({action:'deny'}))
  contents.on('will-navigate', e=>e.preventDefault())
  contents.session.setPermissionRequestHandler((_wc,_permission,respond)=>respond(false))
  contents.session.webRequest.onBeforeRequest({urls:['http://*/*','https://*/*']},(_r,done)=>done({cancel:true}))
  contents.on('before-input-event',(e,k)=>{
    if(k.type!=='keyDown') return
    if(k.key==='F11'||(k.alt&&k.key==='Enter')){
      e.preventDefault()
      if(!k.isAutoRepeat) game.setFullScreen(!game.isFullScreen())
    }
    if(k.key==='F5'||(k.control&&k.code==='KeyR'))e.preventDefault()
  })
  game.once('ready-to-show',()=>{
    if(maximize)game.maximize()
    focusGame()
  })
  game.on('close',()=>{
    if(game.isMinimized()||game.isFullScreen())return
    const [width,height]=game.getContentSize()
    try{fs.writeFileSync(file,JSON.stringify({width,height,maximize:game.isMaximized()}))}catch{}
  })
  game.loadFile(path.join(__dirname,'index.html')).catch(e=>{console.error(e);app.quit()})
}

if(!app.requestSingleInstanceLock())app.quit()
else{
  app.on('second-instance',focusGame)
  app.on('window-all-closed',()=>app.quit())
  app.whenReady().then(openWindow)
}
