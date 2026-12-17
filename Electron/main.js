const { app, BrowserWindow } = exiger(« électron »);
const Chemin = exiger('path');

fonction create() {
  const w = Nouveau BrowserWindow({
    Largeur: 1200,
    Hauteur: 800,
    Titre: « Cyber Prince »,
    icône: path.join(__dirname, '..', 'icon.png'),
    webPréférences: {
      contextIsolation: Vrai }
 });

w.setMenuBarVisibility(faux);
  w.loadFile(path.join(__dirname, '..', 'www', 'index.html'));
}

app.whenReady().then(create) ;

app.on(« fenêtre-tout-fermée », () => {
  si (process.platform !== 'Darwin') app.quit() ;
});
