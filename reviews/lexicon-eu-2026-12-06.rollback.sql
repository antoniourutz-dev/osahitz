-- Reverts this review only, preserving any unrelated metadata.
-- Refuses to overwrite a definition, lemma or translation edited afterwards.
DO $osahitz_rollback$
DECLARE changed integer;
BEGIN
  WITH fixes(code, lemma_eu, meaning_es, before_text, after_text) AS (
    VALUES
      ('OS-C010', 'bihotz-maiztasun', 'frecuencia cardíaca', 'Bihotzak denbora-tarte batean egiten duen taupada kopurua.', 'Bihotzak denbora-tarte batean egiten dituen taupaden kopurua.'),
      ('OS-C049', 'antikoagulatzaile', 'anticoagulante', 'Odolaren koagulazio-prozesuan eragiten duen substantzia edo sendagaia.', 'Odolaren koagulazioa moteltzen edo eragozten duen substantzia edo sendagaia.'),
      ('OS-C083', 'hezur', 'hueso', 'Eskeletoa osatzen duten ehun mineralizatuko egiturak.', 'Eskeletoa osatzen duten egitura gogor eta mineralizatuetako bakoitza.'),
      ('OS-C101', 'arnas-maiztasun', 'frecuencia respiratoria', 'Denbora-unitate batean egiten diren arnasaldi kopurua.', 'Denbora-unitate batean egiten diren arnasaldien kopurua.'),
      ('OS-C134', 'pankrea', 'páncreas', 'Digestio eta funtzio endokrinoetan parte hartzen duen organoa.', 'Digestioan eta hormona-ekoizpenean parte hartzen duen guruin-organoa.'),
      ('OS-C142', 'dardara', 'temblor', 'Gorputz-atal baten mugimendu erritmiko edo errepikakor nahi gabekoa.', 'Gorputz-atal baten nahi gabeko mugimendu erritmiko eta errepikakorra.'),
      ('OS-C234', 'agorafobia', 'agorafobia', 'Egoera jakin batzuekiko beldur edo antsietate handiarekin lotutako nahasmendu espezifikoa.', 'Ihes egitea edo laguntza jasotzea zaila izan daitekeen egoeretan beldur edo antsietate handia eragiten duen nahasmendua.'),
      ('OS-C368', 'exudatua', 'exudado de herida', 'Zauriaren azalera irten daitekeen jariakin biologikoa.', 'Zauriaren gainazalera irten daitekeen jariakin biologikoa.')
  )
  UPDATE public.osasun_entries AS entry
  SET definition_eu = fixes.before_text,
      metadata = jsonb_set(coalesce(entry.metadata, '{}'::jsonb), '{osahitz_definition_reviews}',
        coalesce((SELECT jsonb_agg(item) FROM jsonb_array_elements(entry.metadata->'osahitz_definition_reviews') AS item
          WHERE item->>'id' IS DISTINCT FROM 'osahitz-eu-2026-12-06'), '[]'::jsonb)),
      updated_at = now()
  FROM fixes
  WHERE entry.code = fixes.code AND entry.lemma_eu = fixes.lemma_eu
    AND entry.meaning_es = fixes.meaning_es AND entry.definition_eu = fixes.after_text
    AND entry.status = 'published'
    AND entry.metadata->'osahitz_definition_reviews' @> '[{"id":"osahitz-eu-2026-12-06"}]'::jsonb;
  GET DIAGNOSTICS changed = ROW_COUNT;
  IF changed <> 8 THEN
    RAISE EXCEPTION 'Expected 8 reviewed definitions, reverted %; no changes committed', changed;
  END IF;
END;
$osahitz_rollback$;
