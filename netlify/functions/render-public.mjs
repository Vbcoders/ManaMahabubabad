import admin from 'firebase-admin';

const SITE = process.env.SITE_URL || 'https://mahabubabad.netlify.app';
const PUB_ID = 'ca-pub-9578428638398477';

function getAdmin() {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!raw) throw new Error('FIREBASE_SERVICE_ACCOUNT is not configured in Netlify');
  if (!admin.apps.length) {
    let credentials;
    try { credentials = JSON.parse(raw); }
    catch { throw new Error('FIREBASE_SERVICE_ACCOUNT must contain valid service-account JSON'); }
    admin.initializeApp({ credential: admin.credential.cert(credentials) });
  }
  return admin;
}
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const plain = value => String(value ?? '').replace(/\s+/g, ' ').trim();
const dateOf = value => value?.toDate ? value.toDate() : value?.seconds ? new Date(value.seconds * 1000) : null;
const dateText = value => {
  const d = dateOf(value);
  return d ? new Intl.DateTimeFormat('te-IN', {dateStyle:'medium'}).format(d) : 'తాజా వార్త';
};
const imageUrl = value => /^https:\/\/[^\s"'<>]+$/i.test(String(value || '')) ? String(value) : '';
const articleUrl = id => SITE + '/article.html?id=' + encodeURIComponent(id);
const response = (body, type='text/html; charset=utf-8', status=200) =>
  new Response(body, {status, headers:{'content-type':type,'cache-control':'public, max-age=60, s-maxage=300'}});
async function publishedNews(db) {
  const snap = await db.collection('news').where('published', '==', true).limit(60).get();
  const rows = snap.docs.map(doc => ({id:doc.id, ...doc.data()}));
  rows.sort((a,b) => (dateOf(b.createdAt)?.getTime() || 0) - (dateOf(a.createdAt)?.getTime() || 0));
  return rows;
}
function card(n) {
  const title = esc(n.title || 'మహబూబాబాద్ వార్త');
  const content = esc(plain(n.content).slice(0, 320));
  const category = esc(n.category || 'జిల్లా వార్తలు');
  const place = esc(n.location || 'మహబూబాబాద్');
  const img = imageUrl(n.imageUrl) || imageUrl(n.imageData);
  return '<article class="story news-card">' +
    (img ? '<div class="story-image" role="img" aria-label="' + title + '" style="background-image:url(&quot;' + esc(img) + '&quot;);background-size:cover;background-position:center"></div>' : '<div class="story-image" role="img" aria-label="' + title + '"></div>') +
    '<div class="story-content"><span class="tag">' + category + '</span><h3>' + title + '</h3>' +
    '<p>' + content + '</p><div class="meta">' + esc(dateText(n.createdAt)) + ' • ' + place + '</div>' +
    '<a class="text-link" href="' + articleUrl(n.id) + '">పూర్తి వార్త చదవండి →</a></div></article>';
}
async function homePage(db) {
  const rows = await publishedNews(db);
  const htmlResponse = await fetch(SITE + '/index.html', {headers:{'accept':'text/html'}});
  if (!htmlResponse.ok) throw new Error('Could not load the homepage template');
  let html = await htmlResponse.text();
  const list = rows.slice(0, 20).map(card).join('') ||
    '<div class="empty-state"><strong>ఇంకా వార్తలు ప్రచురించలేదు</strong><p>మా సంపాదకీయ బృందం పరిశీలించి ఆమోదించిన కథనాలు ఇక్కడ కనిపిస్తాయి.</p></div>';
  html = html.replace('<div class="feed-loading">వార్తలను లోడ్ చేస్తున్నాం…</div>', list);
  const featured = rows.slice(0, 3).map(n =>
    '<article class="mini-card news-card"><div><span class="tag">' + esc(n.category || 'జిల్లా వార్తలు') +
    '</span><h3>' + esc(n.title || '') + '</h3><p>' + esc(plain(n.content).slice(0,150)) +
    '</p><a class="text-link" href="' + articleUrl(n.id) + '">పూర్తి వార్త →</a></div></article>'
  ).join('');
  html = html.replace('<div class="feed-loading">ముఖ్య వార్తలు లోడ్ అవుతున్నాయి…</div>', featured);
  if (rows[0]) {
    const lead = rows[0];
    html = html.replace('<h2>తాజా వార్తలు లోడ్ అవుతున్నాయి…</h2>', '<h2>' + esc(lead.title || '') + '</h2>');
    html = html.replace('<p>మహబూబాబాద్ జిల్లా తాజా వార్తలను ఇక్కడ చదవండి.</p>', '<p>' + esc(plain(lead.content).slice(0,260)) + '</p>');
    html = html.replace('href="#">పూర్తి వార్త చదవండి', 'href="' + articleUrl(lead.id) + '">పూర్తి వార్త చదవండి');
    const img = imageUrl(lead.imageUrl);
    if (img) html = html.replace('class="image-placeholder hero-image" role="img" aria-label="మహబూబాబాద్ జిల్లా వార్త"', 'class="image-placeholder hero-image" role="img" aria-label="' + esc(lead.title) + '" style="background-image:url(&quot;' + esc(img) + '&quot;);background-size:cover;background-position:center"');
  }
  html = html.replace('</head>', '<meta name="news-count" content="' + rows.length + '"></head>');
  return response(html);
}
async function articleData(db, id) {
  if (!/^[A-Za-z0-9_-]{5,150}$/.test(id || '')) return response(JSON.stringify({error:'Invalid article ID'}), 'application/json; charset=utf-8', 400);
  const doc = await db.collection('news').doc(id).get();
  if (!doc.exists || doc.data()?.published !== true) return response(JSON.stringify({error:'Published article not found'}), 'application/json; charset=utf-8', 404);
  const n = doc.data();
  const created = dateOf(n.createdAt);
  return response(JSON.stringify({
    id, title:String(n.title || 'CitySpot News'), content:String(n.content || ''),
    category:String(n.category || 'జిల్లా వార్తలు'), location:String(n.location || 'మహబూబాబాద్'),
    imageUrl:imageUrl(n.imageUrl) || imageUrl(n.imageData), views:Math.max(0, Number(n.views) || 0),
    createdAt:created ? {seconds:Math.floor(created.getTime()/1000)} : null
  }), 'application/json; charset=utf-8');
}
async function articlePage(db, id) {
  if (!/^[A-Za-z0-9_-]{5,150}$/.test(id || '')) return response('వార్త లింక్ సరైనది కాదు.', 'text/plain; charset=utf-8', 400);
  const doc = await db.collection('news').doc(id).get();
  if (!doc.exists || doc.data()?.published !== true) return response('ఈ వార్త అందుబాటులో లేదు.', 'text/plain; charset=utf-8', 404);
  const n = {id, ...doc.data()};
  const title = plain(n.title || 'ManaMahabubabad వార్త');
  const body = plain(n.content);
  const canonical = articleUrl(id);
  const img = imageUrl(n.imageUrl);
  const template = await fetch(SITE + '/article.html');
  if (!template.ok) throw new Error('Could not load the article template');
  let html = await template.text();
  html = html.replace('<title>వార్త | ManaMahabubabad</title>', '<title>' + esc(title) + ' | ManaMahabubabad</title>');
  html = html.replace('content="ManaMahabubabad — మహబూబాబాద్ జిల్లా వార్తలు."', 'content="' + esc(body.slice(0,155) || title) + '"');
  html = html.replace('content="ManaMahabubabad వార్త"', 'content="' + esc(title) + '"');
  html = html.replace('content="మహబూబాబాద్ జిల్లా తాజా వార్తలు."', 'content="' + esc(body.slice(0,155) || title) + '"');
  html = html.replace('href="https://mahabubabad.netlify.app/article.html"', 'href="' + canonical + '"');
  html = html.replace('<h1 id="articleTitle"></h1>', '<h1 id="articleTitle">' + esc(title) + '</h1>');
  html = html.replace('<span id="articleCategory" class="tag"></span>', '<span id="articleCategory" class="tag">' + esc(n.category || 'మహబూబాబాద్') + '</span>');
  html = html.replace('<div id="articleMeta" class="meta"></div>', '<div id="articleMeta" class="meta">' + esc(dateText(n.createdAt)) + ' • ' + esc(n.location || 'మహబూబాబాద్') + '</div>');
  html = html.replace('<div id="articleContent" class="article-detail-content"></div>', '<div id="articleContent" class="article-detail-content">' + esc(body) + '</div>');
  html = html.replace('<div id="articleState" class="article-state">వార్తను లోడ్ చేస్తున్నాం…</div>', '<div id="articleState" class="article-state" hidden></div>');
  html = html.replace('<article id="articleDetail" class="article-detail" hidden>', '<article id="articleDetail" class="article-detail">');
  if (img) html = html.replace('<img id="articleImage" class="article-detail-image" alt="" hidden>', '<img id="articleImage" class="article-detail-image" src="' + esc(img) + '" alt="' + esc(title) + '">');
  const schema = {'@context':'https://schema.org','@type':'NewsArticle',headline:title,articleBody:body,inLanguage:'te-IN',datePublished:dateOf(n.createdAt)?.toISOString(),author:{'@type':'Organization',name:'ManaMahabubabad'},publisher:{'@type':'Organization',name:'ManaMahabubabad'},mainEntityOfPage:canonical};
  if (img) schema.image = [img];
  html = html.replace('</head>', '<meta property="og:url" content="' + canonical + '"><meta property="og:image" content="' + esc(img) + '"><script type="application/ld+json">' + JSON.stringify(schema).replace(/</g,'\\u003c') + '</script></head>');
  return response(html);
}
async function sitemap(db) {
  const rows = await publishedNews(db);
  const urls = rows.map(n => '<url><loc>' + esc(articleUrl(n.id)) + '</loc>' +
    (dateOf(n.createdAt) ? '<lastmod>' + dateOf(n.createdAt).toISOString() + '</lastmod>' : '') +
    '<changefreq>weekly</changefreq><priority>0.8</priority></url>').join('');
  const base = ['','about.html','contact.html','editorial-policy.html','privacy-policy.html','terms.html']
    .map(path => '<url><loc>' + esc(SITE + (path ? '/' + path : '/')) + '</loc></url>').join('');
  return response('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + base + urls + '</urlset>', 'application/xml; charset=utf-8');
}
export default async request => {
  const url = new URL(request.url);
  const mode = url.searchParams.get('mode') || 'home';
  try {
    const db = getAdmin().firestore();
    if (mode === 'sitemap') return await sitemap(db);
    if (mode === 'article-data') return await articleData(db, url.searchParams.get('id') || '');
    if (mode === 'article') return await articlePage(db, url.searchParams.get('id') || '');
    return await homePage(db);
  } catch (error) {
    console.error('render-public:', error);
    // Keep the existing site usable if the Firebase Admin credential is not
    // configured or temporarily unavailable. Client-side Firebase rendering
    // remains the fallback; server-rendered SEO content requires the secret.
    if (mode === 'article-data') return response(JSON.stringify({error:'Article service is temporarily unavailable'}), 'application/json; charset=utf-8', 503);
    const fallbackPath = mode === 'article' ? '/article.html' : '/index.html';
    if (mode !== 'sitemap') {
      try {
        const fallback = await fetch(SITE + fallbackPath);
        if (fallback.ok) return response(await fallback.text());
      } catch (fallbackError) {
        console.error('render-public fallback:', fallbackError);
      }
    }
    if (mode === 'sitemap') {
      const urls = ['', 'about.html', 'contact.html', 'editorial-policy.html', 'privacy-policy.html', 'terms.html']
        .map(path => '<url><loc>' + esc(SITE + (path ? '/' + path : '/')) + '</loc></url>').join('');
      return response('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + urls + '</urlset>', 'application/xml; charset=utf-8');
    }
    return response('ManaMahabubabad is temporarily unable to load this page. Please try again shortly.', 'text/plain; charset=utf-8', 503);
  }
};
