const { app, BrowserWindow, protocol, net } = require('electron');
const fs = require('fs');
const path = require('path');

let mainWindow;

// Register custom protocol scheme before app is ready
protocol.registerSchemesAsPrivileged([
    { scheme: 'test-file', privileges: { secure: true, standard: true, supportFetchAPI: true } }
]);

app.whenReady().then(() => {

    // Modern protocol handler using protocol.handle()
    protocol.handle('test-file', async (request) => {
        // Extract path from test-file://path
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
        
        // For long paths on Windows, use the \\?\ prefix to bypass MAX_PATH limitation
        let longPathPrefix = '';
        if (process.platform === 'win32' && filePath.length > 256) {
            // Convert to absolute path and add long path prefix
            const absolutePath = path.resolve(filePath);
            longPathPrefix = '\\\\?\\';
            filePath = longPathPrefix + absolutePath;
            console.log('Using long path prefix:', filePath);
        }
        
        try {
            // Test file access
            const exists = fs.existsSync(filePath);
            console.log('File exists:', exists);
            
            if (!exists) {
                console.log('File not found');
                return new Response('File not found', { status: 404 });
            }
            
            console.log('Serving file:', filePath);
            
            const stats = fs.statSync(filePath);
            console.log('File size:', stats.size, 'bytes');
            
            // Remove the \\?\ prefix if it was added, and serve the file directly
            const servePath = longPathPrefix ? filePath.substring(4) : filePath;
            console.log('Serving direct path:', servePath);
            
            // Convert Windows path to proper file URL format
            const fileUrl = `file:///${servePath.replace(/\\/g, '/').replace(/^([A-Z]):/i, '$1:')}`;
            console.log('File URL:', fileUrl);
            
            // Use net.fetch to serve the file directly from the file system
            return net.fetch(fileUrl);
            
        } catch (error) {
            console.log('Error serving file:', error.message);
            return new Response('Internal Server Error', { status: 500 });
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