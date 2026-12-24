import { Effect } from 'effect'
import { SqlClient } from 'effect/sql'

const SYNCED = [
  ['bikes', 'bike'],
  ['rides', 'ride'],
  ['garage_entries', 'garage'],
] as const

export default Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient

  yield* sql`ALTER TABLE rides ADD COLUMN edited_at timestamptz NOT NULL DEFAULT now()`
  yield* sql`CREATE SEQUENCE sync_revision`
  yield* sql`
    CREATE TABLE sync_changes (
      user_id text NOT NULL REFERENCES "user" ("id") ON DELETE CASCADE,
      entity text NOT NULL,
      entity_id uuid NOT NULL,
      revision bigint NOT NULL,
      deleted boolean NOT NULL,
      PRIMARY KEY (user_id, entity, entity_id)
    )
  `
  yield* sql`CREATE INDEX sync_changes_revision_idx ON sync_changes (user_id, revision)`

  // The lock makes a rider's revisions commit in order, or a cursor could skip one.
  yield* sql`
    CREATE FUNCTION record_sync_change() RETURNS trigger LANGUAGE plpgsql AS $$
    DECLARE
      changed record;
    BEGIN
      IF TG_OP = 'DELETE' THEN changed := OLD; ELSE changed := NEW; END IF;
      IF NOT EXISTS (SELECT 1 FROM "user" u WHERE u.id = changed.user_id) THEN
        RETURN NULL;
      END IF;
      PERFORM pg_advisory_xact_lock(hashtextextended(changed.user_id, 0));
      INSERT INTO sync_changes (user_id, entity, entity_id, revision, deleted)
      VALUES (changed.user_id, TG_ARGV[0], changed.id, nextval('sync_revision'), TG_OP = 'DELETE')
      ON CONFLICT (user_id, entity, entity_id) DO UPDATE
      SET revision = EXCLUDED.revision, deleted = EXCLUDED.deleted;
      RETURN NULL;
    END
    $$
  `
  yield* sql`
    CREATE FUNCTION touch_photo_ride() RETURNS trigger LANGUAGE plpgsql AS $$
    BEGIN
      UPDATE rides SET updated_at = now()
      WHERE id = CASE WHEN TG_OP = 'DELETE' THEN OLD.ride_id ELSE NEW.ride_id END;
      RETURN NULL;
    END
    $$
  `
  yield* sql`
    CREATE TRIGGER stop_photos_touch_ride AFTER INSERT OR DELETE ON stop_photos
    FOR EACH ROW EXECUTE FUNCTION touch_photo_ride()
  `

  yield* Effect.forEach(
    SYNCED,
    ([table, entity]) =>
      Effect.gen(function* () {
        yield* sql`
          INSERT INTO sync_changes (user_id, entity, entity_id, revision, deleted)
          SELECT user_id, ${entity}, id, nextval('sync_revision'), false FROM ${sql(table)}
        `
        yield* sql`
          CREATE TRIGGER ${sql(`${table}_sync`)} AFTER INSERT OR UPDATE OR DELETE ON ${sql(table)}
          FOR EACH ROW EXECUTE FUNCTION record_sync_change(${sql.literal(`'${entity}'`)})
        `
      }),
    { discard: true }
  )
})
