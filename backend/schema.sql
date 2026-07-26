-- ==========================================
-- OoduaVerse Database Schema DDL
-- Core User Registration & O-Coin Wallet Binding Subsystem
-- ==========================================

-- Enable UUID extension for secure, cryptographically random identifiers
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Domain definitions to guarantee strict data integrity and numeric validation
CREATE DOMAIN o_coin_amount AS NUMERIC(36, 18)
  CONSTRAINT check_positive CHECK (VALUE >= 0.000000000000000000);

-- Table: users (Auth Domain)
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) NOT NULL UNIQUE,
    display_name VARCHAR(255) NOT NULL,
    avatar_url VARCHAR(1024),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
);

-- Table: user_oauth_providers (Auth Domain)
-- Implements flexible multi-provider login linking back to a single User profile
CREATE TABLE IF NOT EXISTS user_oauth_providers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    provider VARCHAR(50) NOT NULL, -- 'google', 'facebook', 'linkedin'
    provider_user_id VARCHAR(255) NOT NULL,
    access_token TEXT NOT NULL,
    refresh_token TEXT,
    token_expires_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
    -- Strict Unique Constraint: Prevents duplicate registrations or multiple linkage of the same identity
    CONSTRAINT unique_provider_user UNIQUE (provider, provider_user_id)
);

-- Table: wallets (Wallet/Ledger Domain)
-- Every user must have exactly ONE unique wallet. 
-- ON DELETE RESTRICT prevents accidental user deletions without clean ledger closures.
CREATE TABLE IF NOT EXISTS wallets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE RESTRICT,
    address VARCHAR(42) NOT NULL UNIQUE,
    balance o_coin_amount NOT NULL DEFAULT 0.000000000000000000,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
);

-- Table: ledger_transactions (Ledger/Wallet Domain)
-- Strict Double-Entry / Immutable transaction logging for floating-point prevention
CREATE TABLE IF NOT EXISTS ledger_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    wallet_id UUID NOT NULL REFERENCES wallets(id) ON DELETE RESTRICT,
    type VARCHAR(50) NOT NULL, -- 'MINT', 'DEBIT', 'CREDIT', 'TRANSFER'
    amount o_coin_amount NOT NULL,
    reference VARCHAR(100) NOT NULL UNIQUE, -- Idempotency token to prevent double-submits
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
);

-- High-Performance Database Indexes for high-concurrency access patterns
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_oauth_providers_user_id ON user_oauth_providers(user_id);
CREATE INDEX IF NOT EXISTS idx_wallets_user_id ON wallets(user_id);
CREATE INDEX IF NOT EXISTS idx_wallets_address ON wallets(address);
CREATE INDEX IF NOT EXISTS idx_ledger_transactions_wallet_id ON ledger_transactions(wallet_id);
CREATE INDEX IF NOT EXISTS idx_ledger_transactions_reference ON ledger_transactions(reference);
