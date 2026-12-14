// Ported from mickadesign/fluid-functionalism app/docs/data-table/capability-demos.tsx @ d26eb157 (the demos' data)
// Ported from mickadesign/fluid-functionalism app/docs/data-table/demo-data.tsx @ d26eb157 (Payment, PAYMENTS)
// Svelte: each demo is its own component beside this file; the data they share lives here.
import type { TableState } from '#lib/components/ui/data-table/index.js';
import type { BadgeColor } from '#lib/components/ui/badge/index.js';

export type Payment = {
	id: string;
	status: 'pending' | 'processing' | 'success' | 'failed';
	email: string;
	amount: number;
};

export const PAYMENTS: Payment[] = [
	{ id: 'm5gr84i9', status: 'success', email: 'ken99@example.com', amount: 316 },
	{ id: '3u1reuv4', status: 'success', email: 'abe45@example.com', amount: 242 },
	{ id: 'derv1ws0', status: 'processing', email: 'monserrat44@example.com', amount: 837 },
	{ id: '5kma53ae', status: 'success', email: 'silas22@example.com', amount: 874 },
	{ id: 'bhqecj4p', status: 'failed', email: 'carmella@example.com', amount: 721 },
	{ id: 'p0r8xk2d', status: 'pending', email: 'nadia.r@example.com', amount: 129 },
	{ id: 'w7t2lq9z', status: 'success', email: 'omar.f@example.com', amount: 560 },
	{ id: 'c4n6vb1y', status: 'processing', email: 'lea.m@example.com', amount: 98 },
	{ id: 'h2j8sd5k', status: 'failed', email: 'theo@example.com', amount: 415 },
	{ id: 'q9z3mf7w', status: 'success', email: 'ines.b@example.com', amount: 1290 },
	{ id: 'x1c5gt8r', status: 'pending', email: 'yuki@example.com', amount: 64 },
	{ id: 'k6v2pn4e', status: 'success', email: 'arjun.k@example.com', amount: 705 },
];

export const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

// ── Selection and actions: a team ────────────────────────

export type Role = 'Owner' | 'Admin' | 'Editor' | 'Viewer';
export type Member = {
	id: string;
	name: string;
	email: string;
	role: Role;
	status: 'Active' | 'Invited' | 'Suspended';
	lastActive: string;
};

export const MEMBERS: Member[] = [
	{
		id: '1',
		name: 'Ada Brooks',
		email: 'ada@acme.co',
		role: 'Owner',
		status: 'Active',
		lastActive: '2026-11-08',
	},
	{
		id: '2',
		name: 'Kenji Mori',
		email: 'kenji@acme.co',
		role: 'Admin',
		status: 'Active',
		lastActive: '2026-11-07',
	},
	{
		id: '3',
		name: 'Lena Fischer',
		email: 'lena@acme.co',
		role: 'Editor',
		status: 'Active',
		lastActive: '2026-11-08',
	},
	{
		id: '4',
		name: 'Omar Haddad',
		email: 'omar@acme.co',
		role: 'Editor',
		status: 'Invited',
		lastActive: '2026-10-30',
	},
	{
		id: '5',
		name: 'Priya Nair',
		email: 'priya@acme.co',
		role: 'Viewer',
		status: 'Active',
		lastActive: '2026-11-05',
	},
	{
		id: '6',
		name: 'Tomás Ruiz',
		email: 'tomas@acme.co',
		role: 'Editor',
		status: 'Suspended',
		lastActive: '2026-09-14',
	},
	{
		id: '7',
		name: 'Mia Laurent',
		email: 'mia@acme.co',
		role: 'Viewer',
		status: 'Active',
		lastActive: '2026-11-02',
	},
	{
		id: '8',
		name: 'Sam Okafor',
		email: 'sam@acme.co',
		role: 'Admin',
		status: 'Active',
		lastActive: '2026-11-06',
	},
	{
		id: '9',
		name: 'Yara Haddad',
		email: 'yara@acme.co',
		role: 'Viewer',
		status: 'Invited',
		lastActive: '2026-10-28',
	},
	{
		id: '10',
		name: 'Felix Berg',
		email: 'felix@acme.co',
		role: 'Editor',
		status: 'Active',
		lastActive: '2026-11-01',
	},
	{
		id: '11',
		name: 'Ines Costa',
		email: 'ines@acme.co',
		role: 'Viewer',
		status: 'Active',
		lastActive: '2026-10-25',
	},
	{
		id: '12',
		name: 'Leo Varga',
		email: 'leo@acme.co',
		role: 'Editor',
		status: 'Active',
		lastActive: '2026-11-04',
	},
];

