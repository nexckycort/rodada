export const MIGRATIONS = [
  `
  CREATE TABLE rides (
    id TEXT PRIMARY KEY NOT NULL,
    title TEXT,
    bike_id TEXT,
    status TEXT NOT NULL CHECK (status IN ('recording', 'finished')),
    started_at INTEGER NOT NULL,
    ended_at INTEGER,
    crop_from INTEGER,
    crop_to INTEGER,
    stats_json TEXT,
    preview_json TEXT,
    synced_at INTEGER,
    updated_at INTEGER NOT NULL,
    deleted_at INTEGER
  );
  CREATE INDEX rides_started_at ON rides (started_at);

  CREATE TABLE ride_samples (
    ride_id TEXT NOT NULL,
    t INTEGER NOT NULL,
    lat REAL NOT NULL,
    lon REAL NOT NULL,
    alt REAL,
    accuracy REAL,
    speed REAL,
    heading REAL,
    PRIMARY KEY (ride_id, t)
  ) WITHOUT ROWID;

  CREATE TABLE ride_pauses (
    ride_id TEXT NOT NULL,
    from_t INTEGER NOT NULL,
    to_t INTEGER,
    PRIMARY KEY (ride_id, from_t)
  ) WITHOUT ROWID;

  CREATE TABLE ride_stops (
    id TEXT PRIMARY KEY NOT NULL,
    ride_id TEXT NOT NULL,
    started_at INTEGER NOT NULL,
    ended_at INTEGER NOT NULL,
    lat REAL NOT NULL,
    lon REAL NOT NULL,
    kind TEXT,
    place_name TEXT,
    note TEXT,
    expense_amount REAL,
    expense_currency TEXT,
    fuel_liters REAL,
    fuel_total_amount REAL,
    fuel_total_currency TEXT,
    updated_at INTEGER NOT NULL
  );
  CREATE INDEX ride_stops_ride ON ride_stops (ride_id, started_at);

  CREATE TABLE stop_photos (
    id TEXT PRIMARY KEY NOT NULL,
    stop_id TEXT NOT NULL,
    uri TEXT NOT NULL,
    remote_url TEXT,
    synced INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL
  );
  CREATE INDEX stop_photos_stop ON stop_photos (stop_id);

  CREATE TABLE bikes (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL,
    brand TEXT,
    model TEXT,
    cc INTEGER,
    odometer_km REAL NOT NULL,
    km_per_liter REAL,
    fuel_price_amount REAL,
    fuel_price_currency TEXT,
    fuel_unit TEXT NOT NULL,
    active INTEGER NOT NULL DEFAULT 0,
    updated_at INTEGER NOT NULL,
    synced_at INTEGER,
    deleted_at INTEGER
  );

  CREATE TABLE app_kv (
    key TEXT PRIMARY KEY NOT NULL,
    value TEXT NOT NULL
  );
  `,
  `
  ALTER TABLE rides ADD COLUMN odometer_applied_km REAL;
  UPDATE rides SET odometer_applied_km = COALESCE(json_extract(stats_json, '$.distanceM') / 1000.0, 0)
    WHERE status = 'finished' AND stats_json IS NOT NULL;
  CREATE INDEX rides_status ON rides (status);
  `,
  `
  CREATE TABLE bike_maintenance (
    id TEXT PRIMARY KEY NOT NULL,
    bike_id TEXT NOT NULL,
    kind TEXT NOT NULL,
    performed_at INTEGER NOT NULL,
    odometer_km REAL,
    note TEXT,
    created_at INTEGER NOT NULL
  );
  CREATE INDEX bike_maintenance_bike ON bike_maintenance (bike_id, performed_at);
  `,
  `
  ALTER TABLE bikes ADD COLUMN plate TEXT;
  ALTER TABLE bikes ADD COLUMN year INTEGER;
  ALTER TABLE bikes ADD COLUMN tank_liters REAL;

  CREATE TABLE garage_entries (
    id TEXT PRIMARY KEY NOT NULL,
    bike_id TEXT NOT NULL,
    data_json TEXT NOT NULL,
    updated_at INTEGER NOT NULL,
    synced_at INTEGER,
    deleted_at INTEGER
  );
  CREATE INDEX garage_entries_bike ON garage_entries (bike_id);
  INSERT INTO garage_entries (id, bike_id, data_json, updated_at)
    SELECT id, bike_id, json_object(
      'type', 'service', 'kind', kind, 'performedAt', performed_at, 'odometerKm', odometer_km,
      'cost', NULL, 'workshop', NULL, 'note', note
    ), created_at FROM bike_maintenance;
  DROP TABLE bike_maintenance;

  CREATE TABLE deleted_photos (id TEXT PRIMARY KEY NOT NULL);
  `,
  `
  CREATE TABLE planned_routes (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL,
    source TEXT NOT NULL,
    distance_m REAL NOT NULL,
    gain_m REAL,
    loss_m REAL,
    preview_json TEXT NOT NULL,
    data_json TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );
  `,
]
