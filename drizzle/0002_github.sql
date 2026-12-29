CREATE TABLE git_app (id INTEGER PRIMARY KEY CHECK(id=1),slug TEXT NOT NULL, client TEXT NOT NULL, sealed TEXT NOT NULL);
--> statement-breakpoint
CREATE TABLE git_links (owner TEXT PRIMARY KEY, login TEXT NOT NULL, account TEXT NOT NULL, sealed TEXT NOT NULL);
--> statement-breakpoint
CREATE TABLE git_flow (state TEXT PRIMARY KEY, owner TEXT NOT NULL, kind TEXT NOT NULL, verifier TEXT NOT NULL, expires INTEGER NOT NULL);
--> statement-breakpoint
CREATE TABLE git_drafts (id TEXT PRIMARY KEY, owner TEXT NOT NULL, account TEXT NOT NULL, repo TEXT NOT NULL, branch TEXT NOT NULL, parent TEXT NOT NULL, expires INTEGER NOT NULL);
