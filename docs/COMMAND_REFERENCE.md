# Command Reference

## Global Options

All commands support:

- `--hex-root <path>`: local `xenovoya` repo root
- `--network <name>`: key from deployments file (default `sepolia`)
- `--rpc-url <url>`: RPC endpoint
- `--private-key <hex>`: signer key for write commands
- `--json`: machine-readable JSON output

## status

- `xenovoya-cli status [--game-id <id>]`

Shows environment metadata, contract wiring checks, and optional game-level status.

## games

- `xenovoya-cli games list`
- `xenovoya-cli games create --players <1|2|3|4>`
- `xenovoya-cli games join --game-id <id>`

`create` and `join` require a signer.

## actions

- `xenovoya-cli actions submit --game-id <id> --action <name> [options]`

Options:

- `--options <csv>` action options payload
- `--left-hand <item>`
- `--right-hand <item>`
- `--skip-checks` bypass submission-phase and already-submitted checks

Allowed actions:

- `Idle`
- `Move`
- `SetupCamp`
- `BreakDownCamp`
- `Dig`
- `Rest`
- `Help`

## player

- `xenovoya-cli player info --game-id <id> [--player <address>]`

Shows registration status, queue status, stats, hand, inventory, and submission readiness.

## map

- `xenovoya-cli map snapshot --game-id <id>`

Generates an ASCII map snapshot with active zones, landing marker, and player markers.

## game

- `xenovoya-cli game watch --game-id <id> [options]`

Options:

- `--interval <seconds>` polling interval (default `5`)
- `--iterations <count>` polling iterations; `0` means continuous until signal
- `--show-unchanged` emit snapshots even without changes
- `--json-lines` emit one JSON object per line

## loop

- `xenovoya-cli loop tick [--max-gameplay-cycles <count>]`

Performs one automation pass:

- fulfill `GameSetup` mock randomness
- fulfill `XenovoyaQueue` mock randomness
- progress `XenovoyaController` upkeep
- progress `XenovoyaGameplay` upkeep (bounded)

Requires a signer.

## interactive

- `xenovoya-cli interactive`

Menu-driven mode for status/list/create/join/player/map/watch/submit/tick flows.
