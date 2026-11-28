# RecVerse Server

A Rec Room private server rebuilt for Cloudflare Workers using Express.js, reverse-engineered from the February 2023 game client files. RecFlare serves as a reference for API endpoint shapes and behavior.

## Features

- **Express.js** at the project root - primary HTTP framework
- **Cloudflare Workers** compatible via official Express integration
- **Layerbase PostgreSQL** via Hyperdrive for persistent storage
- **JavaScript ES Modules** throughout
- **RecFlare endpoint reference** - API shapes/mirrors RecFlare behavior where applicable
- **WebSocket/SignalR** support for real-time notifications
- **Photon integration** for matchmaking and room networking
- **Full authentication system** with OAuth2, device auth, and Discord login
- **Room management** with subrooms, saves, and publishing
- **Matchmaking** with skill-based queues
- **Economy system** with balances, inventory, purchases, and CAI
- **WebSocket/SignalR** for real-time notifications
- **Maintenance system** with countdown warnings
- **Admin panel** for maintenance and broadcasts

## Quick Start

### Prerequisites

- Node.js 20+
- pnpm (or npm/yarn)
- Layerbase PostgreSQL database (or local SQLite for development)
- Wrangler CLI for Cloudflare Workers deployment

### Installation

```bash
# Install dependencies
pnpm install

# Copy environment variables
cp .dev.vars.example .dev.vars

# Edit .dev.vars with your configuration
# Required: DATABASE_URL (Layerbase PostgreSQL), JWT_SECRET

# Run database migrations
pnpm migrate

# Start development server
pnpm dev
```

### Development

```bash
# Start with file watching
pnpm dev

# Run tests
pnpm test

# Lint code
pnpm lint
```

### Deployment

```bash
# Deploy to Cloudflare Workers
pnpm deploy

# Or deploy specific worker
wrangler deploy
```

## Project Structure

```
recverse-server/
├── index.js                 # Main entry point (Cloudflare Workers compatible)
├── wrangler.toml           # Cloudflare Workers configuration
├── package.json
├── .dev.vars.example       # Environment variables template
├── migrations/             # Database migrations
│   ├── 001_initial_schema.sql
│   └── run.js
├── src/
│   ├── index.js            # Main entry point
│   ├── config.js           # Configuration management
│   ├── utils/
│   │   ├── index.js        # Utility functions
│   │   └── logger.js       # Logging utility
│   ├── middleware/
│   │   └── auth.js         # Authentication middleware
│   ├── database/
│   │   └── index.js        # Database abstraction (PostgreSQL via Hyperdrive)
│   ├── routes/             # API route handlers
│   │   ├── accounts.js     # Account management
│   │   ├── auth.js         # OAuth2/auth endpoints
│   │   ├── api.js          # Main API endpoints
│   │   ├── rooms.js        # Room management
│   │   ├── match.js        # Matchmaking
│   │   ├── chat.js         # Chat system
│   │   ├── econ.js         # Economy/balances
│   │   ├── ns.js           # Name server (service discovery)
│   │   └── cai.js          # Custom Avatar Items
│   ├── systems/            # Core systems
│   │   ├── verse-broadcast.js    # WebSocket/SignalR
│   │   ├── verse-maintenance.js  # Maintenance system
│   │   ├── verse-photon.js       # Photon networking
│   │   ├── verse-matchmaking.js  # Matchmaking
│   │   ├── verse-subdomain.js    # Subdomain routing
│   │   ├── verse-cdn.js          # CDN for images
│   │   ├── verse-admin.js        # Admin panel
│   │   └── verse-db-adapter.js   # DB adapter
│   ├── routes/             # Route modules (legacy)
│   └── utils/              # Utility functions
├── verse-*.js              # Legacy service modules (being migrated)
├── verse-config.js         # Configuration (legacy)
├── verse-db.js             # Database (legacy)
├── verse-auth.js           # Auth endpoints (legacy)
├── verse-accounts.js       # Accounts (legacy)
├── verse-rooms.js          # Rooms (legacy)
├── verse-match.js          # Matchmaking (legacy)
├── verse-chat.js           # Chat (legacy)
├── verse-econ.js           # Economy (legacy)
├── verse-api.js            # API (legacy)
├── verse-auth.js           # Auth (legacy)
├── verse-auth-middleware.js # Auth middleware (legacy)
├── verse-utils.js          # Utilities (legacy)
├── verse-logger.js         # Logger (legacy)
├── verse-ns.js             # Name server (legacy)
├── verse-config.js         # Config (legacy)
├── verse-db.js             # Database (legacy)
├── package.json
├── wrangler.toml           # Cloudflare Workers config
└── README.md
```

