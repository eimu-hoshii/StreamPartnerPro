import { app, BrowserWindow } from 'electron';
import * as path from 'path';
import isDev from 'electron-is-dev';
import { spawn, ChildProcess } from 'child_process';

let backendProcess: ChildProcess | null = null;

function createWindow() {
    const win = new BrowserWindow({
        width: 1920,
        height: 1080,
        webPreferences: {
            nodeIntegration: true,
            contextIsolation: false, // 簡易実装のためfalse。本来はpreload scriptを使うべき。
            webSecurity: false // ローカルリソース読み込み用
        },
        backgroundColor: '#00FF00', // Default Chroma Key Color
        frame: true, // タイトルバーあり（ドラッグ移動のため）
        autoHideMenuBar: true,
    });

    if (isDev) {
        win.loadURL('http://localhost:5173');
        // win.webContents.openDevTools();
    } else {
        win.loadFile(path.join(__dirname, '../dist/index.html'));
    }
}

app.whenReady().then(() => {
    // Launch Backend in Production
    if (!isDev) {
        // Path logic assumes: resources/backend/server.py (Source distribution)
        const backendScript = path.join(process.resourcesPath, 'backend', 'server.py');
        const cwd = path.dirname(backendScript);
        console.log("Launching Backend (Python):", backendScript);

        // Spawn python directly
        backendProcess = spawn('python', [backendScript], {
            cwd: cwd,
            detached: false,
            stdio: 'ignore'
        });

        backendProcess.on('error', (err) => {
            console.error('Failed to start backend:', err);
        });
    }

    createWindow();

    app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) {
            createWindow();
        }
    });
});

app.on('will-quit', () => {
    if (backendProcess) {
        backendProcess.kill();
    }
});

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        app.quit();
    }
});
