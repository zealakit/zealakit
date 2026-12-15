CREATE TABLE IF NOT EXISTS service_metadata (
    id INTEGER PRIMARY KEY,
    key TEXT NOT NULL UNIQUE,
    value TEXT NOT NULL
);

INSERT INTO service_metadata (id, key, value)
VALUES (1, 'seed_status', 'ready')
ON CONFLICT (key) DO NOTHING;