## API Endpoints

### Service Discovery (Name Server)
- `GET /` - Service discovery endpoint

### Authentication
- `POST /connect/token` - OAuth2 token endpoint (password, refresh_token, client_credentials, device_code)
- `POST /device/authorization` - Device authorization (RFC 8628)
- `GET /eac/challenge` - EAC challenge (stub)

### Accounts
- `GET /account/me` - Get own account (private)
- `GET /account/search` - Search accounts by username
- `GET /account/username/:name` - Lookup by username
- `GET /account/:id` - Get public account by ID
- `POST /account/create` - Create new account
- `PUT /account/me/displayname` - Change display name
- `PUT /account/me/username` - Change username
- `POST /account/me/email` - Change email (staged)
- `GET /account/me/email/pending` - Get pending email change
- `POST /account/me/email/confirm` - Confirm email change
- `PUT /account/me/identityflags` - Set identity flags
- `PUT /account/me/personalpronouns` - Set pronouns
- `PUT /account/me/bio` - Set bio
- `PUT /account/me/emoji` - Set display emoji
- `PUT /account/me/bannerimage` - Set banner image
- `PUT /account/me/profileimage` - Set profile image
- `GET /parentalcontrol/me` - Parental controls
- `GET /accountprivacysettings/:id` - Privacy settings

### Authentication (Auth Service)
- `GET /eac/challenge` - EAC challenge
- `GET/POST /cachedlogin/forplatformid/:platform/:id` - Cached login lookup
- `POST /connect/token` - OAuth2 token endpoint
- `POST /connect/deviceauthorization` - Device authorization
- `POST /connect/device/approve` - Approve device grant
- `POST /connect/device/deny` - Deny device grant
- `POST /account/create` - Create account
- `POST /account/recoverpassword` - Password recovery
- `POST /account/resetpassword` - Reset password
- `POST /account/changepassword` - Change password
- `GET /account/checkusername` - Check username availability
- `GET /account/checkemail` - Check email availability
- `GET /account/lookup` - Lookup by platform identity
- `POST /account/link` - Link platform identity
- `GET /health` - Health check
- `GET /role/:role/:id` - Single role lookup
- `GET /role/:role?id=1&id=2` - Bulk role lookup
- `GET /oculus/nonce` - Oculus nonce

