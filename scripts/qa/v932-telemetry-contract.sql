BEGIN;
SET LOCAL statement_timeout='15s';
INSERT INTO auth.users(id,email,raw_user_meta_data) VALUES ('11111111-9320-4000-8000-000000000001','telemetry-qa-a@example.invalid','{"username":"telemetry-qa-a"}'),('11111111-9320-4000-8000-000000000002','telemetry-qa-b@example.invalid','{"username":"telemetry-qa-b"}');
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','11111111-9320-4000-8000-000000000001',true);
-- Old client payload remains valid.
INSERT INTO public.live_game_telemetry(user_id,session_id,client_platform) VALUES ('11111111-9320-4000-8000-000000000001','22222222-9320-4000-8000-000000000001','expo');
INSERT INTO public.live_game_telemetry(user_id,session_id,client_platform,client_version,client_os,pending_operations,queue_age_ms,max_queue_age_ms,mutation_syncs,failed_syncs)
VALUES ('11111111-9320-4000-8000-000000000001','22222222-9320-4000-8000-000000000002','expo','9.3.2-qa','android',2,60000,120000,3,1),
('11111111-9320-4000-8000-000000000001','22222222-9320-4000-8000-000000000003','web','9.3.2-qa','web',1,NULL,5000,2,0);
DO $$ BEGIN
 IF (SELECT count(*) FROM public.live_game_telemetry) <> 3 THEN RAISE EXCEPTION 'own-user RLS failed'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.live_game_telemetry WHERE client_version IS NULL AND pending_operations=0 AND queue_age_ms IS NULL) THEN RAISE EXCEPTION 'legacy defaults failed'; END IF;
 BEGIN UPDATE public.live_game_telemetry SET user_id='11111111-9320-4000-8000-000000000002'; RAISE EXCEPTION 'owner reassignment allowed'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 BEGIN UPDATE public.live_game_telemetry SET pending_operations=-1; RAISE EXCEPTION 'negative count allowed'; EXCEPTION WHEN check_violation THEN NULL; END;
 BEGIN UPDATE public.live_game_telemetry SET client_version='secret content'; RAISE EXCEPTION 'invalid version allowed'; EXCEPTION WHEN check_violation THEN NULL; END;
 BEGIN UPDATE public.live_game_telemetry SET client_os='unknown'; RAISE EXCEPTION 'invalid OS allowed'; EXCEPTION WHEN check_violation THEN NULL; END;
 BEGIN UPDATE public.live_game_telemetry SET queue_age_ms=-1; RAISE EXCEPTION 'negative age allowed'; EXCEPTION WHEN check_violation THEN NULL; END;
END $$;
SELECT set_config('request.jwt.claim.sub','11111111-9320-4000-8000-000000000002',true);
DO $$ DECLARE changed integer; BEGIN
 IF EXISTS(SELECT 1 FROM public.live_game_telemetry) THEN RAISE EXCEPTION 'cross-user read'; END IF;
 UPDATE public.live_game_telemetry SET pending_operations=100; GET DIAGNOSTICS changed=ROW_COUNT;
 IF changed <> 0 THEN RAISE EXCEPTION 'cross-user update'; END IF;
 BEGIN INSERT INTO public.live_game_telemetry(user_id,session_id,client_platform) VALUES ('11111111-9320-4000-8000-000000000001',gen_random_uuid(),'web'); RAISE EXCEPTION 'cross-user insert'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;
RESET ROLE;
SET LOCAL ROLE anon;
SELECT set_config('request.jwt.claim.sub','',true);
DO $$ BEGIN IF EXISTS(SELECT 1 FROM public.live_game_telemetry) THEN RAISE EXCEPTION 'anonymous read'; END IF; END $$;
RESET ROLE;
DO $$ DECLARE metrics jsonb; android jsonb; web jsonb; BEGIN
 IF has_function_privilege('authenticated','public.get_admin_operations_metrics()','EXECUTE') OR has_function_privilege('anon','public.get_admin_operations_metrics()','EXECUTE') THEN RAISE EXCEPTION 'unexpected diagnostic access'; END IF;
 IF NOT has_function_privilege('service_role','public.get_admin_operations_metrics()','EXECUTE') THEN RAISE EXCEPTION 'service access missing'; END IF;
 metrics=public.get_admin_operations_metrics();
 IF NOT (metrics ? 'clientAdoption30d' AND metrics ? 'notificationDeliveries24h') THEN RAISE EXCEPTION 'legacy response changed'; END IF;
 SELECT item INTO android FROM jsonb_array_elements(metrics->'liveGameSync14d'->'byClient') item WHERE item->>'version'='9.3.2-qa' AND item->>'os'='android';
 SELECT item INTO web FROM jsonb_array_elements(metrics->'liveGameSync14d'->'byClient') item WHERE item->>'version'='9.3.2-qa' AND item->>'os'='web';
 IF android->>'sessions' <> '1' OR android->>'successful_syncs' <> '3' OR android->>'failed_syncs' <> '1' OR android->>'max_queue_age_ms' <> '120000' THEN RAISE EXCEPTION 'android aggregate failed: %',android; END IF;
 IF web->>'unknown_queue_age_sessions' <> '1' OR web->>'successful_syncs' <> '2' THEN RAISE EXCEPTION 'web aggregate failed: %',web; END IF;
END $$;
SELECT 'PASS: legacy writes, constraints, account RLS, grants and version/OS aggregates';
ROLLBACK;
BEGIN READ ONLY;
SELECT count(*)=0 AS fixture_cleanup FROM auth.users WHERE id IN ('11111111-9320-4000-8000-000000000001','11111111-9320-4000-8000-000000000002');
SELECT version,checksum FROM app_private.schema_migrations WHERE version='20261210094433';
COMMIT;
