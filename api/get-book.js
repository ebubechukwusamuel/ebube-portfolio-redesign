// Vercel serverless function: POST /api/get-book
// 1. Emails the free book (PDF attached) to the person who filled the form.
// 2. Emails you a copy of the lead (name, email, phone) as a backup.
// 3. Adds the lead as a row in your Google Sheet, through a Zapier webhook (BOOK_SHEET_WEBHOOK).
//
// Env vars (Vercel > Project > Settings > Environment Variables):
//   GMAIL_USER, GMAIL_APP_PASSWORD   same ones the contact form uses
//   CONTACT_TO                       optional, where lead copies go (default: GMAIL_USER)
//   BOOK_SHEET_WEBHOOK               optional, the Zapier catch hook URL that writes to the Sheet

const tls = require('node:tls');
const os = require('node:os');
const BOOK_B64 = require('./_book.js');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const clean = (s) => String(s).replace(/[\r\n]+/g, ' ').trim(); // header-injection guard
const b64 = (s) => Buffer.from(s, 'utf8').toString('base64');
const wrap = (s) => s.replace(/(.{76})/g, '$1\r\n');
const encSubject = (s) => `=?UTF-8?B?${b64(s)}?=`;
const escHtml = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const FILE_NAME = 'No Laptop Needed.pdf';

function msgId() {
  return `<${Date.now()}.${Math.random().toString(36).slice(2)}@${os.hostname() || 'localhost'}>`;
}

// Minimal SMTP client over implicit TLS (smtp.gmail.com:465). Sends a prebuilt RFC 5322 message.
function smtpSend({ host, port, user, pass, from, to, message }) {
  return new Promise((resolve, reject) => {
    const sock = tls.connect({ host, port, servername: host });
    sock.setEncoding('utf8');
    sock.setTimeout(20000, () => done(new Error('smtp_timeout')));
    let buf = '';
    let step = 0;
    let finished = false;
    const done = (err) => {
      if (finished) return;
      finished = true;
      try { sock.destroy(); } catch { /* ignore */ }
      err ? reject(err) : resolve();
    };
    const send = (line) => sock.write(line + '\r\n');
    const body = message.replace(/\r?\n/g, '\r\n').replace(/^\./gm, '..');

    const onReply = (code) => {
      const expect = [220, 250, 235, 250, 250, 354, 250, 221];
      if (code !== expect[step]) return done(new Error(`smtp_${code}`));
      step++;
      if (step === 1) send(`EHLO ${os.hostname() || 'localhost'}`);
      else if (step === 2) send('AUTH PLAIN ' + b64(`\0${user}\0${pass}`));
      else if (step === 3) send(`MAIL FROM:<${from}>`);
      else if (step === 4) send(`RCPT TO:<${to}>`);
      else if (step === 5) send('DATA');
      else if (step === 6) sock.write(body + '\r\n.\r\n');
      else if (step === 7) send('QUIT');
      else if (step === 8) done();
    };

    sock.on('data', (chunk) => {
      buf += chunk;
      let i;
      while ((i = buf.indexOf('\r\n')) !== -1) {
        const line = buf.slice(0, i);
        buf = buf.slice(i + 2);
        if (/^\d{3}( |$)/.test(line)) onReply(Number(line.slice(0, 3)));
      }
    });
    sock.on('error', done);
    sock.on('close', () => done(step >= 8 ? undefined : new Error('smtp_closed')));
  });
}