### Rooms
- `GET /rooms/:id` - Get room details
- `POST /rooms` - Create room
- `PUT /rooms/:id` - Update room
- `DELETE /rooms/:id` - Delete room
- `GET /rooms/:id/subrooms/:sid/data` - Get subroom data
- `POST /rooms/:id/subrooms/:sid/data` - Save subroom data
- `POST /rooms/:id/subrooms/:sid/publish_save` - Publish subroom save
- `GET /rooms/:id/saves` - Get room saves
- `PUT /rooms/:id/loadscreen` - Set load screens
- `PUT /rooms/:id/description` - Set description
- `PUT /rooms/:id/subrooms/:sid/accessibility` - Set subroom accessibility
- `PUT /rooms/:id/accessibility` - Set room accessibility
- `GET /rooms` - Lookup room by ID or name
- `POST /rooms/create` - Create Studio room
- `GET /rooms/search` - Search rooms
- `GET /rooms/search/name` - Prefix search by name
- `GET /rooms/autocomplete_search` - Autocomplete suggestions
- `GET /rooms/hot` - Hot rooms feed
- `GET /rooms/curated_playlists` - Curated playlists
- `GET /rooms/carousel/rising` - Rising carousel
- `GET /rooms/base` - Base/template rooms
- `GET /rooms/recommendations` - Recommended rooms
- `GET /featuredrooms/current` - Featured rooms (build-gated)
- `GET /rooms/bulk` - Bulk room lookup
- `POST /rooms/bulk` - Bulk room lookup (POST)
- `GET /rooms/createdby/me` - My created rooms
- `GET /rooms/ownedby/me` - My owned rooms (excl. dorms)
- `GET /rooms/createdby/me` - My created rooms (alt)
- `GET /rooms/contributedby/me` - My contributed rooms
- `GET /dormroom/me` - Get my dorm ID
- `PUT /dormroom/me` - Set my dorm
- `GET /rooms/ownedby/:accountId` - Public rooms by account
- `GET /showcase/:playerId` - Player's showcase rooms
- `GET /rooms/favoritedby/me` - My favorited rooms
- `GET /rooms/visitedby/me` - My visited rooms
- `GET /rooms/visitedby/me/count` - Visited rooms count
- `GET /rooms/visitedby/:playerId` - Player's visited rooms
- `GET /rooms/:roomId/boosts/count` - Room boost count
- `GET /rooms/:roomId/boosts/:playerId/count` - Player boost count
- `POST /rooms/:roomId/boosts/counts` - Bulk boost counts
- `GET /rooms/:roomId/interactionby/me` - My room interaction

### Matchmaking
- `GET /match/matchmake/room/:roomId/:subRoomId` - Matchmake into room
- `POST /match/matchmake/room/:roomId/:subRoomId` - Join matchmake
- `GET /match/matchmake/quick` - Quick match
- `POST /match/matchmake/heartbeat` - Heartbeat
- `POST /match/matchmake/leave` - Leave match
- `GET /match/presence/:accountId` - Get presence
- `POST /match/presence/bulk` - Bulk presence
- `GET /match/photon/config` - Photon config

### Chat
- `POST /chat/send` - Send message
- `GET /chat/history` - Get history
- `GET /chat/channels` - Get channels
- `POST /chat/moderate` - Moderate message
- `GET /chat/rooms/:roomId/messages` - Room messages

### Economy
- `GET /api/storefronts/v4/balance/:type` - Get balance
- `POST /api/items/bulkpurchase` - Bulk purchase
- `GET /api/avatar/v2/gifts` - Get gifts
- `POST /api/avatar/v2/gifts/open` - Open gift
- `GET /econ/customAvatarItems/v1/owned` - Owned CAI
- `GET /econ/inventory` - Get inventory

### Custom Avatar Items (CAI)
- `GET /api/customAvatarItems/v1/search` - Search CAI
- `POST /api/customAvatarItems/v1` - Create CAI
- `GET /api/customAvatarItems/v1/bulk` - Bulk CAI lookup
- `POST /api/customAvatarItems/v1/bulkpurchase` - Bulk purchase CAI
- `GET /api/customAvatarItems/:id` - Get CAI by ID
- `GET /econ/customAvatarItems/v1/owned` - Owned CAI

### API (General)
- `GET /api/versioncheck/v4` - Version check
- `GET /api/images/v5/player/:id` - Player images
- `POST /api/sanitize/v1/isPure` - Sanitize check
- `POST /api/PlayerCheer/v1/create` - Create cheer
- `POST /api/PlayerCheer/v1/SetSelectedCheer` - Set selected cheer
- `GET /api/PlayerCheer/v1/GetCheerCounts` - Get cheer counts
- `POST /api/PlayerReporting/v1/moderationBlockDetails` - Block details
- `POST /api/PlayerReporting/v3/voteToKick` - Vote to kick
- `POST /api/chatreport/createChatReport` - Create chat report
- `POST /api/relationships/v2/sendfriendrequest` - Send friend request
- `POST /api/relationships/v2/acceptfriendrequest` - Accept friend request

