# Afbeeldingen: 70

- Elke `<img>` heeft een `alt`. Productfoto's hebben de productnaam, decoratieve afbeeldingen `alt=""`. Dat is goed.
- Responsive via `next/image` (`srcset` 256–3840 px, `sizes`). Alles buiten het eerste beeld laadt lui.
- **Geen `og:image` op enige pagina** en `twitter:card` is `summary`. Gedeelde links hebben dus geen beeld. Oplossing: een merkbeeld van 1200×630 voor de site, en de eerste productfoto op productpagina's met `summary_large_image`. (Middel)
- De alt-tekst erft de rommelige leveranciersnaam (zie On-page).
- `sharp` op de server is nog niet gemeten (D-31, glibc).

