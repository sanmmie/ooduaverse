import { Pool, PoolClient } from 'pg';
import * as crypto from 'crypto';
import { User, Wallet, SocialProfile, AuthRegistrationResult } from './types';

/**
 * Utility: Generates a unique, OoduaVerse-branded wallet address for O-Coin ledger operations.
 * Format is a 42-character hex-like string starting with '0xO' to mark it as sovereign Yorùbá ledger space.
 */
export function generateOCoinAddress(userId: string): string {
  const secureRandom = crypto.randomBytes(16).toString('hex');
  const payload = `${userId}:${secureRandom}:${Date.now()}`;
  const shaHash = crypto.createHash('sha256').update(payload).digest('hex');
  return `0xO${shaHash.substring(0, 39)}`;
}

/**
 * Core Authentication and Wallet-Binding Subsystem.
 * Atomically handles OAuth provider registration/linking and immutable O-Coin wallet generation.
 * Operates inside a strict PostgreSQL ACID transaction block to guarantee absolute integrity.
 */
export async function authenticateAndRegisterUser(
  pool: Pool,
  profile: SocialProfile
): Promise<AuthRegistrationResult> {
  const client: PoolClient = await pool.connect();

  try {
    // 1. Initiate strict transaction block
    await client.query('BEGIN');

    // 2. Check if this specific Social Identity (Provider + Social User ID) already exists
    const providerCheckQuery = `
      SELECT user_id 
      FROM user_oauth_providers 
      WHERE provider = $1 AND provider_user_id = $2
      FOR UPDATE; -- Lock rows to avoid concurrency race conditions
    `;
    const providerCheckResult = await client.query(providerCheckQuery, [
      profile.provider,
      profile.providerUserId,
    ]);

    let userId: string | null = null;
    let isNewUser = false;

    if (providerCheckResult.rows.length > 0) {
      // Social connection already registered - extract singular user ID
      userId = providerCheckResult.rows[0].user_id;

      // Update provider tokens for security & token freshness
      const tokenExpiresAt = profile.tokenExpiresInSeconds
        ? new Date(Date.now() + profile.tokenExpiresInSeconds * 1000)
        : null;

      const updateTokensQuery = `
        UPDATE user_oauth_providers
        SET access_token = $1, refresh_token = COALESCE($2, refresh_token), token_expires_at = $3, updated_at = NOW()
        WHERE provider = $4 AND provider_user_id = $5
      `;
      await client.query(updateTokensQuery, [
        profile.accessToken,
        profile.refreshToken || null,
        tokenExpiresAt,
        profile.provider,
        profile.providerUserId,
      ]);
    } else {
      // Social Identity is new. Now check if a user with the same email already exists (identity consolidation)
      const emailCheckQuery = `
        SELECT id 
        FROM users 
        WHERE email = $1
        FOR UPDATE; -- Pessimistic lock to prevent race-condition duplicates
      `;
      const emailCheckResult = await client.query(emailCheckQuery, [profile.email]);

      if (emailCheckResult.rows.length > 0) {
        // Email exists, link the new provider to the existing User ID
        userId = emailCheckResult.rows[0].id;

        const tokenExpiresAt = profile.tokenExpiresInSeconds
          ? new Date(Date.now() + profile.tokenExpiresInSeconds * 1000)
          : null;

        const linkProviderQuery = `
          INSERT INTO user_oauth_providers (user_id, provider, provider_user_id, access_token, refresh_token, token_expires_at)
          VALUES ($1, $2, $3, $4, $5, $6);
        `;
        await client.query(linkProviderQuery, [
          userId,
          profile.provider,
          profile.providerUserId,
          profile.accessToken,
          profile.refreshToken || null,
          tokenExpiresAt,
        ]);
      } else {
        // Entirely new user. Create user profile AND O-Coin wallet atomically.
        isNewUser = true;

        const insertUserQuery = `
          INSERT INTO users (email, display_name, avatar_url)
          VALUES ($1, $2, $3)
          RETURNING id;
        `;
        const insertUserResult = await client.query(insertUserQuery, [
          profile.email,
          profile.displayName,
          profile.avatarUrl || null,
        ]);

        userId = insertUserResult.rows[0].id;

        // Establish oauth linking entry
        const tokenExpiresAt = profile.tokenExpiresInSeconds
          ? new Date(Date.now() + profile.tokenExpiresInSeconds * 1000)
          : null;

        const insertProviderQuery = `
          INSERT INTO user_oauth_providers (user_id, provider, provider_user_id, access_token, refresh_token, token_expires_at)
          VALUES ($1, $2, $3, $4, $5, $6);
        `;
        await client.query(insertProviderQuery, [
          userId,
          profile.provider,
          profile.providerUserId,
          profile.accessToken,
          profile.refreshToken || null,
          tokenExpiresAt,
        ]);

        // ATOMIC WALLET PROVISIONING: Every profile must atomically own a unique wallet.
        // We enforce standard BIP/Hex design with 0.000000000000000000 initial balance.
        const walletAddress = generateOCoinAddress(userId!);
        const insertWalletQuery = `
          INSERT INTO wallets (user_id, address, balance)
          VALUES ($1, $2, 0.000000000000000000)
          RETURNING id;
        `;
        await client.query(insertWalletQuery, [userId, walletAddress]);
      }
    }

    // 3. Retrieve final consolidated profile, tokens, and wallet record
    const fetchUserQuery = `
      SELECT id, email, display_name as "displayName", avatar_url as "avatarUrl", created_at as "createdAt", updated_at as "updatedAt"
      FROM users
      WHERE id = $1;
    `;
    const userResult = await client.query(fetchUserQuery, [userId]);

    const fetchWalletQuery = `
      SELECT id, user_id as "userId", address, balance::TEXT as balance, created_at as "createdAt", updated_at as "updatedAt"
      FROM wallets
      WHERE user_id = $1;
    `;
    const walletResult = await client.query(fetchWalletQuery, [userId]);

    // 4. Commit transaction
    await client.query('COMMIT');

    const user: User = userResult.rows[0];
    const wallet: Wallet = walletResult.rows[0];

    return {
      user,
      wallet,
      isNewUser,
    };
  } catch (error) {
    // Rollback atomic transaction in case of any database block/operation failure
    await client.query('ROLLBACK');
    throw error;
  } finally {
    // Release pool client back to connection pool
    client.release();
  }
}

