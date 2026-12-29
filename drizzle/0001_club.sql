CREATE TABLE members (owner TEXT PRIMARY KEY, code TEXT NOT NULL UNIQUE, alias TEXT NOT NULL UNIQUE COLLATE NOCASE, listed INTEGER NOT NULL DEFAULT 0, joined TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
--> statement-breakpoint
CREATE TABLE links (sender TEXT NOT NULL, recipient TEXT NOT NULL, accepted INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(sender,recipient));
--> statement-breakpoint
CREATE TABLE contests (id TEXT PRIMARY KEY, sender TEXT NOT NULL, recipient TEXT NOT NULL, quiz TEXT NOT NULL, a INTEGER, b INTEGER, created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
--> statement-breakpoint
CREATE TABLE marks (owner TEXT NOT NULL, quiz TEXT NOT NULL, score INTEGER NOT NULL, PRIMARY KEY(owner,quiz));
--> statement-breakpoint
CREATE TABLE usage_daily (owner TEXT NOT NULL, day TEXT NOT NULL, hits INTEGER NOT NULL, PRIMARY KEY(owner,day));
--> statement-breakpoint
CREATE TABLE config (key TEXT PRIMARY KEY,value INTEGER NOT NULL);
