# WireGuard Dashboard

A lightweight web-based dashboard for monitoring WireGuard VPN connections. This application provides a simple interface to view the status of your WireGuard server, connected peers, and configured clients.

## Features

- **Real-time Status Monitoring**: View active WireGuard peers and their connection status
- **Connected Clients**: See which clients have recent handshakes (within 24 hours)
- **Client Management**: Display all configured clients with their addresses and private keys
- **Auto-refresh**: Dashboard automatically updates every 5 seconds
- **Docker Support**: Easy deployment with Docker

## Prerequisites

- Node.js 18 or higher
- WireGuard installed and configured
- Root or sudo access (required for `wg show` command)
- WireGuard configuration files in standard locations:
  - Main config: `/etc/wireguard/wg0.conf`
  - Client configs: `/etc/wireguard/clients/*.conf`

## Installation

### Using Node.js

1. Clone the repository:
```bash
git clone <repository-url>
cd wg-dashboard
```

2. Install dependencies:
```bash
npm install
```

3. Start the server:
```bash
sudo node server.js
```

The dashboard will be available at `http://localhost:8678`

### Using Docker

1. Build the Docker image:
```bash
docker build -t wg-dashboard .
```

2. Run the container:
```bash
docker run -d \
  --name wg-dashboard \
  --cap-add=NET_ADMIN \
  --network=host \
  -v /etc/wireguard:/etc/wireguard:ro \
  --restart unless-stopped \
  wg-dashboard
```

**Note**: The container needs:
- `--cap-add=NET_ADMIN` to run WireGuard commands
- `--network=host` or appropriate network configuration
- Volume mount to `/etc/wireguard` to access configuration files

## API Endpoints

The application provides the following REST API endpoints:

### `GET /api/status`
Returns the current status of the WireGuard interface (`wg0`), including all peers.

**Response:**
```json
[
  {
    "publicKey": "...",
    "endpoint": "192.168.1.100:57321",
    "allowedIps": "10.0.0.2/32",
    "latestHandshake": "1 minute, 30 seconds ago",
    "transfer": "5.12 MiB received, 2.34 MiB sent"
  }
]
```

### `GET /api/clients`
Returns all configured clients from `/etc/wireguard/clients/`.

**Response:**
```json
[
  {
    "name": "client1",
    "privateKey": "...",
    "address": "10.0.0.2/32"
  }
]
```

### `GET /api/conf`
Returns the WireGuard interface configuration details.

**Response:**
```json
{
  "address": "10.0.0.1/24",
  "port": "51820"
}
```

## Configuration

### Port Configuration
The server runs on port `8678` by default. To change this, edit the `port` variable in `server.js`:

```javascript
const port = 8678;
```

### WireGuard Interface
The application monitors the `wg0` interface by default. To monitor a different interface, modify the `wg show` command in `server.js`.

## Security Considerations

⚠️ **Important Security Notes:**

This aplication is running behind Wireguard VPN and is accessible only by me. For other usages please consider the following:

1. **Private Keys**: This dashboard displays private keys for all clients. Ensure it's only accessible on a trusted network or behind authentication.

2. **Root Access**: The application requires elevated privileges to run `wg show` commands. Consider:
   - Running behind a reverse proxy with authentication
   - Using firewall rules to restrict access
   - Implementing authentication middleware

3. **Production Use**: For production environments, consider adding:
   - HTTPS/TLS encryption
   - User authentication (e.g., Basic Auth, OAuth)
   - Rate limiting
   - Access logging

## Project Structure

```
wg-dashboard/
├── server.js           # Express server with API endpoints
├── package.json        # Node.js dependencies
├── Dockerfile         # Docker configuration
├── public/
│   └── index.html     # Frontend dashboard
└── README.md          # This file
```

## Troubleshooting

### "Error getting wg0 status"
- Ensure WireGuard is installed and the `wg0` interface exists
- Verify the application has sufficient permissions to run `wg show`
- Try running `sudo wg show wg0` manually to test

### "Error reading client files"
- Check that `/etc/wireguard/clients/` directory exists
- Verify the application has read permissions for the directory
- Ensure client configuration files have `.conf` extension

### Docker container can't access WireGuard
- Ensure `--cap-add=NET_ADMIN` is included in the docker run command
- Verify the volume mount to `/etc/wireguard` is correct
- Check that WireGuard is running on the host system

## Development

To modify the frontend, edit `public/index.html`. The dashboard automatically refreshes every 5 seconds to fetch updated data from the API.

To add new API endpoints, modify `server.js` and add corresponding fetch calls in the frontend.

## License

MIT

## Contributing

Contributions are welcome! Please feel free to submit pull requests or open issues for bugs and feature requests.
