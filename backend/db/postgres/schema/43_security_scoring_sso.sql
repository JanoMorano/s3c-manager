-- =============================================================================
-- 43_security_scoring_sso.sql
--
-- 1. audit_log accepts every action the application writes (imports, CSV
--    exports and successful sign-ins were rejected by the CHECK constraint).
-- 2. Users: per-user must_change_password, session invalidation, OIDC identity.
-- 3. completeness_score is maintained by the database. It was never written, so
--    every list, dashboard and portfolio that filters on it saw 0.
-- 4. Relations of soft-deleted services are closed.
-- =============================================================================
SET search_path TO platform, public;

ALTER TABLE audit_log DROP CONSTRAINT IF EXISTS audit_log_action_check;
ALTER TABLE audit_log
    ADD CONSTRAINT audit_log_action_check
    CHECK (action IN (
        'INSERT','UPDATE','DELETE','SOFT_DELETE',
        'RESTORE','SP_IMPORT','JSON_IMPORT','SCORE_RECALC',
        'AUTH_FAILURE','AUTH_SUCCESS','IMPORT','EXPORT_CSV','CONFIG_CHANGE'
    ));

ALTER TABLE users ADD COLUMN IF NOT EXISTS must_change_password BOOLEAN NOT NULL DEFAULT FALSE;
-- Access tokens issued before this instant are rejected (password change/reset).
ALTER TABLE users ADD COLUMN IF NOT EXISTS sessions_invalid_before TIMESTAMPTZ NULL;
-- Stable OIDC identity; the subject is only unique within its issuer.
ALTER TABLE users ADD COLUMN IF NOT EXISTS oidc_issuer VARCHAR(500) NULL;
ALTER TABLE users ADD COLUMN IF NOT EXISTS oidc_subject VARCHAR(255) NULL;
CREATE UNIQUE INDEX IF NOT EXISTS ux_users_oidc_identity
    ON users(oidc_issuer, oidc_subject)
    WHERE oidc_subject IS NOT NULL;

-- The former flag was one global setting shared by all administrators.
UPDATE users
SET must_change_password = TRUE
WHERE role = 'admin'
  AND auth_provider = 'local'
  AND EXISTS (
      SELECT 1 FROM app_config
      WHERE config_key = 'auth.admin_must_change_password'
        AND lower(btrim(config_value)) IN ('true', '1', 'yes', 'on')
  );
DELETE FROM app_config WHERE config_key = 'auth.admin_must_change_password';

-- The install wizard activated the chosen C3 module but left its API and pages off.
UPDATE module_registry
SET ui_visible = TRUE,
    api_enabled = TRUE,
    updated_at = CURRENT_TIMESTAMP
WHERE module_code = 'C3_TAXONOMY'
  AND enabled = TRUE
  AND ui_visible = FALSE
  AND api_enabled = FALSE;

SET search_path TO data, platform, public;

-- Same checkpoints and weights as middleware/src/services/scoring.js; the
-- integration test "completeness score" compares both implementations.
CREATE OR REPLACE FUNCTION data.fn_service_completeness(p_service_id BIGINT)
RETURNS INTEGER
LANGUAGE sql
STABLE
AS $$
    SELECT (
          CASE WHEN length(btrim(COALESCE(sc.title, ''))) > 2 THEN 10 ELSE 0 END
        + CASE WHEN btrim(COALESCE(sc.service_type_code, '')) IN ('CF','ES','SS','CFS','MS','AS') THEN 5 ELSE 0 END
        + CASE WHEN length(btrim(COALESCE(sc.description, ''))) > 10 THEN 10 ELSE 0 END
        + CASE WHEN btrim(COALESCE(sc.service_id, '')) <> '' THEN 5 ELSE 0 END
        + CASE WHEN btrim(COALESCE(sc.unit_of_measure, '')) <> '' THEN 5 ELSE 0 END
        + CASE WHEN EXISTS (
              SELECT 1 FROM data.service_flavour sf
              WHERE sf.service_id = sc.id AND sf.is_deleted = FALSE AND sf.price_value IS NOT NULL
          ) THEN 5 ELSE 0 END
        + CASE WHEN EXISTS (
              SELECT 1 FROM data.service_sla sla
              WHERE sla.id = data.fn_service_primary_sla_id(sc.id)
                AND sla.availability_pct IS NOT NULL AND sla.delivery_days IS NOT NULL
          ) THEN 15 ELSE 0 END
        + CASE WHEN EXISTS (SELECT 1 FROM data.service_available_on sao WHERE sao.service_id = sc.id) THEN 5 ELSE 0 END
        + CASE WHEN EXISTS (
              SELECT 1 FROM data.service_portfolio sp
              WHERE sp.id = sc.portfolio_id AND btrim(COALESCE(sp.portfolio_code, '')) <> ''
          ) THEN 5 ELSE 0 END
        + CASE WHEN EXISTS (
              SELECT 1 FROM data.service_role_assignment sra
              WHERE sra.service_id = sc.id AND sra.role_code = 'service_owner'
                AND sra.valid_to IS NULL AND btrim(COALESCE(sra.display_name, '')) <> ''
          ) THEN 5 ELSE 0 END
        + CASE WHEN EXISTS (
              SELECT 1 FROM data.service_c3_mapping scm
              WHERE scm.service_id = sc.id AND scm.is_primary = TRUE AND scm.c3_uuid IS NOT NULL
          ) THEN 10 ELSE 0 END
        + CASE WHEN EXISTS (
              SELECT 1 FROM data.service_flavour sf
              WHERE sf.service_id = sc.id AND sf.is_deleted = FALSE
          ) THEN 10 ELSE 0 END
        + CASE WHEN btrim(COALESCE(sc.short_description, '')) <> '' THEN 5 ELSE 0 END
    )::integer
    FROM data.service_catalog sc
    WHERE sc.id = p_service_id;
