# US IPO Tracker

A static website that tracks Indian and US IPOs. No server, no database, nothing to install except Node.js.

The owner is not registered with SEBI, so the site shows facts with sources. It has no ratings, no
recommendations, no listing predictions and no grey market premium. `src/validate.js` checks the data for
these and stops the build if it finds any.

## Update the IPOs

Edit `data/ipos.json`, then:

```
node --test        # checks the maths and the data rules
node build.js      # rebuilds site/
npm run serve      # look at it on http://localhost:8000
```

- Amounts are in ₹ crore for India and $ million for the US. Dates are `YYYY-MM-DD`.
- Use `null` for anything not confirmed. The site then says "Not confirmed".
- Open / closed / listed status is worked out from the dates, in India time.
- An IPO counts as listed only once `listPrice` is filled in.
- Update `holidays` in `site.config.json` when exchanges publish the new year's list.

`.github/ipo-agent.md` has instructions for a scheduled Claude session that does this daily.

## Go live on GitHub Pages

1. Push to `main`.
2. Settings → Pages → Source: **GitHub Actions**. The workflow tests, builds and deploys.
3. Custom domain: put `https://yourdomain.com` in `baseUrl` in `site.config.json` and push. Then enter the
   domain in Settings → Pages → Custom domain, and set these DNS records at the registrar:

   | Type | Name | Value |
   | --- | --- | --- |
   | A | `@` | `185.199.108.153` |
   | A | `@` | `185.199.109.153` |
   | A | `@` | `185.199.110.153` |
   | A | `@` | `185.199.111.153` |
   | CNAME | `www` | `<github-username>.github.io` |

4. When the DNS check passes, tick **Enforce HTTPS**.
5. Submit `sitemap.xml` in Google Search Console.

Optional in `site.config.json`: `contactEmail` (adds a contact page; the address will be public),
`adsenseClient`, `googleSiteVerification`.

## Files

```
data/ipos.json      the IPOs
src/lib.js          dates, status, calculators, timeline (browser, build and tests)
src/pages.js        page text
src/layout.js       header, footer, disclaimer
src/app.js          browser behaviour
src/style.css       design
src/validate.js     data rules
site/               the finished website (generated)
```

## Content files

- `data/ipos.json`: dates, prices, bids, listings.
- `data/companies.json`: what each company does, accounts, points to notice, use of money, sellers.
- `data/briefing.json`: the written piece on the home page.
- `data/us.json`: US prices, accounts, quarterly results, lock-ups and filings of the last twelve months. Written by `node scripts/us-update.js`; do not edit by hand.
- `data/us-text.json`: what each US company does, in our words. A company with no entry here is not shown.
- `data/us-prices.json`: closing prices for the charts on the company pages. Written by the same script.
- `data/us-news.json`: headlines and report links for each US company, collected by the same script. The headlines are not shown on the site.
- `data/us-notes.json`: company news in our own words. This is what the site shows.
- `data/us-industry.json`: news for each industry, in our words.
- `data/us-filed-text.json`: what each company that has filed does.
- `data/us-pipeline.json`: the larger companies waiting to list in the US.
- `data/filings.json`: companies that have filed draft papers.
- `data/listing-stats.json`: counts of how IPOs opened.
- `src/guides.js`: guides and glossary. `src/registrars.json`: allotment status links.

## Logo and search results

- The logo is `static/favicon.svg`. After changing it or the site name, run `node scripts/brand-images.js` (needs Playwright) to redraw the PNG files and the share image.
- `src/seo.js` picks titles of 60 characters or fewer and descriptions of 158 or fewer, and writes the structured data for search engines.

## Comments

Put your Disqus short name in `disqusShortname` in `site.config.json` and run `node build.js`. Empty means no comment box.
In Disqus, open Admin, Settings, Moderation and set pre-moderation to All, so nothing appears until you approve it.

## For beginners

`src/start.js` is the "Start here" page. `src/words.js` holds every plain meaning, used by the glossary, the search box and the
"What do these words mean?" boxes. Add a new term there before using it on a page.
