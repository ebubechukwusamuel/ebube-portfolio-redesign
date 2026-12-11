// Static site generator. No dependencies. Run: node build.mjs
import fs from 'node:fs';
import crypto from 'node:crypto';
import { SITE, PROJECTS, FILTERS, TESTIMONIALS, ABOUT, EXPERIENCE, FAQS, CERTS, GROUPS } from './data.mjs';

const hash = (f) => crypto.createHash('md5').update(fs.readFileSync(f)).digest('hex').slice(0, 8);
const V = { css: hash('assets/css/style.css'), js: hash('assets/js/main.js') };
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const MAIL = `mailto:${SITE.email}`;
const NAV = [['Home', 'index.html'], ['About', 'about.html'], ['Work', 'work.html'], ['Experience', 'experience.html'], ['Certifications', 'certifications.html']];
const ROLES = ['AI Product Builder', 'Brand Designer', 'Product Designer', 'Front-End Developer'];
const out = (url, label, cls) => `<a class="${cls || ''}" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${label}</a>`;
const btn = (href, label, kind = 'solid') => `<a class="btn btn-${kind}" href="${href}">${label}</a>`;

function layout(file, title, desc, body, active) {
  const links = NAV.map(([l, h], i) => `<a href="${h}" style="--i:${i}"${active === h ? ' aria-current="page"' : ''}>${l}</a>`).join('');
  const social = SITE.social.map((s) => out(s.url, s.label)).join('');
  fs.writeFileSync(file, `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta name="theme-color" content="#141414">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${SITE.url}/assets/og-image.jpg">
<link rel="icon" href="favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,600;12..96,700&family=Instrument+Sans:wght@400;500;600&display=swap" rel="stylesheet">
<link rel="stylesheet" href="assets/css/style.css?v=${V.css}">
<script>document.documentElement.classList.add('js')</script>
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="nav"><div class="wrap nav-in">
<a class="logo" href="index.html">${esc(SITE.short)}</a>
<nav class="menu" id="menu" aria-label="Main">${links}<a class="btn btn-solid menu-cta" href="contact.html" style="--i:5">Contact me</a></nav>
<a class="btn btn-solid nav-cta" href="contact.html">Contact me</a>
<button class="burger" type="button" aria-label="Open menu" aria-expanded="false" aria-controls="menu"><span></span><span></span></button>
</div></header>
<main id="main">
${body}
</main>
<footer class="foot dark"><div class="wrap">
<div class="foot-grid">
<div><a class="logo" href="index.html">${esc(SITE.short)}</a><p>Product, brand and AI-built experiences for teams that want work that looks right and works.</p></div>
<div><h2>Explore</h2>${NAV.map(([l, h]) => `<a href="${h}">${l}</a>`).join('')}<a href="contact.html">Contact</a></div>
<div><h2>Reach out</h2>${social}</div>
<div><h2>Start</h2><a href="${MAIL}">Send an email</a></div>
</div>
<p class="legal">© ${new Date().getFullYear()} ${esc(SITE.name)}. All rights reserved.</p>
</div></footer>
<script src="assets/js/main.js?v=${V.js}"></script>
</body>
</html>
`);
}

const section = (cls, title, lead, inner, id) => `<section class="sec ${cls}"${id ? ` id="${id}"` : ''}><div class="wrap">
<div class="head" data-reveal><h2>${title}</h2>${lead ? `<p>${lead}</p>` : ''}</div>
${inner}</div></section>`;
const pageHead = (title, lead) => `<section class="page-head dark"><div class="wrap"><h1>${title}</h1><p>${lead}</p></div></section>`;
const more = (href, label) => `<p class="more">${btn(href, label, 'line')}</p>`;

function cover(p) {
  if (p.slug === 'confluo') return '<span class="cover cover-type"><b>Confluo</b><small>Mail, calendar, tasks and chat</small></span>';
  const src = `assets/projects/${p.cover || p.slug + '.jpg'}`;
  const phone = p.coverOrientation === 'portrait' || p.slug === 'smart-pocket';
  return `<span class="cover${phone ? ' cover-phone' : ''}"><img src="${src}" alt="" loading="lazy"></span>`;
}
const card = (p) => `<a class="card" href="work-${p.slug}.html" data-tags="${p.filters.join(' ')}" data-reveal>
${cover(p)}<span class="card-body"><span class="tag">${esc(p.category)}</span><strong>${esc(p.title)}</strong><span>${esc(p.summary)}</span><span class="go">View project</span></span></a>`;

