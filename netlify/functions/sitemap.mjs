const SITE = process.env.SITE_URL || 'https://mahabubabad.netlify.app';

export default async () => {
  const paths = [
    ['', 'daily', '1.0'],
    ['/about.html', 'monthly', '0.5'],
    ['/contact.html', 'monthly', '0.5'],
    ['/editorial-policy.html', 'monthly', '0.5'],
    ['/privacy-policy.html', 'monthly', '0.5'],
    ['/terms.html', 'monthly', '0.5']
  ];
  const urls = paths.map(([path, frequency, priority]) =>
    '<url><loc>' + SITE + path + '</loc><changefreq>' + frequency +
    '</changefreq><priority>' + priority + '</priority></url>'
  ).join('');
  const xml = '<?xml version="1.0" encoding="UTF-8"?>' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + urls + '</urlset>';
  return new Response(xml, {
    status: 200,
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=300'
    }
  });
};
