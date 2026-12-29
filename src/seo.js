'use strict';
/* Titles and descriptions that fit in a search result, and the structured data search engines read. */
const TITLE = 60, DESC = 158;
/* the first wording that fits; the last one is cut only if nothing does */
const title = (...options) => options.find((t) => t.length <= TITLE) || options[options.length - 1];
/* whole sentences, as many as fit */
function desc(...parts) {
  let s = '';
  for (const p of parts.filter(Boolean)) { const n = s ? `${s} ${p}` : p; if (n.length <= DESC) s = n; }
  return s || parts[0].slice(0, DESC);
}
/* page.trail: [[path, name], ...] from the section down to the parent. page.kind: 'Article' or 'WebApplication' */
function graph(cfg, page, url) {
  const home = cfg.baseUrl + '/', org = { '@type': 'Organization', '@id': home + '#org', name: cfg.siteName, url: home, logo: { '@type': 'ImageObject', url: home + 'icon-512.png', width: 512, height: 512 } };
  const site = { '@type': 'WebSite', '@id': home + '#site', name: cfg.siteName, alternateName: 'USIPOTracker', url: home, publisher: { '@id': org['@id'] }, inLanguage: 'en', ...(cfg.developer ? { creator: { '@type': 'Person', name: cfg.developer, url: home + 'about/' } } : {}) };
  const main = { '@type': page.kind || 'WebPage', '@id': url + '#page', url, name: page.title, description: page.description, inLanguage: 'en', isPartOf: { '@id': site['@id'] } };
  if (page.kind === 'Article') Object.assign(main, { headline: page.title, image: home + 'share.png', author: { '@id': org['@id'] }, publisher: { '@id': org['@id'] }, mainEntityOfPage: url });
  if (page.kind === 'WebApplication') Object.assign(main, { applicationCategory: 'FinanceApplication', operatingSystem: 'Any', offers: { '@type': 'Offer', price: 0, priceCurrency: 'INR' } });
  if (page.updated) main.dateModified = page.updated;
  if (page.about) main.about = { '@type': 'Corporation', name: page.about[0], ...(page.about[1] ? { tickerSymbol: page.about[1] } : {}) };
  const g = [org, site, main];
  if (page.trail) g.push({ '@type': 'BreadcrumbList', itemListElement: [['', 'Home'], ...page.trail, [page.path, page.crumb || page.title.split(':')[0]]].map(([p, name], k) => ({ '@type': 'ListItem', position: k + 1, name, item: home + p })) });
  return { '@context': 'https://schema.org', '@graph': g };
}
module.exports = { title, desc, graph, TITLE, DESC };
