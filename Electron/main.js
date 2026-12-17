const {app,BrowserWindow}=require('electron');const path=require('path');
function create(){const w=new BrowserWindow({width:1200,height:800,title:'Cyber Prince',icon:path.join(__dirname,'..','build','icon.png'),webPreferences:{contextIsolation:true}});w.setMenuBarVisibility(false);w.loadFile(path.join(__dirname,'..','www','index.html'))}
app.whenReady().then(create);app.on('window-all-closed',()=>{if(process.platform!=='darwin')app.quit()});