function bookMessage({ from, to, name }) {
  const first = name.split(/\s+/)[0] || 'there';
  const text =
    `Hi ${first},\r\n\r\n` +
    `Thanks for grabbing No Laptop Needed. The book is attached to this email as a PDF.\r\n\r\n` +
    `It shows you how to design, ship and automate real work from your phone, using Claude.\r\n` +
    `Open it on your phone and start with chapter 1.\r\n\r\n` +
    `If you build something with it, I would love to see it. Just reply to this email.\r\n\r\n` +
    `Ebubechukwu Samuel\r\nhttps://ebubechukwu-portfolio.vercel.app\r\n`;
  const html =
    `<div style="font-family:Inter,Arial,sans-serif;background:#000;color:#f5f5f7;padding:32px 22px">` +
    `<div style="max-width:520px;margin:0 auto">` +
    `<p style="font-size:14px;letter-spacing:.12em;text-transform:uppercase;color:#2997ff;margin:0 0 14px">Free book</p>` +
    `<h1 style="font-size:34px;line-height:1.1;margin:0 0 18px;color:#f5f5f7">No Laptop Needed.</h1>` +
    `<p style="font-size:17px;line-height:1.55;color:#d2d2d7;margin:0 0 14px">Hi ${escHtml(first)}, thanks for grabbing the book. It is attached to this email as a PDF.</p>` +
    `<p style="font-size:17px;line-height:1.55;color:#d2d2d7;margin:0 0 14px">It shows you how to design, ship and automate real work from your phone, using Claude. Open it on your phone and start with chapter 1.</p>` +
    `<p style="font-size:17px;line-height:1.55;color:#d2d2d7;margin:0 0 22px">If you build something with it, I would love to see it. Just reply to this email.</p>` +
    `<p style="font-size:16px;color:#a1a1a6;margin:0">Ebubechukwu Samuel<br><a href="https://ebubechukwu-portfolio.vercel.app" style="color:#2997ff">ebubechukwu-portfolio.vercel.app</a></p>` +
    `</div></div>`;
  const mixed = `mix_${Date.now().toString(36)}`;
  const alt = `alt_${Date.now().toString(36)}`;
  return [
    `From: "Ebubechukwu Samuel" <${from}>`,
    `To: <${to}>`,
    `Subject: ${encSubject('Your free book: No Laptop Needed')}`,
    `Date: ${new Date().toUTCString()}`,
    `Message-ID: ${msgId()}`,
    'MIME-Version: 1.0',
    `Content-Type: multipart/mixed; boundary="${mixed}"`,
    '',
    `--${mixed}`,
    `Content-Type: multipart/alternative; boundary="${alt}"`,
    '',
    `--${alt}`,
    'Content-Type: text/plain; charset=UTF-8',
    'Content-Transfer-Encoding: base64',
    '',
    wrap(b64(text)),
    `--${alt}`,
    'Content-Type: text/html; charset=UTF-8',
    'Content-Transfer-Encoding: base64',
    '',
    wrap(b64(html)),
    `--${alt}--`,
    `--${mixed}`,
    `Content-Type: application/pdf; name="${FILE_NAME}"`,
    'Content-Transfer-Encoding: base64',
    `Content-Disposition: attachment; filename="${FILE_NAME}"`,
    '',
    wrap(BOOK_B64),
    `--${mixed}--`,
  ].join('\r\n');
}

function leadMessage({ from, to, replyTo, name, email, phone }) {
  const text = `New book download\r\n\r\nName: ${name}\r\nEmail: ${email}\r\nPhone: ${phone || '(not given)'}\r\nTime: ${new Date().toISOString()}\r\n`;
  return [
    `From: "Book form" <${from}>`,
    `To: <${to}>`,
    `Reply-To: <${replyTo}>`,
    `Subject: ${encSubject(`New book lead: ${name}`)}`,
    `Date: ${new Date().toUTCString()}`,
    `Message-ID: ${msgId()}`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8',
    'Content-Transfer-Encoding: base64',
    '',
    wrap(b64(text)),
  ].join('\r\n');
}

async function addToSheet(lead) {
  const url = process.env.BOOK_SHEET_WEBHOOK;
  if (!url) return;
  const r = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(lead),
    signal: AbortSignal.timeout(8000),
  });
  if (!r.ok) throw new Error(`sheet_${r.status}`);
}

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'method_not_allowed' });
  }

  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = {}; } }
  body = body || {};

  // Honeypot: bots fill the hidden field. Pretend success and drop it.
  if (body.website) return res.status(200).json({ ok: true });

  const name = clean(String(body.name || '').slice(0, 120));
  const email = clean(String(body.email || '').slice(0, 160));
  const phone = clean(String(body.phone || '').replace(/[^\d+()\-\s.]/g, '').slice(0, 30));
  if (!name || !EMAIL_RE.test(email)) return res.status(400).json({ error: 'invalid_input' });

  const user = process.env.GMAIL_USER;
  const pass = (process.env.GMAIL_APP_PASSWORD || '').replace(/\s+/g, '');
  if (!user || !pass) return res.status(503).json({ error: 'not_configured' });

  const smtp = { host: process.env.SMTP_HOST || 'smtp.gmail.com', port: Number(process.env.SMTP_PORT || 465), user, pass, from: user };
  const owner = clean(process.env.CONTACT_TO || user);

  // Backups first, in parallel with the book email. A failure there never blocks the reader.
  const side = Promise.allSettled([
    smtpSend({ ...smtp, to: owner, message: leadMessage({ from: user, to: owner, replyTo: email, name, email, phone }) }),
    addToSheet({ date: new Date().toISOString(), name, email, phone, source: 'book-page' }),
  ]);

  try {
    await smtpSend({ ...smtp, to: email, message: bookMessage({ from: user, to: email, name }) });
  } catch {
    await side;
    return res.status(502).json({ error: 'send_failed' });
  }
  await side;
  return res.status(200).json({ ok: true });
};
