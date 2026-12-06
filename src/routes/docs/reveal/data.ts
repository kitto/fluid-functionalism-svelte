// Ported from mickadesign/fluid-functionalism app/docs/reveal/demos.tsx @ 033f95e7 (the demo data)
// Tidepool, a made-up shared inbox: its landing page and the app itself.
import type { IconName } from '#lib/icon-context/index.js';

export const THREADS = [
	{
		from: 'Maya Chen',
		initials: 'MC',
		subject: 'Invoice 2041 is missing the VAT line',
		tag: 'Billing',
		time: '9:41',
		unread: true,
	},
	{
		from: 'Rafael Ortiz',
		initials: 'RO',
		subject: 'Can we move the onboarding call?',
		tag: 'Sales',
		time: '9:12',
		unread: true,
	},
	{
		from: 'Lena Park',
		initials: 'LP',
		subject: 'Card ending 4242 expires in May',
		tag: 'Billing',
		time: '8:55',
		unread: false,
	},
	{
		from: 'Ines Duarte',
		initials: 'ID',
		subject: 'Love the new export, one question',
		tag: 'Support',
		time: 'Mon',
		unread: false,
	},
	{
		from: 'Tom Becker',
		initials: 'TB',
		subject: 'SSO for the second workspace?',
		tag: 'Sales',
		time: 'Mon',
		unread: false,
	},
];

export const STATS = [
	{ label: 'Open', value: '38' },
	{ label: 'First reply', value: '42m' },
	{ label: 'Waiting', value: '5' },
];

export const NAV: { icon: IconName; label: string; count?: string }[] = [
	{ icon: 'inbox', label: 'Inbox', count: '38' },
	{ icon: 'user', label: 'Assigned to me', count: '5' },
	{ icon: 'clock', label: 'Snoozed', count: '2' },
	{ icon: 'check', label: 'Done' },
];

export const TEAMS = ['Support', 'Billing', 'Sales'];

export const FEATURES = [
	{
		title: '1 inbox',
		body: 'Support, sales, and billing in one list, sorted by who owes a reply.',
	},
	{
		title: 'Claim, then type',
		body: 'A name on the thread before the draft. Nobody answers twice.',
	},
	{
		title: 'Quiet nudges',
		body: 'A thread waiting 4 hours pings its owner once. Only its owner.',
	},
];

export const LANDING_NUMBERS = [
	{ value: '40m', label: 'First reply' },
	{ value: '3×', label: 'Threads per agent' },
	{ value: '0', label: 'Double replies' },
];

export const STEPS = [
	{
		title: 'Forward your address',
		body: 'Point support@ at Tidepool. Old threads come along.',
	},
	{
		title: 'Invite the team',
		body: 'Everyone sees the same inbox and who owns what.',
	},
	{
		title: 'Set your nudges',
		body: 'Pick how long a customer can wait before someone hears.',
	},
];

export const PLANS = [
	{
		name: 'Starter',
		note: 'For a team of up to 3',
		price: '$0',
		perks: ['1 shared inbox', 'Claims and nudges', '30 days of history'],
	},
	{
		name: 'Team',
		note: 'Per seat, per month',
		price: '$12',
		perks: ['Unlimited inboxes', 'Shared drafts', 'Reports and CSV export'],
	},
];