### Admin
- `GET /admin/maintenance/status` - Maintenance status
- `POST /admin/maintenance/start` - Start maintenance
- `POST /admin/maintenance/cancel` - Cancel maintenance
- `POST /admin/maintenance/reschedule` - Reschedule maintenance
- `POST /admin/broadcast` - Broadcast notification

### CDN
- `GET /cdn/:filename` - Serve image
- `GET /cdn/health` - Health check

### WebSocket/SignalR
- `ws://host:port/hub/v1` - SignalR hub for real-time notifications

## Environment Variables

See `.dev.vars.example` for all available environment variables.

Key variables:
- `DATABASE_URL` - Layerbase PostgreSQL connection string
- `JWT_SECRET` - JWT signing secret
- `SERVER_DOMAIN` - Server domain for subdomain routing
- `GAME_VERSION` - Game version (default: 20230201)
- `JWT_SECRET` - JWT signing secret
- `PASSWORD_SIGNUP` - Enable password signup (true/false)

## Database Schema

The database schema includes tables for:
- `accounts` - Player accounts
- `platform_links` - Platform identity links
- `refresh_tokens` - OAuth refresh tokens
- `rooms` - Room definitions
- `subrooms` - Subroom definitions
- `subroom_saves` - Subroom save data
- `chat_messages` - Chat messages
- `presence` - Player presence
- `balances` - Currency balances
- `inventory` - Player inventory
- `purchases` - Purchase history
- `custom_avatar_items` - Custom avatar items
- `saved_images` - Uploaded images
- `bans` - Account bans
- `server_maintenance` - Maintenance state
- And many more...

## Development

### Running Locally

```bash
# Start with SQLite for local development
DB_CLIENT=sqlite3 pnpm dev

# Or with PostgreSQL
DB_CLIENT=pg DATABASE_URL=postgresql://... pnpm dev
```

### Running Migrations

```bash
pnpm migrate
```

### Testing

```bash
# Run all tests
pnpm test

# Run specific test file
bun vitest src/routes/accounts.test.js
```

## Deployment

### Cloudflare Workers

1. Configure `wrangler.toml` with your Cloudflare account
2. Set up D1 database binding
3. Configure KV namespace for sessions
4. Set up R2 bucket for images
5. Deploy: `pnpm deploy`

### Docker

```dockerfile
FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --production
COPY . .
EXPOSE 3000
CMD ["node", "index.js"]
```

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    Cloudflare Workers                          │
│  ┌─────────────────────────────────────────────────────────┐ │
│  │                  Express.js App                           │ │
│  │  ┌──────┬────────┬────────┬────────┬────────┬────────┐  │ │
│  │  │ Auth │ Accounts│   API  │ Rooms │ Match │  Chat  │  │ │
│  │  └──────┴────────┴────────┴────────┴────────┴────────┘  │ │
│  │  ┌─────────────────────────────────────────────────────┐  │ │
│  │  │              System Services                         │  │ │
│  │  │  Broadcast │ Maintenance │ Photon │ Matchmaking   │  │ │
│  │  │  Subdomain │ CDN         │ Admin  │ Matchmaking    │  │ │
│  │  └─────────────────────────────────────────────────────┘  │ │
│  │  ┌─────────────────────────────────────────────────────┐  │ │
│  │  │              Database Layer (PostgreSQL via Hyperdrive)│ │
│  │  └─────────────────────────────────────────────────────┘  │ │
│  └─────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────┘
```

## License

MIT License - see LICENSE file for details.

## Credits

This server is **reverse-engineered from the February 2023 Rec Room game client files**. The [RecFlare](https://github.com/recflare/server) reference implementation is used as a guide for API endpoint shapes and response behavior — it is not the base of this codebase.

RecFlare reference: https://github.com/recflare/server

Special thanks to **[@djdevin](https://github.com/djdevin)** for the RecFlare reference implementation.

RecVerse is a clean-room reimplementation in Express.js + JavaScript (ES Modules), Cloudflare Workers compatible via `httpServerHandler`, with Layerbase PostgreSQL via Hyperdrive.