/** A column's badge colors as filter options, so the filter shows the dots. */
export const badgeOptions = (colors: Record<string, BadgeColor>) =>
	Object.entries(colors).map(([value, color]) => ({ value, color }));

export const ROLE_COLOR = {
	Owner: 'purple',
	Admin: 'blue',
	Editor: 'green',
	Viewer: 'gray',
} as const;
export const STATUS_COLOR = { Active: 'green', Invited: 'amber', Suspended: 'red' } as const;

/** "Nov 8" from "2026-11-08", by hand: an ISO day read as a local Date can
 *  land on the day before and break hydration. */
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const shortDay = (iso: string) => {
	const [, m, d] = iso.split('-').map(Number);
	return `${MONTHS[m - 1]} ${d}`;
};

// ── Editable cells: a project's tasks ────────────────────

export type Task = {
	id: string;
	title: string;
	status: string;
	estimate: number;
	due: string;
	labels: string[];
	link: string;
};

export const TASKS: Task[] = [
	{
		id: 't1',
		title: 'Draft the onboarding checklist',
		status: 'In progress',
		estimate: 3,
		due: '2026-11-12',
		labels: ['Docs'],
		link: 'acme.co/specs/onboarding',
	},
	{
		id: 't2',
		title: 'Fix the date picker on Safari',
		status: 'Todo',
		estimate: 2,
		due: '2026-11-10',
		labels: ['Bug', 'Web'],
		link: 'acme.co/issues/412',
	},
	{
		id: 't3',
		title: 'Ship dark mode for the billing page and the invoices it lists',
		status: 'Review',
		estimate: 5,
		due: '2026-11-14',
		labels: ['Design'],
		link: 'acme.co/specs/billing-dark',
	},
	{
		id: 't4',
		title: 'Interview 5 customers about exports',
		status: 'Todo',
		estimate: 8,
		due: '2026-11-21',
		labels: ['Research'],
		link: 'acme.co/research/exports',
	},
	{
		id: 't5',
		title: 'Rename workspaces to teams',
		status: 'Done',
		estimate: 1,
		due: '2026-11-03',
		labels: ['Web'],
		link: 'acme.co/issues/398',
	},
	{
		id: 't6',
		title: 'Rate-limit the public API',
		status: 'In progress',
		estimate: 5,
		due: '2026-11-18',
		labels: ['API'],
		link: 'acme.co/issues/405',
	},
];

export const STATUS_OPTIONS = [
	{ value: 'Todo', color: 'gray' },
	{ value: 'In progress', color: 'blue' },
	{ value: 'Review', color: 'amber' },
	{ value: 'Done', color: 'green' },
] as const;
export const TASK_STATUS_COLOR = Object.fromEntries(
	STATUS_OPTIONS.map((o) => [o.value, o.color]),
) as Record<string, (typeof STATUS_OPTIONS)[number]['color']>;

/** What the scripted edit renames the first task to, before naming it back. */
export const TASK_RENAMED = 'Draft the onboarding guide';

// ── Sub-rows: folders and files ──────────────────────────

export type FileRow = {
	id: string;
	name: string;
	kind: string;
	size: number;
	modified: string;
	children?: FileRow[];
};

export const FILES: FileRow[] = [
	{
		id: 'brand',
		name: 'Brand',
		kind: 'Folder',
		size: 0,
		modified: '2026-11-06',
		children: [
			{ id: 'brand/logo', name: 'logo.svg', kind: 'SVG', size: 12, modified: '2026-10-02' },
			{
				id: 'brand/guide',
				name: 'guidelines.pdf',
				kind: 'PDF',
				size: 4300,
				modified: '2026-11-06',
			},
			{
				id: 'brand/type',
				name: 'Type',
				kind: 'Folder',
				size: 0,
				modified: '2026-09-18',
				children: [
					{
						id: 'brand/type/inter',
						name: 'Inter.var.woff2',
						kind: 'Font',
						size: 336,
						modified: '2026-09-18',
					},
					{
						id: 'brand/type/mono',
						name: 'Mono.woff2',
						kind: 'Font',
						size: 98,
						modified: '2026-09-18',
					},
				],
			},
		],
	},
	{
		id: 'product',
		name: 'Product',
		kind: 'Folder',
		size: 0,
		modified: '2026-11-08',
		children: [
			{
				id: 'product/roadmap',
				name: 'roadmap.md',
				kind: 'Markdown',
				size: 18,
				modified: '2026-11-08',
			},
			{
				id: 'product/research',
				name: 'interviews.csv',
				kind: 'CSV',
				size: 640,
				modified: '2026-11-01',
			},
		],
	},
	{ id: 'readme', name: 'README.md', kind: 'Markdown', size: 6, modified: '2026-08-21' },
	{ id: 'deck', name: 'pitch.key', kind: 'Keynote', size: 52800, modified: '2026-10-12' },
];

