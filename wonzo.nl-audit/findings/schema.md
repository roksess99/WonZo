# Schema: 72

**Aanwezig:** `OnlineStore` met `@id`, KvK, btw-nummer, adres en logo op elke pagina. `Product` op elke productpagina met `sku`, `gtin13`, `brand`, `image`, en een `Offer` met prijs, `InStock`, `NewCondition`, verzendkosten (ook de eigen kosten van een groot artikel: € 309,86 bij een kast van € 968,33), levertijd en een retourbeleid van 14 dagen. Alle blokken zijn geldige JSON.

| Ernst | Bevinding | Oplossing |
|---|---|---|
| Middel | Geen `BreadcrumbList`, terwijl er wel een kruimelpad staat | Toevoegen op product- en categoriepagina's |
| Laag | Geen `WebSite` (met `inLanguage`) | Eén blok op de startpagina |
| Laag | `MerchantReturnPolicy` zonder `returnFees` | Pas invullen als vaststaat wie de retourzending betaalt (D-09, vraag 24 bij BigBuy). Nu niet raden |
| Laag | `deliveryTime` zonder `handlingTime` | Verwerkingstijd en transport apart opgeven (beide `AANNAME` in `src/lib/catalog/delivery.ts`, D-13) |
| Info | `image` wijst naar `cdnbigbuy.com` | Mag, maar de foto's lopen al via het eigen domein (D-31). Overweeg de eigen `/_next/image`-adressen |

