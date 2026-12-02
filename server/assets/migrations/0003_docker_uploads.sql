CREATE TABLE uploads (id TEXT PRIMARY KEY, owner TEXT NOT NULL, chat_id TEXT NOT NULL, filename TEXT NOT NULL, media_type TEXT NOT NULL, data BLOB NOT NULL, created_at INTEGER NOT NULL);
--> statement-breakpoint
CREATE INDEX uploads_chat_id_idx ON uploads(chat_id);
