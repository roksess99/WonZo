-- Wat: een eigen productnaam per taal, naast de eigen inleiding (gebruiker
-- 2026-12-08, na de inhoudsaudit: sommige namen van de leverancier zeggen
-- niets, zoals "Koffer", of zijn heel lang). Leeg ('') is "de naam van de
-- leverancier". De naam is ook titel, h1 en adres van de productpagina; een
-- oud adres stuurt door op het artikel-id. Elke wijziging komt in audit_log,
-- bij 'product.text-changed', met version zoals de inleiding.
-- rollback: ALTER TABLE product_texts DROP COLUMN name_nl, DROP COLUMN name_en;
-- (de namen gaan dan verloren — ze staan ook in audit_log)

ALTER TABLE product_texts
  ADD COLUMN IF NOT EXISTS name_nl VARCHAR(120) NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS name_en VARCHAR(120) NOT NULL DEFAULT '';
