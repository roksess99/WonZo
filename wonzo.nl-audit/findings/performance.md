# Performance: niet gemeten

Geschatte score 65 (`AANNAME`). Wat wel vaststaat:
- Snelle server: TTFB 0,10 tot 0,41 s via curl, layout shift 0,000 in de browser (startpagina).
- Zware categoriepagina's: `/wonen` 1,36 MB HTML (ongecomprimeerd) met 239 productfoto's. Pagineren helpt hier ook.
- De eerste productfoto op een categoriepagina laadt niet lui (goed), maar heeft geen `fetchpriority="high"` (`priority` in `next/image`).
- **Meten:** PageSpeed Insights met een eigen API-sleutel, of Search Console › Core Web Vitals zodra er verkeer is.

