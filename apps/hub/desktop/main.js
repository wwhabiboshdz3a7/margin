// Appli bureau (Windows / Mac) : une fenêtre qui affiche l'appli web.
// Les données restent dans le dossier utilisateur de l'appli.
const { app, BrowserWindow, shell, Menu } = require("electron");
const path = require("path");
const fs = require("fs");

// L'appli s'appelait « Atelier » avant : on garde son dossier de données
// s'il existe, pour ne pas perdre les fichiers déjà déposés.
const oldData = path.join(app.getPath("appData"), "Atelier");
if (fs.existsSync(oldData)) app.setPath("userData", oldData);

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 380,
    minHeight: 560,
    backgroundColor: "#000000",
    title: "Tramontana",
    icon: path.join(__dirname, "web", "icons", "icon-512.png"),
    webPreferences: { contextIsolation: true, sandbox: true },
  });
  win.loadFile(path.join(__dirname, "web", "index.html"));
  // Les liens externes s'ouvrent dans le navigateur, pas dans l'appli.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/.test(url)) shell.openExternal(url);
    return { action: "deny" };
  });
}

if (process.platform !== "darwin") Menu.setApplicationMenu(null);

app.whenReady().then(() => {
  createWindow();
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
