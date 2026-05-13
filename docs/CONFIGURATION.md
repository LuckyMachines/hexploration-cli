# Configuration

## Minimum Setup

1. Install dependencies in this repo:

```bash
npm install
```

2. Ensure `xenovoya` repo exists locally (default sibling path):

- `../xenovoya`

3. Configure RPC endpoint:

- `RPC_URL`

## Environment Variables

- `XENOVOYA_ROOT`: path to local `xenovoya` repo
- `NETWORK`: deployments key (`sepolia`, `mumbai`, `godwoken_test`, or custom)
- `RPC_URL`: chain RPC URL
- `PRIVATE_KEY`: signer key for write commands
- `SMOKE_GAME_ID`: optional game id used by live smoke script

## Option Precedence

Command flags override environment variables.

Order for runtime resolution:

1. CLI flags
2. Environment variables
3. Built-in defaults

Default values:

- `network = sepolia`
- `hex-root = ../xenovoya`
- `rpc-url = https://ethereum-sepolia-rpc.publicnode.com` (for sepolia only)

## Security Notes

- Treat `PRIVATE_KEY` as secret material.
- Prefer ephemeral keys for local/e2e testing.
- Do not commit `.env` files containing private keys.

## PowerShell Example

```powershell
$env:XENOVOYA_ROOT="C:\path\to\xenovoya"
$env:NETWORK="sepolia"
$env:RPC_URL="https://ethereum-sepolia-rpc.publicnode.com"
$env:PRIVATE_KEY="0x..."
node src/cli.js status
```
