// Ported from mickadesign/fluid-functionalism app/robots.ts @ d26eb157
// Svelte: src/routes/robots.txt/+server.ts serves this, prerendered, as the file Next's
// MetadataRoute.Robots renders, in the same order (rules, Host, Sitemap), on this port's domain.
// The site runs on Cloudflare, so its bot rules stand in for Vercel Firewall below; there is no
// /llms.txt yet.
import { SITE } from '#lib/docs/install-brief.js';

const SITE_URL = SITE;

// Training and bulk-scraping crawlers. Well-behaved bots honor this; abusive
// ones won't, so Vercel Firewall is the real enforcement.
// Agents fetching a page because a person asked (ChatGPT-User, Claude-User,
// Perplexity-User) and AI search indexes (OAI-SearchBot, Claude-SearchBot,
// PerplexityBot) stay allowed: they are how people find and use the docs,
// and /llms.txt exists for them.
const BLOCKED_BOTS = [
	'GPTBot',
	'ClaudeBot',
	'Claude-Web',
	'anthropic-ai',
	'CCBot',
	'Google-Extended',
	'Bytespider',
	'Amazonbot',
	'Applebot-Extended',
	'Diffbot',
	'ImagesiftBot',
	'Omgilibot',
	'FacebookBot',
	'meta-externalagent',
];

export function robots(): string {
	const rules = [
		{ userAgent: '*', allow: '/' },
		...BLOCKED_BOTS.map((userAgent) => ({ userAgent, disallow: '/' })),
	];
	const lines: string[] = [];
	for (const rule of rules) {
		lines.push(`User-Agent: ${rule.userAgent}`);
		if ('allow' in rule) lines.push(`Allow: ${rule.allow}`);
		if ('disallow' in rule) lines.push(`Disallow: ${rule.disallow}`);
		lines.push('');
	}
	lines.push(`Host: ${SITE_URL}`, `Sitemap: ${SITE_URL}/sitemap.xml`, '');
	return lines.join('\n');
}
