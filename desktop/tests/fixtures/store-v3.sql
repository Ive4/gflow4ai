-- A Flow Studio 0.2.x database (schema v3) with one profile, a finished Veo video and its 1080p copy.
-- Used by tests/store-v4.test.ts to check the v3 → v4 upgrade keeps everything.
CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE profiles (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, avatar INTEGER NOT NULL, note TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, last_opened_at INTEGER,
  proxy_scheme TEXT, proxy_host TEXT, proxy_port INTEGER, proxy_username TEXT, proxy_secret BLOB, proxy_check TEXT,
  session_state TEXT NOT NULL DEFAULT 'unknown', session_checked_at INTEGER,
  network_prefs TEXT, network_applied TEXT,
  flow_project TEXT, flow_credits INTEGER, flow_credits_at INTEGER
);
CREATE TABLE jobs (
  id TEXT PRIMARY KEY, batch_id TEXT NOT NULL, profile_id TEXT REFERENCES profiles(id) ON DELETE SET NULL,
  pool TEXT NOT NULL, pinned INTEGER NOT NULL DEFAULT 0, not_before INTEGER, seq INTEGER NOT NULL, spec TEXT NOT NULL,
  status TEXT NOT NULL, stage TEXT, note TEXT, error TEXT, error_code TEXT, estimate INTEGER NOT NULL, price INTEGER,
  charged INTEGER, credits_after INTEGER, attempts INTEGER NOT NULL DEFAULT 0, flow TEXT, pressed_at INTEGER,
  submitted_at INTEGER, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, started_at INTEGER, finished_at INTEGER
);
CREATE INDEX jobs_status ON jobs (status, created_at, seq);
CREATE INDEX jobs_created ON jobs (created_at);
CREATE TABLE outputs (
  id TEXT PRIMARY KEY, job_id TEXT NOT NULL REFERENCES jobs(id) ON DELETE CASCADE, idx INTEGER NOT NULL, kind TEXT NOT NULL,
  file TEXT NOT NULL, bytes INTEGER NOT NULL, sha256 TEXT NOT NULL, mime TEXT NOT NULL, media_id TEXT NOT NULL, created_at INTEGER NOT NULL
);
CREATE INDEX outputs_job ON outputs (job_id, idx);
CREATE TABLE assets (token TEXT PRIMARY KEY, name TEXT NOT NULL, file TEXT NOT NULL, bytes INTEGER NOT NULL, created_at INTEGER NOT NULL);

INSERT INTO profiles (id, name, avatar, created_at, updated_at, session_state, flow_project, flow_credits, flow_credits_at)
  VALUES ('9c3fa3e2-c0ac-4a6e-b688-8ef4140f147e', 'builera.app', 3, 1, 1, 'signed_in', 'ad1656e5-0d41-459f-88a8-ef118a8a68a0', 932, 1000);
INSERT INTO jobs (id, batch_id, profile_id, pool, pinned, seq, spec, status, estimate, price, charged, flow, submitted_at, created_at, updated_at)
  VALUES ('11111111-2222-4333-8444-555555555555', 'b-1', '9c3fa3e2-c0ac-4a6e-b688-8ef4140f147e', '["9c3fa3e2-c0ac-4a6e-b688-8ef4140f147e"]', 0, 0,
    '{"mode":"video_text","prompt":"Red paper boat","model":"veo-3.1-lite","aspect":"16:9","count":1}', 'done', 10, 10, 10,
    '{"projectId":"ad1656e5-0d41-459f-88a8-ef118a8a68a0","outputs":[{"mediaId":"2c1d5599-997d-4dfd-bc5b-16eb77bb5e2c","itemId":"9589c9f9-54f4-4929-828f-31589ca083ff"}]}', 100, 90, 120);
INSERT INTO jobs (id, batch_id, profile_id, pool, pinned, seq, spec, status, estimate, flow, created_at, updated_at)
  VALUES ('33333333-2222-4333-8444-555555555555', 'b-2', '9c3fa3e2-c0ac-4a6e-b688-8ef4140f147e', '["9c3fa3e2-c0ac-4a6e-b688-8ef4140f147e"]', 1, 0,
    '{"mode":"video_upscale","prompt":"Red paper boat","model":"veo-3.1-lite","aspect":"16:9","count":1,"source":{"jobId":"11111111-2222-4333-8444-555555555555","index":0,"mediaId":"2c1d5599-997d-4dfd-bc5b-16eb77bb5e2c","itemId":"9589c9f9-54f4-4929-828f-31589ca083ff","projectId":"ad1656e5-0d41-459f-88a8-ef118a8a68a0"}}', 'done', 0,
    '{"projectId":"ad1656e5-0d41-459f-88a8-ef118a8a68a0","outputs":[{"mediaId":"2c1d5599-997d-4dfd-bc5b-16eb77bb5e2c_upsampled","itemId":"9589c9f9-54f4-4929-828f-31589ca083ff"}]}', 200, 220);
INSERT INTO outputs (id, job_id, idx, kind, file, bytes, sha256, mime, media_id, created_at)
  VALUES ('o-1', '11111111-2222-4333-8444-555555555555', 0, 'video', 'C:\fs\lib\boat-1.mp4', 1000, 'aa', 'video/mp4', '2c1d5599-997d-4dfd-bc5b-16eb77bb5e2c', 125);
INSERT INTO outputs (id, job_id, idx, kind, file, bytes, sha256, mime, media_id, created_at)
  VALUES ('o-2', '33333333-2222-4333-8444-555555555555', 0, 'video', 'C:\fs\lib\boat-1-1080p.mp4', 3000, 'bb', 'video/mp4', '2c1d5599-997d-4dfd-bc5b-16eb77bb5e2c_upsampled', 225);
INSERT INTO assets (token, name, file, bytes, created_at) VALUES ('aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa', 'cat.jpg', 'C:\fs\uploads\a.jpg', 50, 5);
PRAGMA user_version = 3;
