-- =====================================================================
-- Skillcase Short-Video Platform — Database Schema
-- Run this once against your PostgreSQL database to create all tables.
-- Usage: psql -U postgres -d shortcase -f schema.sql
-- (Or it runs automatically via `npm run migrate`, see src/config/migrate.js)
-- =====================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ---------------------------------------------------------------------
-- USERS
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
    id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name          VARCHAR(100) NOT NULL,
    email         VARCHAR(255) NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------------------------------------------------------------------
-- VIDEOS  ("Shorts")
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS videos (
    id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title       VARCHAR(200) NOT NULL,
    description TEXT,
    category    VARCHAR(100) NOT NULL,
    file_path   VARCHAR(500) NOT NULL,
    like_count  INTEGER NOT NULL DEFAULT 0,
    uploaded_by UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Index on category as required by spec (fast filtering/lookup by category)
CREATE INDEX IF NOT EXISTS idx_videos_category ON videos(category);

-- Index to speed up the default "ORDER BY created_at DESC" feed query
CREATE INDEX IF NOT EXISTS idx_videos_created_at ON videos(created_at DESC);

-- ---------------------------------------------------------------------
-- LIKES  (composite primary key prevents duplicate likes at the DB level)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS likes (
    user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    video_id   UUID NOT NULL REFERENCES videos(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (user_id, video_id)
);

CREATE INDEX IF NOT EXISTS idx_likes_video_id ON likes(video_id);

-- ---------------------------------------------------------------------
-- COMMENTS
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS comments (
    id         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    video_id   UUID NOT NULL REFERENCES videos(id) ON DELETE CASCADE,
    content    TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_comments_video_id ON comments(video_id);

-- ---------------------------------------------------------------------
-- BOOKMARKS  (composite primary key prevents duplicate bookmarks)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS bookmarks (
    user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    video_id   UUID NOT NULL REFERENCES videos(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (user_id, video_id)
);

CREATE INDEX IF NOT EXISTS idx_bookmarks_video_id ON bookmarks(video_id);