/** A folder's size is the sum of what it holds. */
export const totalSize = (row: FileRow): number =>
	row.children ? row.children.reduce((sum, child) => sum + totalSize(child), 0) : row.size;

export const formatSize = (kb: number) =>
	kb >= 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${kb} KB`;

// ── Wrapped text: a changelog ────────────────────────────

export type Entry = {
	id: string;
	kind: 'New' | 'Updated' | 'Fixed';
	title: string;
	date: string;
	summary: string;
};

export const ENTRIES: Entry[] = [
	{
		id: 'e1',
		kind: 'New',
		title: 'Data tables',
		date: '2026-11-08',
		summary:
			'Sort, search, resize and reorder columns, select rows with spreadsheet keys, edit cells in place, and open rows into their sub-rows.',
	},
	{
		id: 'e2',
		kind: 'Updated',
		title: 'Breadcrumb menus',
		date: '2026-11-07',
		summary:
			'Collapsed crumbs open on hover as well as on click, and the menu keeps focus where it was.',
	},
	{
		id: 'e3',
		kind: 'Fixed',
		title: 'Calendar in Safari',
		date: '2026-11-04',
		summary:
			'A range picked across two months no longer jumps back to the first month when the second click lands.',
	},
	{
		id: 'e4',
		kind: 'New',
		title: 'Field and text inputs',
		date: '2026-11-04',
		summary:
			'Labels, help text and errors compose into one accessible field, around an input that mirrors the Select trigger.',
	},
	{
		id: 'e5',
		kind: 'Updated',
		title: 'Sharp corners',
		date: '2026-11-02',
		summary: 'A third shape setting, 1px corners on every surface, joins rounded and pill.',
	},
];

export const KIND_COLOR = { New: 'blue', Updated: 'amber', Fixed: 'red' } as const;

/** How far the scripted resize drags Summary's edge, in px. */
export const SUMMARY_DRAG = 48;

// ── Saved views: the table's state, named ─────────────────

export type View = {
	id: number;
	name: string;
	state: Pick<TableState, 'columnFilters' | 'sorting' | 'columnVisibility' | 'globalFilter'>;
};

// The table as it starts: the first tab, which stays put.
export const EVERYONE: View['state'] = {
	columnFilters: [],
	sorting: [],
	columnVisibility: {},
	globalFilter: '',
};

/** A view's state as one string, to tell two apart: only the hidden
 *  columns count (an empty visibility and one listing every column as
 *  shown are the same view), and an unset search is an empty one. */
export const viewKey = (state: View['state']) =>
	JSON.stringify([
		state.columnFilters,
		state.sorting,
		Object.keys(state.columnVisibility ?? {})
			.filter((id) => state.columnVisibility[id] === false)
			.sort(),
		state.globalFilter ?? '',
	]);

export const VIEWS: View[] = [
	{
		id: 1,
		name: 'Pending invites',
		state: {
			columnFilters: [{ id: 'status', value: { kind: 'options', values: ['Invited'] } }],
			sorting: [{ id: 'lastActive', desc: true }],
			columnVisibility: {},
			globalFilter: '',
		},
	},
	{
		id: 2,
		name: 'Admins',
		state: {
			columnFilters: [{ id: 'role', value: { kind: 'options', values: ['Owner', 'Admin'] } }],
			sorting: [{ id: 'name', desc: false }],
			columnVisibility: {},
			globalFilter: '',
		},
	},
	{
		id: 3,
		name: 'Recently active',
		state: {
			columnFilters: [{ id: 'status', value: { kind: 'options', values: ['Active'] } }],
			sorting: [{ id: 'lastActive', desc: true }],
			columnVisibility: { role: false },
			globalFilter: '',
		},
	},
];
// The section opens on a saved view: its tab picked, its filter set.
export const OPEN_VIEW = 2;

// ── Frozen columns: a wide list of accounts ──────────────

export type Account = {
	id: string;
	company: string;
	contact: string;
	email: string;
	plan: 'Free' | 'Team' | 'Scale';
	seats: number;
	mrr: number;
	renewal: string;
	country: string;
	owner: string;
};

export const ACCOUNTS: Account[] = [
	{
		id: 'a1',
		company: 'Northwind Labs',
		contact: 'Ada Brooks',
		email: 'ada@northwind.io',
		plan: 'Scale',
		seats: 120,
		mrr: 4800,
		renewal: '2027-01-14',
		country: 'Germany',
		owner: 'Kenji',
	},
	{
		id: 'a2',
		company: 'Halden Studio',
		contact: 'Omar Haddad',
		email: 'omar@halden.studio',
		plan: 'Team',
		seats: 18,
		mrr: 540,
		renewal: '2026-12-02',
		country: 'Norway',
		owner: 'Lena',
	},
	{
		id: 'a3',
		company: 'Brightside',
		contact: 'Priya Nair',
		email: 'priya@brightside.co',
		plan: 'Team',
		seats: 42,
		mrr: 1260,
		renewal: '2027-03-20',
		country: 'India',
		owner: 'Kenji',
	},
	{
		id: 'a4',
		company: 'Costa & Sons',
		contact: 'Ines Costa',
		email: 'ines@costa.pt',
		plan: 'Free',
		seats: 3,
		mrr: 0,
		renewal: '2026-11-30',
		country: 'Portugal',
		owner: 'Sam',
	},
	{
		id: 'a5',
		company: 'Varga Systems',
		contact: 'Leo Varga',
		email: 'leo@varga.systems',
		plan: 'Scale',
		seats: 260,
		mrr: 10400,
		renewal: '2027-06-01',
		country: 'Hungary',
		owner: 'Lena',
	},
	{
		id: 'a6',
		company: 'Okafor Health',
		contact: 'Sam Okafor',
		email: 'sam@okafor.health',
		plan: 'Team',
		seats: 27,
		mrr: 810,
		renewal: '2027-02-11',
		country: 'Nigeria',
		owner: 'Sam',
	},
];

export const PLAN_COLOR = { Free: 'gray', Team: 'blue', Scale: 'purple' } as const;
export const euros = (n: number) => `€${n.toLocaleString('en-US')}`;

// ── Filters: invoices ────────────────────────────────────

export type Invoice = {
	id: string;
	customer: string;
	status: 'Paid' | 'Open' | 'Overdue' | 'Draft';
	amount: number;
	due: string;
};

export const INVOICES: Invoice[] = [
	{
		id: 'INV-1042',
		customer: 'Northwind Labs',
		status: 'Overdue',
		amount: 4800,
		due: '2026-10-28',
	},
	{ id: 'INV-1043', customer: 'Halden Studio', status: 'Open', amount: 540, due: '2026-11-20' },
	{ id: 'INV-1044', customer: 'Brightside', status: 'Paid', amount: 1260, due: '2026-11-02' },
	{ id: 'INV-1045', customer: 'Costa & Sons', status: 'Draft', amount: 90, due: '2026-12-01' },
	{ id: 'INV-1046', customer: 'Varga Systems', status: 'Open', amount: 10400, due: '2026-11-25' },
	{ id: 'INV-1047', customer: 'Okafor Health', status: 'Overdue', amount: 810, due: '2026-11-05' },
	{ id: 'INV-1048', customer: 'Northwind Labs', status: 'Paid', amount: 4800, due: '2026-09-28' },
	{ id: 'INV-1049', customer: 'Brightside', status: 'Open', amount: 1260, due: '2026-12-02' },
];

export const INVOICE_COLOR = {
	Paid: 'green',
	Open: 'blue',
	Overdue: 'red',
	Draft: 'gray',
} as const;

// ── Reordering rows: a launch checklist ──────────────────

export type Step = { id: string; step: string; owner: string; when: string };

export const STEPS: Step[] = [
	{ id: '1', step: 'Freeze the release branch', owner: 'Kenji', when: 'Mon' },
	{ id: '2', step: 'Run the migration on staging', owner: 'Lena', when: 'Mon' },
	{ id: '3', step: 'Write the changelog', owner: 'Ada', when: 'Tue' },
	{ id: '4', step: 'Record the demo video', owner: 'Omar', when: 'Tue' },
	{ id: '5', step: 'Email the beta group', owner: 'Priya', when: 'Wed' },
	{ id: '6', step: 'Flip the feature flag', owner: 'Kenji', when: 'Thu' },
	{ id: '7', step: 'Post the announcement', owner: 'Ada', when: 'Thu' },
];
