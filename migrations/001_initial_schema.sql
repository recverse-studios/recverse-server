-- RecVerse Server Database Schema
-- Initial migration for February 2023 build compatibility
-- PostgreSQL compatible version

-- Accounts table
CREATE TABLE IF NOT EXISTS accounts (
  account_id SERIAL PRIMARY KEY,
  username TEXT NOT NULL UNIQUE,
  username_lower TEXT NOT NULL UNIQUE,
  display_name TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  email_lower TEXT NOT NULL DEFAULT '',
  password_hash TEXT NOT NULL DEFAULT '',
  bio TEXT NOT NULL DEFAULT '',
  profile_image TEXT NOT NULL DEFAULT '',
  banner_image TEXT NOT NULL DEFAULT '',
  display_emoji TEXT NOT NULL DEFAULT '',
  identity_flags INTEGER NOT NULL DEFAULT 0,
  personal_pronouns INTEGER NOT NULL DEFAULT 0,
  platforms INTEGER NOT NULL DEFAULT 0,
  platform_id TEXT NOT NULL DEFAULT '',
  platform INTEGER NOT NULL DEFAULT 0,
  is_junior INTEGER NOT NULL DEFAULT 0,
  is_developer INTEGER NOT NULL DEFAULT 0,
  is_moderator INTEGER NOT NULL DEFAULT 0,
  is_influencer INTEGER NOT NULL DEFAULT 0,
  has_screenshare INTEGER NOT NULL DEFAULT 0,
  has_plus INTEGER NOT NULL DEFAULT 0,
  available_username_changes INTEGER NOT NULL DEFAULT 3,
  last_login_time TIMESTAMPTZ,
  last_login_ip TEXT NOT NULL DEFAULT '',
  signup_ip TEXT NOT NULL DEFAULT '',
  is_deleted INTEGER NOT NULL DEFAULT 0,
  deleted_at TIMESTAMPTZ,
  birthday TIMESTAMPTZ NOT NULL DEFAULT '1904-01-01T00:00:00.000Z',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_accounts_username_lower ON accounts(username_lower);
CREATE INDEX IF NOT EXISTS idx_accounts_email_lower ON accounts(email_lower);
CREATE INDEX IF NOT EXISTS idx_accounts_platform_id ON accounts(platform_id);

-- Platform links table
CREATE TABLE IF NOT EXISTS platform_links (
  id SERIAL PRIMARY KEY,
  account_id INTEGER NOT NULL,
  platform INTEGER NOT NULL,
  platform_id TEXT NOT NULL,
  roles TEXT NOT NULL DEFAULT '[]',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  FOREIGN KEY (account_id) REFERENCES accounts(account_id) ON DELETE CASCADE,
  UNIQUE(account_id, platform, platform_id)
);

CREATE INDEX IF NOT EXISTS idx_platform_links_account ON platform_links(account_id);
CREATE INDEX IF NOT EXISTS idx_platform_links_identity ON platform_links(platform, platform_id);

-- Refresh tokens table
CREATE TABLE IF NOT EXISTS refresh_tokens (
  id SERIAL PRIMARY KEY,
  token_hash TEXT NOT NULL UNIQUE,
  account_id INTEGER NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  revoked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  FOREIGN KEY (account_id) REFERENCES accounts(account_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_refresh_tokens_hash ON refresh_tokens(token_hash);
CREATE INDEX IF NOT EXISTS idx_refresh_tokens_account ON refresh_tokens(account_id);

-- Email codes table
CREATE TABLE IF NOT EXISTS email_codes (
  id SERIAL PRIMARY KEY,
  account_id INTEGER NOT NULL,
  purpose TEXT NOT NULL,
  code TEXT NOT NULL,
  payload TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL,
  FOREIGN KEY (account_id) REFERENCES accounts(account_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_email_codes_account ON email_codes(account_id);

-- Rooms table
CREATE TABLE IF NOT EXISTS rooms (
  room_id SERIAL PRIMARY KEY,
  name TEXT NOT NULL DEFAULT 'New Room',
  description TEXT NOT NULL DEFAULT '',
  access_level INTEGER NOT NULL DEFAULT 1,
  creator_id INTEGER NOT NULL,
  is_dorm INTEGER NOT NULL DEFAULT 0,
  max_players INTEGER NOT NULL DEFAULT 16,
  tags TEXT NOT NULL DEFAULT '[]',
  load_screens TEXT NOT NULL DEFAULT '[]',
  image_name TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  FOREIGN KEY (creator_id) REFERENCES accounts(account_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_rooms_creator ON rooms(creator_id);

-- Subrooms table
CREATE TABLE IF NOT EXISTS subrooms (
  subroom_id SERIAL PRIMARY KEY,
  room_id INTEGER NOT NULL,
  name TEXT NOT NULL DEFAULT 'Orientation',
  unity_scene_id TEXT NOT NULL DEFAULT 'Orientation',
  max_players INTEGER NOT NULL DEFAULT 16,
  current_save_id INTEGER,
  staged_save_id INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  FOREIGN KEY (room_id) REFERENCES rooms(room_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_subrooms_room ON subrooms(room_id);

-- Subroom saves table
CREATE TABLE IF NOT EXISTS subroom_saves (
  save_id SERIAL PRIMARY KEY,
  subroom_id INTEGER NOT NULL,
  account_id INTEGER NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  data_blob TEXT NOT NULL DEFAULT '',
  unity_asset TEXT,
  unity_asset_hash TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  FOREIGN KEY (subroom_id) REFERENCES subrooms(subroom_id) ON DELETE CASCADE,
  FOREIGN KEY (account_id) REFERENCES accounts(account_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_subroom_saves_subroom ON subroom_saves(subroom_id);
CREATE INDEX IF NOT EXISTS idx_subroom_saves_account ON subroom_saves(account_id);

-- Chat messages table
CREATE TABLE IF NOT EXISTS chat_messages (
  id SERIAL PRIMARY KEY,
  room_id INTEGER NOT NULL,
  subroom_id INTEGER NOT NULL,
  account_id INTEGER NOT NULL,
  message_type INTEGER NOT NULL DEFAULT 0,
  content TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_chat_messages_room_subroom ON chat_messages(room_id, subroom_id);

-- Presence table
CREATE TABLE IF NOT EXISTS presence (
  account_id INTEGER PRIMARY KEY,
  room_instance_id INTEGER NOT NULL DEFAULT -2,
  room_id INTEGER NOT NULL DEFAULT 13,
  sub_room_id INTEGER NOT NULL DEFAULT 1,
  location TEXT NOT NULL DEFAULT 'Orientation',
  status_visibility INTEGER NOT NULL DEFAULT 0,
  room_instance_type INTEGER NOT NULL DEFAULT 0,
  max_capacity INTEGER NOT NULL DEFAULT 16,
  is_full INTEGER NOT NULL DEFAULT 0,
  is_private INTEGER NOT NULL DEFAULT 0,
  is_in_progress INTEGER NOT NULL DEFAULT 0,
  encrypt_voice_chat INTEGER NOT NULL DEFAULT 0,
  device_class TEXT,
  vr_movement_mode INTEGER,
  platform INTEGER,
  app_version TEXT,
  room_code TEXT,
  photon_region TEXT,
  photon_region_id TEXT,
  photon_room_id TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Economy balances table
CREATE TABLE IF NOT EXISTS balances (
  id SERIAL PRIMARY KEY,
  account_id INTEGER NOT NULL,
  currency_type INTEGER NOT NULL,
  platform INTEGER NOT NULL DEFAULT -2,
  amount BIGINT NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  FOREIGN KEY (account_id) REFERENCES accounts(account_id) ON DELETE CASCADE,
  UNIQUE(account_id, currency_type, platform)
);

CREATE INDEX IF NOT EXISTS idx_balances_account ON balances(account_id);

-- Inventory table
CREATE TABLE IF NOT EXISTS inventory (
  id SERIAL PRIMARY KEY,
  account_id INTEGER NOT NULL,
  item_id INTEGER NOT NULL,
  quantity INTEGER NOT NULL DEFAULT 1,
  acquired_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  FOREIGN KEY (account_id) REFERENCES accounts(account_id) ON DELETE CASCADE,
  UNIQUE(account_id, item_id)
);

CREATE INDEX IF NOT EXISTS idx_inventory_account ON inventory(account_id);

-- Purchases table
CREATE TABLE IF NOT EXISTS purchases (
  id SERIAL PRIMARY KEY,
  account_id INTEGER NOT NULL,
  item_id INTEGER NOT NULL,
  currency_type INTEGER NOT NULL,
  amount INTEGER NOT NULL,
  transaction_id TEXT NOT NULL UNIQUE,
  status INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  FOREIGN KEY (account_id) REFERENCES accounts(account_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_purchases_account ON purchases(account_id);

-- Server maintenance table
CREATE TABLE IF NOT EXISTS server_maintenance (
  id INTEGER PRIMARY KEY DEFAULT 1,
  is_active BOOLEAN NOT NULL DEFAULT FALSE,
  scheduled_at TIMESTAMPTZ,
  starts_at TIMESTAMPTZ,
  starts_in_minutes INTEGER,
  warning_intervals TEXT NOT NULL DEFAULT '[5, 3, 1]',
  last_warning_sent INTEGER,
  cancelled BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Audit logs table
CREATE TABLE IF NOT EXISTS audit_logs (
  id SERIAL PRIMARY KEY,
  player_id INTEGER NOT NULL,
  action TEXT NOT NULL,
  data TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_player ON audit_logs(player_id);

-- Matchmaking queue table
CREATE TABLE IF NOT EXISTS matchmaking_queue (
  id SERIAL PRIMARY KEY,
  account_id INTEGER NOT NULL,
  room_id INTEGER,
  sub_room_id INTEGER,
  status INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  matched_at TIMESTAMPTZ,
  FOREIGN KEY (account_id) REFERENCES accounts(account_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_matchmaking_queue_status ON matchmaking_queue(status);

-- Photon game state table
CREATE TABLE IF NOT EXISTS photon_games (
  game_id SERIAL PRIMARY KEY,
  creator_peer_id INTEGER NOT NULL,
  options TEXT NOT NULL DEFAULT '{}',
  state TEXT NOT NULL DEFAULT '{}',
  is_open BOOLEAN NOT NULL DEFAULT TRUE,
  max_players INTEGER NOT NULL DEFAULT 16,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_photon_games_creator ON photon_games(creator_peer_id);

-- Room instances table (matchmaking)
CREATE TABLE IF NOT EXISTS room_instances (
  room_instance_id SERIAL PRIMARY KEY,
  room_id INTEGER NOT NULL,
  sub_room_id INTEGER NOT NULL DEFAULT 1,
  owner_account_id INTEGER NOT NULL,
  photon_room_id TEXT NOT NULL DEFAULT '',
  location TEXT NOT NULL DEFAULT '',
  name TEXT NOT NULL DEFAULT '',
  max_capacity INTEGER NOT NULL DEFAULT 16,
  is_private INTEGER NOT NULL DEFAULT 0,
  room_instance_type INTEGER NOT NULL DEFAULT 0,
  event_id INTEGER NOT NULL DEFAULT 0,
  game_version TEXT NOT NULL DEFAULT '',
  data_blob TEXT NOT NULL DEFAULT '{}',
  is_in_progress INTEGER NOT NULL DEFAULT 0,
  matchmaking_policy INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  FOREIGN KEY (room_id) REFERENCES rooms(room_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_room_instances_room ON room_instances(room_id);

-- Room invites table (matchmaking)
CREATE TABLE IF NOT EXISTS room_invites (
  room_invite_id SERIAL PRIMARY KEY,
  inviter_account_id INTEGER NOT NULL,
  target_account_id INTEGER NOT NULL,
  room_id INTEGER NOT NULL,
  created_at INTEGER NOT NULL DEFAULT 0,
  FOREIGN KEY (room_id) REFERENCES rooms(room_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_room_invites_target ON room_invites(target_account_id);

-- Room bans table (rooms/moderation)
CREATE TABLE IF NOT EXISTS room_bans (
  id SERIAL PRIMARY KEY,
  room_id INTEGER NOT NULL,
  banned_player_id INTEGER NOT NULL,
  banned_by_account_id INTEGER NOT NULL,
  reason TEXT NOT NULL DEFAULT '',
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ended_at TIMESTAMPTZ,
  status INTEGER NOT NULL DEFAULT 0,
  FOREIGN KEY (room_id) REFERENCES rooms(room_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_room_bans_room ON room_bans(room_id);
CREATE INDEX IF NOT EXISTS idx_room_bans_player ON room_bans(banned_player_id);

-- Room roles table (rooms)
CREATE TABLE IF NOT EXISTS room_roles (
  id SERIAL PRIMARY KEY,
  room_id INTEGER NOT NULL,
  account_id INTEGER NOT NULL,
  role INTEGER NOT NULL DEFAULT 0,
  invited_role INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  FOREIGN KEY (room_id) REFERENCES rooms(room_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_room_roles_room ON room_roles(room_id);
CREATE INDEX IF NOT EXISTS idx_room_roles_account ON room_roles(account_id);

-- Subroom permissions table (rooms)
CREATE TABLE IF NOT EXISTS subroom_permissions (
  id SERIAL PRIMARY KEY,
  subroom_id INTEGER NOT NULL,
  permission TEXT NOT NULL DEFAULT '',
  role INTEGER NOT NULL DEFAULT 0,
  value TEXT NOT NULL DEFAULT '',
  override INTEGER NOT NULL DEFAULT 1,
  type INTEGER NOT NULL DEFAULT 0,
  FOREIGN KEY (subroom_id) REFERENCES subrooms(subroom_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_subroom_permissions_subroom ON subroom_permissions(subroom_id);

-- Interactions table (rooms - cheers/favorites/visits)
CREATE TABLE IF NOT EXISTS interactions (
  id SERIAL PRIMARY KEY,
  account_id INTEGER NOT NULL,
  room_id INTEGER NOT NULL,
  cheered INTEGER NOT NULL DEFAULT 0,
  favorited INTEGER NOT NULL DEFAULT 0,
  last_visited_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  FOREIGN KEY (room_id) REFERENCES rooms(room_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_interactions_account ON interactions(account_id);
CREATE INDEX IF NOT EXISTS idx_interactions_room ON interactions(room_id);

-- Club table (clubs)
CREATE TABLE IF NOT EXISTS clubs (
  club_id SERIAL PRIMARY KEY,
  name TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  creator_account_id INTEGER NOT NULL,
  category_tags TEXT NOT NULL DEFAULT '[]',
  main_image TEXT NOT NULL DEFAULT '',
  accessibility INTEGER NOT NULL DEFAULT 1,
  min_level INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  FOREIGN KEY (creator_account_id) REFERENCES accounts(account_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_clubs_creator ON clubs(creator_account_id);

-- Club membership table (clubs)
CREATE TABLE IF NOT EXISTS club_members (
  id SERIAL PRIMARY KEY,
  club_id INTEGER NOT NULL,
  account_id INTEGER NOT NULL,
  role INTEGER NOT NULL DEFAULT 0,
  joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  FOREIGN KEY (club_id) REFERENCES clubs(club_id) ON DELETE CASCADE,
  FOREIGN KEY (account_id) REFERENCES accounts(account_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_club_members_club ON club_members(club_id);
CREATE INDEX IF NOT EXISTS idx_club_members_account ON club_members(account_id);

-- Notifications table (chat/social)
CREATE TABLE IF NOT EXISTS notifications (
  id SERIAL PRIMARY KEY,
  from_player_id INTEGER NOT NULL,
  to_player_id INTEGER NOT NULL,
  type INTEGER NOT NULL DEFAULT 0,
  data TEXT,
  room_id INTEGER NOT NULL DEFAULT 0,
  sent_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ,
  FOREIGN KEY (to_player_id) REFERENCES accounts(account_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_notifications_to ON notifications(to_player_id);

-- Player settings table (playersettings)
CREATE TABLE IF NOT EXISTS player_settings (
  id SERIAL PRIMARY KEY,
  account_id INTEGER NOT NULL,
  setting_key TEXT NOT NULL DEFAULT '',
  setting_value TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  FOREIGN KEY (account_id) REFERENCES accounts(account_id) ON DELETE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_player_settings_key ON player_settings(account_id, setting_key);

-- List items table (lists)
CREATE TABLE IF NOT EXISTS list_items (
  id SERIAL PRIMARY KEY,
  account_id INTEGER NOT NULL,
  list_name TEXT NOT NULL DEFAULT '',
  item_id INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  FOREIGN KEY (account_id) REFERENCES accounts(account_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_list_items_account ON list_items(account_id);

-- Room comments table (roomcomments)
CREATE TABLE IF NOT EXISTS room_comments (
  id SERIAL PRIMARY KEY,
  room_id INTEGER NOT NULL,
  account_id INTEGER NOT NULL,
  content TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  FOREIGN KEY (room_id) REFERENCES rooms(room_id) ON DELETE CASCADE,
  FOREIGN KEY (account_id) REFERENCES accounts(account_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_room_comments_room ON room_comments(room_id);

-- Leaderboard table (leaderboard)
CREATE TABLE IF NOT EXISTS leaderboard_scores (
  id SERIAL PRIMARY KEY,
  leaderboard_id TEXT NOT NULL DEFAULT '',
  account_id INTEGER NOT NULL,
  score BIGINT NOT NULL DEFAULT 0,
  rank INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  FOREIGN KEY (account_id) REFERENCES accounts(account_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_leaderboard_leaderboard ON leaderboard_scores(leaderboard_id);
CREATE INDEX IF NOT EXISTS idx_leaderboard_account ON leaderboard_scores(account_id);

-- Rate limit table (auth signup caps)
CREATE TABLE IF NOT EXISTS rate_limit (
  id SERIAL PRIMARY KEY,
  key TEXT NOT NULL DEFAULT '',
  count INTEGER NOT NULL DEFAULT 0,
  reset_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(key)
);

CREATE INDEX IF NOT EXISTS idx_rate_limit_key ON rate_limit(key);

-- Email codes table (already exists but extending)
-- Already created above: email_codes

-- Refresh tokens table (already exists above)

-- Audit logs table (already exists above)

-- Room saves subroom table additional columns (already exists: subroom_saves)

-- Discord link table
CREATE TABLE IF NOT EXISTS discord_links (
  id SERIAL PRIMARY KEY,
  account_id INTEGER NOT NULL,
  discord_id TEXT NOT NULL DEFAULT '',
  roles TEXT NOT NULL DEFAULT '[]',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  FOREIGN KEY (account_id) REFERENCES accounts(account_id) ON DELETE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_discord_links_account ON discord_links(account_id);
CREATE INDEX IF NOT EXISTS idx_discord_links_discord ON discord_links(discord_id);