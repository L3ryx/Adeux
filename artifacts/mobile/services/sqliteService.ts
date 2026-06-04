import * as SQLite from 'expo-sqlite';
import type { Message } from './firestore';

let db: SQLite.SQLiteDatabase | null = null;

function getDb(): SQLite.SQLiteDatabase {
  if (!db) {
    db = SQLite.openDatabaseSync('adeux.db');
    db.execSync(`
      CREATE TABLE IF NOT EXISTS messages (
        id TEXT PRIMARY KEY,
        sender_id TEXT NOT NULL,
        receiver_id TEXT NOT NULL,
        conversation_id TEXT NOT NULL,
        content TEXT NOT NULL,
        created_at INTEGER NOT NULL,
        delivered_at INTEGER
      );
      CREATE INDEX IF NOT EXISTS idx_conversation ON messages (conversation_id, created_at DESC);
    `);
  }
  return db;
}

export function saveMessages(messages: Message[]): void {
  try {
    const database = getDb();
    const stmt = database.prepareSync(
      'INSERT OR IGNORE INTO messages (id, sender_id, receiver_id, conversation_id, content, created_at, delivered_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
    );
    for (const msg of messages) {
      stmt.executeSync([
        msg.id,
        msg.sender_id,
        msg.receiver_id,
        msg.conversation_id,
        msg.content,
        msg.created_at,
        msg.delivered_at ?? null,
      ]);
    }
    stmt.finalizeSync();
  } catch (e) {
    console.warn('SQLite saveMessages error:', e);
  }
}

export function getCachedMessages(conversationId: string, limitCount = 100): Message[] {
  try {
    const database = getDb();
    return database.getAllSync<Message>(
      'SELECT * FROM messages WHERE conversation_id = ? ORDER BY created_at DESC LIMIT ?',
      [conversationId, limitCount]
    );
  } catch (e) {
    console.warn('SQLite getCachedMessages error:', e);
    return [];
  }
}

export function clearMessages(): void {
  try {
    getDb().execSync('DELETE FROM messages;');
  } catch (e) {
    console.warn('SQLite clearMessages error:', e);
  }
}
