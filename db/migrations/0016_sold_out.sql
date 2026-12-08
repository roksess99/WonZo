-- Wat: wanneer een product voor het laatst verkoopbaar was (gebruiker
-- 2026-12-08, D-02 regel 5). Valt een product alleen af op voorraad, dan
-- toont zijn eigen pagina "tijdelijk uitverkocht" tot 30 dagen na dit
-- moment, in plaats van een 404. Elke beoordeling die een product
-- verkoopbaar vindt, zet de tijd van nu (src/lib/catalog/bigbuy/sync.ts).
-- Wat nu verkoopbaar is, krijgt de tijd van zijn laatste beoordeling; wat
-- nu al uitverkocht is, blijft NULL (wanneer het nog wel kon, weten we
-- niet) en houdt dus de 404.
-- rollback: ALTER TABLE catalog_products DROP COLUMN last_sellable_at;
-- (de uitverkochte pagina's geven dan weer 404; geen andere gegevens verloren)

ALTER TABLE catalog_products
  ADD COLUMN IF NOT EXISTS last_sellable_at DATETIME(3) NULL;

UPDATE catalog_products
   SET last_sellable_at = evaluated_at
 WHERE sellable = 1 AND last_sellable_at IS NULL;
