const { app, BrowserWindow, protocol } = require('electron');
const fs = require('fs');
const path = require('path');

let mainWindow;

app.whenReady().then(() => {
    protocol.registerFileProtocol('test-file', (request, callback) => {
        let filePath = request.url.replace('test-file://', '');
        
        console.log('\n--- Protocol Request ---');
        console.log('URL:', request.url);
        console.log('File path (raw):', filePath);
        
        // Fix the path - restore the colon for Windows drive letters
        if (process.platform === 'win32' && filePath.match(/^[A-Za-z]\/./)) {
            filePath = filePath.replace(/^([A-Za-z])\//, '$1:/');
            console.log('Fixed drive letter:', filePath);
        }
        
        console.log('File path (final):', filePath);
        console.log('Path length:', filePath.length);
        
        // Convert forward slashes to backslashes for Windows
        filePath = filePath.replace(/\//g, '\\');

        // Convert to absolute path
        filePath = path.resolve(filePath);

        // For long paths on Windows, use the \\?\ prefix to bypass MAX_PATH limitation
        longPathPrefix = '';
        if (process.platform === 'win32' && filePath.length > 256) {
            // Add long path prefix
            longPathPrefix = '\\\\?\\';
            filePath = longPathPrefix + filePath;
            console.log('Using long path prefix:', filePath);
        }
        
        if (fs.existsSync(filePath)) {
            console.log('Serving file:', filePath);
            
            try {
                const stats = fs.statSync(filePath);
                console.log('File size:', stats.size, 'bytes');

                // Remove the \\?\ prefix if it was added, and serve the path directly
                const servePath = longPathPrefix ? filePath.substring(4) : filePath;
                console.log('Serving direct path:', servePath);
                console.log('Path length:', servePath.length);
                callback({ path: servePath });
            } catch (error) {
                console.log('Error with direct path method:', error.message);
                callback({ error: -6 });
            }

        } else {
            console.log('File not found');
            callback({ error: -6 });
        }
    });
    
    createWindow();
});

function createWindow() {
    mainWindow = new BrowserWindow({
        width: 800,
        height: 600,
        webPreferences: {
            nodeIntegration: false,
            contextIsolation: true
        }
    });
    
    mainWindow.loadFile('index.html');
}

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        app.quit();
    }
});