const certList = (list) => `<ul class="certs">${list.map((c) => `<li data-reveal><span><strong>${esc(c.name)}</strong>${esc(c.by)}</span><time>${c.when}</time></li>`).join('')}</ul>`;
const skillRow = `${['Product design', 'UI/UX', 'Brand identity', 'AI-assisted development', 'React and Next.js', 'React Native', 'Automation', 'Presentation design'].map((s) => `<li>${s}</li>`).join('')}`;
const ORGS = ['Yinaga', 'Chapman', 'Enibo Albert Charity Foundation', 'BNM Brand House', 'Treasure Life Family Church', 'LinkedIn Local Nigeria'];
const orgCards = ORGS.map((n) => EXPERIENCE.find((e) => e.org === n)).map((e) => `<li data-reveal><strong>${esc(e.org)}</strong><span>${esc(e.role)}</span><time>${e.period}</time></li>`).join('');
const groups = `<div class="groups">${GROUPS.map(([t, items]) => `<div data-reveal><h3>${t}</h3><ul>${items.map((i) => `<li>${i}</li>`).join('')}</ul></div>`).join('')}</div>`;
const quotes = `<div class="rail" tabindex="0" aria-label="Testimonials">${TESTIMONIALS.map((t) => `<figure><blockquote>${esc(t.quote)}</blockquote><figcaption>${fs.existsSync(`assets/people/${t.id}.jpg`) ? `<img src="assets/people/${t.id}.jpg" alt="" loading="lazy">` : `<i class="initial" aria-hidden="true">${esc(t.name.replace(/^Mr\. /, "")[0])}</i>`}<span><strong>${esc(t.name)}</strong>${esc(t.role)}</span></figcaption></figure>`).join('')}</div>
<div class="rail-btns"><button type="button" data-rail="-1" aria-label="Previous testimonial">←</button><button type="button" data-rail="1" aria-label="Next testimonial">→</button></div>`;

const form = `<form class="form" action="/api/contact" method="post" novalidate>
<label>Name<input name="name" autocomplete="name" required></label>
<label>Email<input name="email" type="email" autocomplete="email" required></label>
<label class="full">Phone (optional)<input name="phone" type="tel" autocomplete="tel"></label>
<label class="full">Message<textarea name="message" rows="5" required minlength="5"></textarea></label>
<input class="hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
<button class="btn btn-solid" type="submit">Send message</button>
<p class="status" role="status" data-email="${SITE.email}"></p>
</form>`;
const connect = section('dark connect', 'Let’s connect', 'Have a project in mind, a role to fill, or just want to say hello? Send me a message.',
  `<div class="connect-grid"><div data-reveal><p class="big-mail"><a href="${MAIL}">${SITE.email.replace('@', '<wbr>@')}</a></p>${btn(MAIL, 'Send an email', 'line')}</div>${form}</div>`, 'contact');

/* Home */
layout('index.html', `${SITE.name} | ${SITE.title}`, SITE.description, `
<section class="hero dark"><div class="wrap hero-in">
<div class="hero-text">
<h1>I’m Ebubechukwu Samuel.</h1>
<ul class="roles">${ROLES.map((r) => `<li>${r}</li>`).join('')}</ul>
<p class="lead">I work where artificial intelligence, product design and brand meet, turning ideas into products people can use.</p>
<p class="actions">${btn('contact.html', 'Contact me')}${btn('work.html', 'See my work', 'line')}</p>
</div>
<figure class="portrait"><img src="assets/profile.jpg" alt="Ebubechukwu Samuel" width="1000" height="987"></figure>
</div></section>
<div class="ticker" aria-label="Skills"><div class="ticker-track"><ul>${skillRow}</ul><ul aria-hidden="true">${skillRow}</ul></div></div>
${section('', 'About me', '', `<div class="split"><div data-reveal>${ABOUT.bio.map((p) => `<p>${esc(p)}</p>`).join('')}${btn('about.html', 'More about me', 'line')}</div>
<div><h3>My certifications</h3>${certList(CERTS.slice(0, 4))}${more('certifications.html', 'View all certifications')}</div></div>`, 'about')}
${section('tint', 'Where I’ve worked', 'Some of the organisations and teams I have designed for.', `<ul class="orgs">${orgCards}</ul>${more('experience.html', 'View all experience')}`)}
${section('', 'What I do', 'I combine design, product thinking and AI-assisted building to take an idea to a working product.', groups)}
${section('tint', 'Selected work', 'Products and brands I have designed and built.', `<div class="cards">${PROJECTS.filter((p) => ['confluo', 'nuvora', 'kredo'].includes(p.slug)).map(card).join('')}</div>${more('work.html', 'View all projects')}`, 'work')}
${section('', 'What people say', 'Words from people I have worked with.', quotes)}
${connect}`, 'index.html');