/**
 * Ledger Credit Transaction.
 * Updates a wallet balance and registers an immutable transaction log.
 * Enforces strict Decimal arithmetic precision and protects against double-submits using a unique reference.
 */
export async function processLedgerTransaction(
  pool: Pool,
  walletId: string,
  type: 'MINT' | 'DEBIT' | 'CREDIT' | 'TRANSFER',
  amount: string, // Represented as string to avoid JS binary float rounding errors
  reference: string,
  description: string
): Promise<Wallet> {
  const client: PoolClient = await pool.connect();

  try {
    await client.query('BEGIN');

    // 1. Verify and record ledger log (reference field has UNIQUE index enforcing strict idempotency)
    const logTransactionQuery = `
      INSERT INTO ledger_transactions (wallet_id, type, amount, reference, description)
      VALUES ($1, $2, $3::NUMERIC, $4, $5);
    `;
    await client.query(logTransactionQuery, [walletId, type, amount, reference, description]);

    // 2. Adjust wallet balance based on transaction type
    let balanceChangeExpression = '';
    if (type === 'MINT' || type === 'CREDIT') {
      balanceChangeExpression = 'balance + $1::NUMERIC';
    } else if (type === 'DEBIT' || type === 'TRANSFER') {
      balanceChangeExpression = 'balance - $1::NUMERIC';
    } else {
      throw new Error(`Invalid transaction type: ${type}`);
    }

    const updateWalletQuery = `
      UPDATE wallets
      SET balance = ${balanceChangeExpression}, updated_at = NOW()
      WHERE id = $2
      RETURNING id, user_id as "userId", address, balance::TEXT as balance, created_at as "createdAt", updated_at as "updatedAt";
    `;
    const updateResult = await client.query(updateWalletQuery, [amount, walletId]);

    await client.query('COMMIT');
    return updateResult.rows[0];
  } catch (error: any) {
    await client.query('ROLLBACK');
    if (error.code === '23505') {
      // Postgres error 23505 is a unique violation (meaning this reference was already processed)
      throw new Error(`Idempotency Failure: Transaction reference "${reference}" has already been processed.`);
    }
    throw error;
  } finally {
    client.release();
  }
}
