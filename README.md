# Sole di Vino

Katalog italských a evropských vín s nezávaznou poptávkou. Next.js (App Router) na Vercelu, obsah v Upstash Redis, obrázky ve Vercel Blob, e-maily přes Resend.

## Vývoj

```bash
pnpm install
pnpm dev
```

Bez Redis se obsah čte z `app/data/*.json`, takže web běží i lokálně bez proměnných prostředí.

## Proměnné prostředí

| Proměnná | Účel |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Produkční doména (např. `soledivino.cz`), pro canonical, sitemapu a OG obrázky |
| `AUTH_SECRET` | Podpis session do administrace (dlouhý náhodný řetězec) |
| `ADMIN_USERNAME`, `ADMIN_PASSWORD` | Přihlášení do `/admin` |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` (nebo `KV_REST_API_*`) | Obsah, poptávky a rate limit |
| `BLOB_READ_WRITE_TOKEN` | Nahrávání obrázků v administraci |
| `RESEND_API_KEY`, `RESEND_FROM_EMAIL` | Odesílání poptávek a kontaktních zpráv (doména odesílatele musí být v Resendu ověřená) |

## Fotky vín a vinařství

`scripts/fotky.py` přečte katalog z produkčního webu, na každé vinařství pustí agenta (Claude Code), který najde a zkontroluje fotky, a výsledek ořízne a pojmenuje. Potřebuje `uv` a přihlášený `claude`.

```bash
scripts/fotky.py run                  # vše, co ještě nebylo hledáno
scripts/fotky.py run --retry          # znovu hledat, co chybí
scripts/fotky.py run --only le-piane  # jen vybraná vinařství
```

1. Projděte `fotky/prehled.html` a nevyhovující soubory smažte z `fotky/import`.
2. V administraci otevřete **Import fotek** a vyberte složku `fotky/import`.

Zdroj každé fotky je ve `fotky/zdroje.csv`. Složka `fotky/` se necommituje.

## SEO

- `app/sitemap.ts` a `app/robots.ts` se generují z obsahu. Na preview deploymentech robots zakazuje indexaci.
- Strukturovaná data (schema.org) jsou v `app/lib/structured-data.tsx`.
- Katalog `/vina` a `/vinarstvi` se vykresluje na serveru celý; filtry v URL se aplikují až v prohlížeči a canonical vede na nefiltrovanou stránku.
- Staré adresy `/products` a `/about-wine/*` trvale přesměrovávají na `/vina` a `/vina/*`.