/* About */
const proof = Array.from({ length: 20 }, (_, i) => `<li><img src="assets/proof/p${String(i + 1).padStart(2, '0')}.jpg" alt="" loading="lazy"></li>`).join('');
layout('about.html', `About | ${SITE.name}`, ABOUT.bio[0], `
${pageHead('About me', 'Designer, product builder and Automotive Engineering student in Kano.')}
${section('', 'My story', '', `<div class="split"><div data-reveal>${ABOUT.bio.map((p) => `<p>${esc(p)}</p>`).join('')}</div><figure class="portrait light" data-reveal><img src="assets/profile.jpg" alt="Ebubechukwu Samuel"></figure></div>`)}
<div class="ticker photos" aria-label="Photos of Ebubechukwu"><div class="ticker-track"><ul>${proof}</ul><ul aria-hidden="true">${proof}</ul></div></div>
${section('tint', 'Skills', '', groups)}
${section('', 'Education', '', `<ul class="certs">${ABOUT.education.map(([a, b]) => `<li><span><strong>${esc(a)}</strong>${esc(b)}</span></li>`).join('')}<li><span><strong>Languages</strong>${ABOUT.languages}</span></li><li><span><strong>Interests</strong>${ABOUT.interests}</span></li></ul>`)}
${section('tint', 'Questions', '', `<div class="faqs">${FAQS.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</div>`)}
${connect}`, 'about.html');

/* Work */
layout('work.html', `Work | ${SITE.name}`, 'Product, brand and automation projects by Ebubechukwu Samuel.', `
${pageHead('Work', 'Product design, brand identity and the tools I have built.')}
${section('', 'All projects', '', `<div class="filters" role="group" aria-label="Filter projects">${FILTERS.map((f, i) => `<button type="button" data-filter="${f.key}" aria-pressed="${!i}">${f.label}</button>`).join('')}</div><div class="cards">${PROJECTS.map(card).join('')}</div>`)}
${connect}`, 'work.html');

PROJECTS.forEach((p, i) => {
  const next = PROJECTS[(i + 1) % PROJECTS.length];
  const block = (t, v) => (v ? `<div data-reveal><h2>${t}</h2><p>${esc(v)}</p></div>` : '');
  const list = (t, v) => (v?.length ? `<div data-reveal><h2>${t}</h2><ul class="dots">${v.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>` : '');
  const shots = (p.screens || []).map((s) => `<figure data-reveal class="${s.orientation === 'landscape' ? 'wide' : ''}"><button type="button" class="zoom" aria-label="Enlarge ${esc(s.title)}"><img src="assets/projects/${s.src}" alt="${esc(s.alt)}" loading="lazy"></button><figcaption>${esc(s.title)}</figcaption></figure>`).join('');
  layout(`work-${p.slug}.html`, `${p.title} | ${SITE.name}`, p.summary, `
<section class="page-head dark"><div class="wrap"><p><a href="work.html">Back to all work</a></p><h1>${esc(p.title)}</h1><p>${esc(p.summary)}</p>
<p class="actions">${(p.links || []).map((l, n) => out(l.url, esc(l.label), `btn ${n ? 'btn-line' : 'btn-solid'}`)).join('')}</p></div></section>
<section class="sec"><div class="wrap"><div class="hero-cover">${cover(p)}</div>
<div class="story">${block('Overview', p.overview)}${block('The challenge', p.challenge)}${block('My approach', p.approach)}${list('Design decisions', p.decisions)}${list('What it does', p.features)}${block('What I would do next', p.nextSteps)}${block('Scope', p.scopeNote)}${block('Note', p.caseNote)}${list('Tools and skills', p.tags)}</div>
${shots ? `<div class="shots">${shots}</div>` : ''}
<a class="next" href="work-${next.slug}.html"><span>Next project</span><strong>${esc(next.title)}</strong></a></div></section>`, 'work.html');
});

/* Experience, certifications, contact, 404 */
layout('experience.html', `Experience | ${SITE.name}`, 'Design roles and projects.', `
${pageHead('Experience', 'Five years of design work across agencies, charities, communities and independent projects.')}
${section('', 'Roles', '', `<ol class="jobs">${EXPERIENCE.map((e) => `<li data-reveal><time>${e.period}</time><div><h3>${esc(e.org)}</h3><p class="role">${esc(e.role)}</p><ul class="dots">${e.points.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>${e.link ? out(e.link.url, e.link.label, 'text-link') : ''}</div></li>`).join('')}</ol>`)}
${connect}`, 'experience.html');

layout('certifications.html', `Certifications | ${SITE.name}`, 'Certifications and recognition.', `
${pageHead('Certifications', 'Courses I have completed and recognition I have received.')}
${section('', 'Certifications and recognition', '', certList(CERTS))}
${connect}`, 'certifications.html');

layout('contact.html', `Contact | ${SITE.name}`, 'Send Ebubechukwu a message.', `
${pageHead('Contact', 'I am open to remote roles and design projects.')}
${connect}`, 'contact.html');

layout('404.html', `Page not found | ${SITE.name}`, 'Page not found.', pageHead('Page not found', '<a href="index.html">Go back to the home page</a>.'), '');
// A 404 can be served from any depth, so its relative links need a root base.
fs.writeFileSync('404.html', fs.readFileSync('404.html', 'utf8').replace('<meta charset="utf-8">', '<meta charset="utf-8">\n<base href="/">'));

const files = fs.readdirSync('.').filter((f) => f.endsWith('.html'));
for (const f of files) if (/[–—]/.test(fs.readFileSync(f, 'utf8'))) throw new Error('Dash found in ' + f);
fs.writeFileSync('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${files.filter((f) => f !== '404.html').map((f) => `<url><loc>${SITE.url}/${f === 'index.html' ? '' : f.replace('.html', '')}</loc></url>`).join('\n')}\n</urlset>\n`);
console.log('Built', files.length, 'pages');
