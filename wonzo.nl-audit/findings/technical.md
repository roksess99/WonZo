# Technische SEO: 72

**Wat werkt**
- Alle 113 bestaande pagina's geven 200, de serverrespons duurt 0,10 tot 0,41 s (`x-hcdn-upstream-rt` 0,04 s). `/WONEN` en een onbekend adres geven een echte 404 met `noindex`.
- `http://` → 301 naar `https://`. Een `/`-achtervoegsel en `/nl/…` → 308 naar het juiste adres.
- Canonical naar zichzelf op elke pagina. Parameters (`/wonen?sort=price-asc`) hebben de canonical zonder parameter.
- hreflang `nl`, `en` en `x-default` op elke pagina en in de sitemap, wederkerig.
- `robots.txt` sluit `/beheer` en `/api/` uit en noemt de sitemap. `/zoeken` en `/winkelwagen` hebben `noindex`.
- Beveiligingsheaders: HSTS, nosniff, `X-Frame-Options: DENY`, referrer-policy, permissions-policy.
- De HTML wordt niet door de CDN bewaard (`cache-control: private, no-store`, `x-hcdn-cache-status: DYNAMIC`). Dat is bewust, na commit `14fba3b`.

**Bevindingen**

| Ernst | Bevinding | Bewijs | Oplossing |
|---|---|---|---|
| Hoog (tot bevestigd) | Bot-useragents krijgen 403/429 | `curl -A "Googlebot/2.1"` → 403, bingbot 403, GPTBot 429, ClaudeBot 200 | In Search Console met URL-inspectie "Live URL testen". Krijgt Google ook een 403, dan de botbescherming van Hostinger aanpassen. Bing Webmaster Tools idem |
| Middel | `www.wonzo.nl` geeft 200 met dezelfde pagina | HTTP/2 200, canonical `https://wonzo.nl` | 301 naar het hoofddomein bij Hostinger, of in `src/proxy.ts` op de host |
| Middel | Categoriepagina's zetten alle producten op één pagina | `/wonen`: 239 afbeeldingen, 1,36 MB HTML, 4.755 woorden; `/wonen/decoratie` 767 kB | Pagineren (bijv. 48 per pagina, met crawlbare `?pagina=2`-links en een eigen canonical per pagina). Of de hoofdcategorie een selectie laten tonen met links naar de subcategorieën |
| Laag | Geen `<lastmod>` in de sitemap | 0 van 634 | Datum van de laatste wijziging per artikel meegeven |
| Laag | 404-pagina zonder `lang` en met de titel van de startpagina | `/bestaat-niet-xyz`: titel "WonZo — Slim spul voor thuis" | Eigen titel ("Pagina niet gevonden \| WonZo") en `lang="nl"` |
| Info | Hostinger zet een tweede CSP-header (`upgrade-insecure-requests`) | headers van `/` | Bekend (D-06), geen SEO-gevolg |

