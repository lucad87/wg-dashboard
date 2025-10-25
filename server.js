const express = require('express');
const { exec } = require('child_process');
const fs = require('fs').promises;
const path = require('path');

const app = express();
const port = 8678;

async function getValues(filePath) {
    const text = await fs.readFile(filePath, 'utf8');
    const lines = text.split(/\r?\n/);
    const result = {};
    for (const raw of lines) {
        const line = raw.trim();
        if (!line || line.startsWith('#') || line.startsWith(';') || line.startsWith('[')) continue;
        const parts = line.split('=');
        if (parts.length < 2) continue;
        const key = parts[0].trim();
        const value = parts.slice(1).join('=').trim();
        result[key] = value;
    }
    return {
        address: result.Address || null,
        port: result.ListenPort || result.Port || null
    };
}

app.use(express.static('public'));

app.get('/api/status', (req, res) => {
    exec('wg show wg0', (error, stdout, stderr) => {
        if (error) {
            console.error('exec error:', error, stderr);
            return res.status(500).json({ error: 'Error getting wg0 status' });
        }
        const lines = stdout.trim().split('\n');
        const peers = [];
        let currentPeer = null;
        for (const line of lines) {
            const peerMatch = line.match(/^peer:\s*(.*)/i);
            if (peerMatch) {
                if (currentPeer) peers.push(currentPeer);
                currentPeer = { publicKey: peerMatch[1] };
                continue;
            }
            if (!currentPeer) continue;
            const endpointMatch = line.match(/^\s*endpoint:\s*(.*)/i);
            const allowedIpsMatch = line.match(/^\s*allowed ips:\s*(.*)/i);
            const handshakeMatch = line.match(/^\s*latest handshake:\s*(.*)/i);
            const transferMatch = line.match(/^\s*transfer:\s*(.*)/i);
            if (endpointMatch) currentPeer.endpoint = endpointMatch[1];
            if (allowedIpsMatch) currentPeer.allowedIps = allowedIpsMatch[1];
            if (handshakeMatch) currentPeer.latestHandshake = handshakeMatch[1];
            if (transferMatch) currentPeer.transfer = transferMatch[1];
        }
        if (currentPeer) peers.push(currentPeer);
        res.json(peers);
    });
});

app.get('/api/clients', async (req, res) => {
    try {
        const clientsDir = '/etc/wireguard/clients';
        const files = await fs.readdir(clientsDir);
        const clients = await Promise.all(
            files.filter(f => f.endsWith('.conf')).map(async file => {
                const data = await fs.readFile(path.join(clientsDir, file), 'utf8');
                const clientName = path.basename(file, '.conf');
                const privateKeyMatch = data.match(/PrivateKey\s*=\s*(.*)/i);
                const addressMatch = data.match(/Address\s*=\s*(.*)/i);
                return {
                    name: clientName,
                    privateKey: privateKeyMatch ? privateKeyMatch[1].trim() : 'N/A',
                    address: addressMatch ? addressMatch[1].trim() : 'N/A'
                };
            })
        );
        res.json(clients);
    } catch (err) {
        console.error('clients error:', err);
        res.status(500).json({ error: 'Error reading client files' });
    }
});

app.get('/api/conf', async (req, res) => {
    try {
        const wg0ConfFile = '/etc/wireguard/wg0.conf';
        res.json(await getValues(wg0ConfFile));
    } catch (err) {
        console.error('conf error:', err);
        res.status(500).json({ error: 'Error reading wg0.conf' });
    }
});

app.listen(port, () => {
    console.log(`Server listening at http://localhost:${port}`);
});
