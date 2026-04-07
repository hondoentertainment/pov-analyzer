const { app, BrowserWindow } = require('electron');

const startUrl = process.env.POV_URL || 'http://127.0.0.1:8787';

function createWindow() {
  const win = new BrowserWindow({
    width: 1100,
    height: 820,
    webPreferences: { contextIsolation: true, nodeIntegration: false },
  });
  win.loadURL(startUrl);
}

app.whenReady().then(createWindow);
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