$$;

CREATE OR REPLACE FUNCTION data.trg_refresh_service_completeness()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
    target_ids BIGINT[];
BEGIN
    IF TG_TABLE_NAME = 'service_catalog' THEN
        target_ids := ARRAY[NEW.id];
    ELSIF TG_OP = 'DELETE' THEN
        target_ids := ARRAY[OLD.service_id];
    ELSIF TG_OP = 'UPDATE' THEN
        target_ids := ARRAY[NEW.service_id, OLD.service_id];
    ELSE
        target_ids := ARRAY[NEW.service_id];
    END IF;

    UPDATE data.service_catalog sc
    SET completeness_score = data.fn_service_completeness(sc.id)
    WHERE sc.id = ANY(target_ids)
      AND sc.completeness_score IS DISTINCT FROM data.fn_service_completeness(sc.id);
    RETURN NULL;
END;
$$;

-- "UPDATE OF" leaves completeness_score out, so the trigger does not fire itself.
DROP TRIGGER IF EXISTS trg_service_catalog_completeness ON data.service_catalog;
CREATE TRIGGER trg_service_catalog_completeness
    AFTER INSERT OR UPDATE OF title, service_type_code, description, service_id,
        unit_of_measure, portfolio_id, short_description
    ON data.service_catalog
    FOR EACH ROW EXECUTE FUNCTION data.trg_refresh_service_completeness();

DO $$
DECLARE
    related TEXT;
BEGIN
    FOREACH related IN ARRAY ARRAY[
        'service_flavour', 'service_sla', 'service_available_on',
        'service_role_assignment', 'service_c3_mapping'
    ] LOOP
        EXECUTE format('DROP TRIGGER IF EXISTS trg_%s_completeness ON data.%I', related, related);
        EXECUTE format(
            'CREATE TRIGGER trg_%s_completeness AFTER INSERT OR UPDATE OR DELETE ON data.%I
             FOR EACH ROW EXECUTE FUNCTION data.trg_refresh_service_completeness()', related, related);
    END LOOP;
END $$;

UPDATE data.service_catalog sc
SET completeness_score = data.fn_service_completeness(sc.id)
WHERE sc.completeness_score IS DISTINCT FROM data.fn_service_completeness(sc.id);

-- Relations of soft-deleted services stayed active and were counted in lists.
UPDATE data.service_relation sr
SET is_deleted = TRUE,
    updated_at = CURRENT_TIMESTAMP
FROM data.service_catalog sc
WHERE sr.is_deleted = FALSE
  AND sc.is_deleted = TRUE
  AND sc.id IN (sr.from_service_id, sr.to_service_id);

SET search_path TO platform, public;

INSERT INTO schema_migrations (migration_key, migration_label, schema_version, notes)
VALUES (
    '43_security_scoring_sso',
    'Audit actions, session control, OIDC identity, completeness score',
    '3.10.0',
    'Completes the audit action list, adds per-user session/password flags and OIDC identity, and maintains completeness_score with triggers.'
)
ON CONFLICT (migration_key) DO UPDATE SET
    migration_label = EXCLUDED.migration_label,
    schema_version  = EXCLUDED.schema_version,
    applied_at      = CURRENT_TIMESTAMP,
    notes           = EXCLUDED.notes;
