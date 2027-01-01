import { Mail, MessageCircle } from '@lucide/svelte';
import Linkedin from '#lib/components/icons/Linkedin.svelte';
import Twitter from '#lib/components/icons/Twitter.svelte';

export const projects: Record<
	string,
	{
		title: string;
		content: string;
		details?: string[];
		tags: string[];
		link: string;
		carouselLength: number;
		highlight?: boolean;
		substantial?: boolean;
		archived?: boolean;
		supersedes?: string;
		supersededBy?: string;
	}
> = {
	warden: {
		title: 'Warden',
		content:
			'A general-purpose HRIS for Indonesian companies, built as a more customizable and feature-rich successor to Panopticon. Brings attendance, shift rosters, leave, reimbursements, loans, contracts, and Indonesian payroll into one configurable workspace.',
		details: [
			'Evolved Panopticon into a configurable HRIS with SvelteKit, Drizzle ORM, PostgreSQL, and Docker Compose, adding a first-run setup wizard, live company settings, and a multi-provider email outbox (SMTP and Resend).',
			'Replaced fixed roles with database-backed RBAC (custom roles and 9 granular permission flags) paired with reporting-tree scoping, cycle-safe org charts, role-enforced TOTP 2FA, and audit logs.',
			'Expanded HR and payroll modules with shift rosters, overtime tracking, employee loans, PKWT/PKWTT contract expiry jobs, encrypted PDF payslips, bank transfer exports, and Coretax XML output.'
		],
		tags: ['Web', 'Svelte', 'TypeScript', 'PostgreSQL', 'Docker'],
		link: 'https://warden.pxr0.dev',
		carouselLength: 5,
		highlight: true,
		supersedes: 'panopticon'
	},
	panopticon: {
		title: 'Panopticon',
		content:
			'A Human Resource management system designed to streamline administration for employees and managers. Features a personal dashboard for tracking attendance, leave, and salary, alongside a management portal for overseeing requests, managing employee data, and exporting reports.',
		details: [
			'Built a white-label HRIS with SvelteKit, Drizzle ORM, PostgreSQL, and Tailwind CSS, packaged in Docker Compose with Traefik HTTPS and live admin configuration.',
			'Implemented GPS-geofenced photo attendance, holiday-aware multi-approver leave workflows with automated anniversary accruals, and itemized mileage/receipt reimbursements.',
			'Engineered Indonesian payroll calculations (PPh 21 TER gross/net, December annualization, BPJS), Argon2 rate-limited auth, RBAC, audit logs, and PWA push notifications.'
		],
		tags: ['Web', 'Svelte', 'TypeScript', 'PostgreSQL', 'Docker'],
		link: 'https://pxr0.dev/?project=panopticon&splash=false#projects',
		carouselLength: 3,
		archived: true,
		supersededBy: 'warden'
	},
	yorishiro: {
		title: 'Yorishiro',
		content:
			'A manga reading website that aggregates from multiple sources to get the latest chapters. Uses Supabase for remote database and authentication. Uses Dexie.js for a local cache to save on remote database bandwidth.',
		details: [
			'Built a multi-source manga reader pairing a SvelteKit frontend and Supabase backend/auth with a companion Bun scraping pipeline.',
			'Implemented Dexie.js (IndexedDB) client caching and a Service Worker for offline chapter downloads and reduced database bandwidth.',
			'Added AniList sync, fuzzy search, reading history, and an admin panel for source health monitoring, moderation, and database browsing.'
		],
		tags: ['Web', 'Svelte', 'TypeScript', 'Supabase', 'Dexie.js'],
		link: 'https://pxr0.dev/?project=yorishiro&splash=false#projects',
		carouselLength: 5,
		highlight: true
	},
	cymatic: {
		title: 'Cymatic',
		content:
			'A minimal Android music player built with Kotlin, Jetpack Compose, and a custom JNI layer for direct USB DAC playback. Features a click wheel interface, local and remote music libraries, offline downloads, and support for FLAC, ALAC, and DSD audio.',
		details: [
			'Built a minimal Android music player in Kotlin and Jetpack Compose featuring a monochrome pixel UI, click-wheel gesture navigation, standby wake gestures, and per-device EQ profiles.',
			'Developed native C++/JNI audio modules (FLAC, ALAC, DSD, USB isochronous transport) to bypass Android audio mixing for direct USB DAC playback with PCM/bit-perfect DoP and automatic fallback.',
			'Integrated USB HID hardware parametric EQ programming, live USB/playback diagnostics, local folder scanning, and remote streaming with offline downloads.'
		],
		tags: ['Mobile', 'Android', 'Kotlin', 'Jetpack Compose', 'C++', 'JNI'],
		link: 'https://github.com/PXR05/cymatic',
		carouselLength: 2,
		highlight: true
	},
	measurements: {
		title: 'Measurements',
		content:
			'A Go data aggregator, REST API, and interactive analytics dashboard for exploring, comparing, and analyzing in-ear monitor (IEM) frequency response measurements across Squiglink databases. Deployed live as a static data snapshot with zero backend required.',
		details: [
			'Built a Go ingestion pipeline and SQLite backend that aggregates, normalizes, and reconciles fragmented Squiglink IEM datasets across 711 and 5128 rigs into canonical models and consensus curves.',
			'Developed an interactive React, TypeScript, and ECharts analytics dashboard featuring multi-model curve comparison, six-band tuning analysis, PCA cluster maps, L/R channel quality audits, and biquad parametric EQ fitting with APO export.',
			'Engineered immutable versioned snapshots with rollback, an SSE-backed admin curation console, and a static snapshot exporter powering the live zero-database web app.'
		],
		tags: ['Web', 'Go', 'SQLite', 'React', 'TypeScript', 'ECharts'],
		link: 'https://measurements.pxr0.dev',
		carouselLength: 5,
		highlight: true
	},
	fto: {
		title: 'FTO',
		content:
			'Direct peer-to-peer file transfer in Go over QUIC and TLS 1.3. Sends files and folders straight between devices across LANs and the internet with automatic peer discovery, NAT traversal, and no file relay server.',
		details: [
			'Built a cross-platform Go CLI, interactive terminal UI, and background daemon for sending files and compressed folders directly between machines, with installers and in-place self-updates.',
			'Added automatic LAN and saved-peer discovery, NAT port mapping, and hole punching so transfers connect directly over encrypted QUIC sessions with end-to-end verification and resumable downloads.',
			'Built a lightweight Cloudflare Workers signaling service for short transfer codes and remote peer discovery without ever routing file data through a server, with offline ticket and self-hosted fallbacks.'
		],
		tags: ['CLI', 'Go', 'QUIC', 'ICE', 'Cloudflare Workers'],
		link: 'https://fto.pxr0.dev',
		carouselLength: 4,
		highlight: true
	},
	preprocess: {
		title: 'Preprocess',
		content:
			'A web app with a collection of tools to preprocesses multiple types of data. Uses ffmpeg.wasm for audio processing and Tesseract.js for OCR. Built using Svelte and Tailwind.',
		tags: ['Web', 'Svelte', 'TypeScript', 'ffmpeg', 'Tesseract'],
		link: 'https://preprocess.pages.dev',
		carouselLength: 9,
		archived: true
	},
	binary: {
		title: 'Binary',
		content:
			'A variation of tic-tac-toe built using Svelte with the ability to do co-op multiplayer using the PeerJS WebRTC library.',
		tags: ['Web', 'Svelte', 'TypeScript', 'WebRTC'],
		link: 'https://binarygame.pages.dev',
		carouselLength: 3,
		archived: true
	},
	kotak: {
		title: 'Kotak',
		content:
			'A self-hosted file management system built with SvelteKit that provides secure file storage, organization, and sharing capabilities. This web app allows you to upload, organize, preview, and share files through an intuitive interface, basically a simple personal cloud storage that you control completely.',
		details: [
			'Built self-hosted cloud storage with SvelteKit, Drizzle ORM, PostgreSQL, Valkey, and Docker Compose, separating remote functions for metadata from REST endpoints for binary streaming and XHR uploads.',
			'Implemented drag-and-drop uploads, virtualized folder browsing, inline previews with LQIP placeholders, bulk ZIP actions, and recoverable trash.',
			'Secured private and shared access with Argon2 + Oslo session cookies, rate limiting, and permissioned share links (read/write, expiration, public or email-restricted).'
		],
		tags: ['Web', 'Svelte', 'TypeScript', 'PostgreSQL', 'Docker'],
		link: 'https://github.com/PXR05/kotak',
		carouselLength: 3,
		archived: true
	},
	cadence: {
		title: 'Cadence',
		content:
			'An offline capable web music player built with SvelteKit, designed to work with a self-hosted backend. Supports library browsing and search, playlist management, queue control, listening history, and offline playback through local caching.',
		details: [
			'Built an offline-capable web music player with SvelteKit, Tailwind CSS, Dexie.js, and virtualized lists, supporting Docker, Cloudflare, and static deployments with runtime-switchable backends.',
			'Integrated a capability-driven client for the self-hosted AudioStream backend covering library search, playlists, stream tickets, uploads, similarity radio queues, and admin tools.',
			'Implemented IndexedDB offline track downloads, metadata caching, queue/history management, EQ preset sync, and a mobile-optimized player UI.'
		],
		tags: ['Web', 'Svelte', 'TypeScript', 'Dexie.js'],
		link: 'https://github.com/PXR05/cadence',
		carouselLength: 5
	},
	audiosync: {
		title: 'AudioSync',
		content:
			'A native desktop app and CLI that syncs music from local folders, network shares, and streaming servers to USB music players and SD cards. Plug in a registered device to auto-sync from the system tray, or preview changes and transfer manually.',
		details: [
			'Built a cross-platform native desktop app in pure Go with MyGo (no webview), featuring a monochrome pixel UI, system tray integration, auto-updates, and a guided terminal CLI.',
			'Added support for local folders, SMB shares, Subsonic/Navidrome, Jellyfin, and OpenAPI-typed AudioStream sources, with artist, album, and playlist filters plus customizable folder layouts.',
			'Implemented volume-ID auto-sync on device attach, previewable incremental transfers (Keep all or Mirror) with atomic writes, and on-the-fly FFmpeg transcoding to Opus, MP3, AAC, or OGG.'
		],
		tags: ['Desktop', 'Go', 'MyGo', 'FFmpeg', 'CLI'],
		link: 'https://github.com/PXR05/audiosync',
		carouselLength: 3
	},
	kanade: {
		title: 'Kanade',
		content:
			'A terminal music player written in Go. Manage and play music from a minimal TUI, with support for local libraries, album art, and metadata display.',
		tags: ['Terminal', 'Go', 'Bubble Tea', 'ffmpeg'],
		link: 'https://github.com/PXR05/kanade',
		carouselLength: 3,
		archived: true
	},
	monograph: {
		title: 'Monograph',
		content:
			'A local-first Markdown note-taking app built with SvelteKit and TipTap. Stores hierarchical workspaces and file attachments locally in IndexedDB for offline editing, with ZIP import and export.',
		details: [
			'Built a local-first Markdown editor with SvelteKit and custom TipTap extensions for slash commands, block drag handles, search-and-replace, tables, KaTeX math, syntax-highlighted code blocks, and live TOC.',
			'Implemented hierarchical multi-workspace storage in IndexedDB (Dexie.js) with raw Blob storage for inline media and file attachments, optimistic conflict checks on autosave, full-text search, and ZIP import/export.',
			'Implemented context-aware editor and sidebar menus, drag-and-drop file organization, edit/view mode switching with preserved undo history, and customizable themes and typography.'
		],
		tags: ['Web', 'Svelte', 'TypeScript', 'Dexie.js', 'Markdown', 'TipTap'],
		link: 'https://monograph.pxr0.dev',
		carouselLength: 7
	},
	archive: {
		title: 'Archive',
		content:
			'Audio recorder app built in React Native with Expo. Able to record, mark, and transcribe recordings from audio to text',
		details: [
			'Built a cross-platform mobile audio recorder with React Native and Expo for capturing voice notes and long-form recordings.',
			'Implemented timestamped markers during recording and playback for jumping directly to key moments.',
			'Integrated Whisper speech-to-text transcription to convert recorded audio into searchable text.'
		],
		tags: ['Mobile', 'React Native', 'Expo', 'TypeScript', 'Whisper'],
		link: 'https://github.com/PXR05/archive',
		carouselLength: 2,
		archived: true
	},
	neiro: {
		title: 'Neiro',
		content:
			'Mobile music player and downloader built using flutter. Able to download music from Spotify and YouTube. Uses YouTube’s public API and Spotify’s official API.',
		tags: ['Mobile', 'Flutter', 'Dart'],
		link: 'https://gitfront.io/r/PXR05/vzsoXNa8AR3m/neiro-flutter/',
		carouselLength: 2,
		archived: true
	},
	others: {
		title: 'Others',
		content:
			'For more projects, you can check my GitHub. I have projects ranging from web, mobile, desktop, and others.',
		tags: ['Web', 'Mobile', 'Desktop', 'API', 'CLI'],
		link: 'https://github.com/PXR05',
		carouselLength: 1
	}
};

export const fullProjects = new Map(Object.entries(projects).filter(([id]) => id !== 'others'));
export const activeProjects = new Map(
	Object.entries(projects).filter(([id, project]) => id !== 'others' && !project.archived)
);
export const archivedProjects = new Map(
	Object.entries(projects).filter(([id, project]) => id !== 'others' && Boolean(project.archived))
);

type Contact = {
	label: string;
	value: string;
	username?: string;
	type: 'email' | 'url';
	icon: typeof Mail;
	showInTextHeader?: boolean;
};

export const contacts: Record<string, Contact> = {
	Email: {
		label: 'Email',
		value: 'williamluhur.27@gmail.com',
		username: 'williamluhur.27@gmail.com',
		type: 'email',
		icon: Mail,
		showInTextHeader: true
	},
	LinkedIn: {
		label: 'LinkedIn',
		value: 'https://www.linkedin.com/in/william-luhur',
		username: 'william-luhur',
		type: 'url',
		icon: Linkedin,
		showInTextHeader: true
	},
	X: {
		label: 'X (Twitter)',
		value: 'https://x.com/messages/compose?recipient_id=821337166374547458',
		username: '@pxr_____',
		type: 'url',
		icon: Twitter,
		showInTextHeader: true
	}
};

export const whatsappContact: Contact = {
	label: 'WhatsApp',
	value: 'https://wa.me/628990377159',
	username: '+62 899-0377-159',
	type: 'url',
	icon: MessageCircle,
	showInTextHeader: true
};

export const skills: Record<string, string[]> = {
	Languages: ['TypeScript', 'Python', 'Go', 'SQL', 'PHP', 'Kotlin'],
	Frameworks: [
		'SvelteKit',
		'React',
		'Next.js',
		'FastAPI',
		'Laravel',
		'ElysiaJS',
		'React Native',
		'Jetpack Compose'
	],
	'Databases & Infra': [
		'PostgreSQL',
		'SQLite',
		'Docker',
		'Linux',
		'S3',
		'REST APIs',
		'LLM Pipelines',
		'CI/CD (GitHub Actions, GitLab CI)',
		'Supabase'
	]
};

export const flatSkills: string[] = Object.values(skills).flat();

export const profile = {
	name: 'William',
	surname: 'Luhur',
	title: 'Software Engineer',
	location: 'Jakarta, Indonesia',
	intro:
		'Full-Stack & Backend Software Engineer with 1.5 years of production experience shipping web platforms, REST APIs, and async AI microservices using TypeScript, Python (FastAPI), Go, Laravel, and PostgreSQL. Delivered end-to-end systems from legacy migration to containerized deployment, including an Indonesian PPh 21 payroll HRIS and an LLM-powered property analytics pipeline.'
} as const;

export const professionalExperiences: Array<{
	title: string;
	company: string;
	content: string;
	details?: string[];
	period: string;
	link: string;
	relatedProject?: string;
}> = [
	{
		title: 'Software Developer',
		company: 'Siteseeker.id',
		content:
			'Built and maintained the Siteseeker property platform, developing the TypeScript/SvelteKit frontend, contributing to the Laravel REST API backend, and engineering a Python (FastAPI) service with an async job queue for LLM-powered location analysis and automated PowerPoint report generation.',
		details: [
			'Built and maintained the Siteseeker TypeScript/SvelteKit platform, implementing property discovery, interactive Google Maps/POI search, role-based portals (member, lister, admin), draft autosave, and co-broke workflows.',
			'Developed Laravel REST API features including Sanctum authentication, multi-role RBAC middleware, rate limiting, analytics tracking, S3-compatible object storage, and soft-delete recovery.',
			'Architected a containerized Python (FastAPI) microservice with a database-backed async worker pool supporting renewable job leases, concurrency/rate throttling, and checkpointed retries.',
			'Engineered a multi-step LLM location analysis and district-cached site brief pipeline grounded with Google Maps and Search, pairing deterministic rent-fairness stats with automated PowerPoint generation that cut manual property brief prep from hours to minutes.'
		],
		period: 'February 2026 - November 2026',
		link: 'https://www.siteseeker.id'
	},
	{
		title: 'IT Consultant',
		company: 'Siteseeker.id',
		content:
			'Diagnosed scalability bottlenecks in a vendor-built WordPress site and led the migration to a decoupled TypeScript/SvelteKit and Laravel stack aligned with team capability and long-term maintainability.',
		details: [
			'Audited the legacy vendor-built WordPress site to identify scalability, performance, and maintainability bottlenecks as product needs outgrew CMS limits.',
			'Designed a decoupled target architecture (TypeScript/SvelteKit frontend, Laravel REST API, Dockerized services) aligned with team capabilities and long-term maintainability.',
			'Led the phased migration and technical handoff from WordPress, establishing API contracts, deployment workflows, and CI/CD foundations to enable independent frontend and backend releases.'
		],
		period: 'October 2025 - February 2026',
		link: 'https://www.siteseeker.id'
	},
	{
		title: 'Software Developer',
		company: 'Orcid Mantis Indonesia',
		content:
			'Designed and built Panopticon, a TypeScript/SvelteKit and PostgreSQL HR management system with employee and manager workflows for attendance, leave requests, Indonesian PPh 21 payroll, employee administration, and report exports.',
		details: [
			'Designed and delivered Panopticon, a full-stack HRIS built with TypeScript/SvelteKit, Drizzle ORM, and PostgreSQL, consolidating attendance, leave, and payroll administration into one internal platform.',
			'Built core HR workflows including GPS-geofenced photo attendance with shift/overtime tracking, multi-approver holiday-aware leave management with automated quota accruals, and itemized reimbursements.',
			'Engineered an Indonesian-compliant payroll engine supporting CSV-driven monthly runs, PPh 21 TER (gross/net with December annualization), BPJS deductions, RBAC, audit logging, and CSV/ZIP exports.'
		],
		period: 'April 2025 - July 2025',
		link: 'https://www.orcidmantis.co.id'
	}
];

export const education: Array<{
	institution: string;
	degree: string;
	major: string;
	period: string;
	grade: string;
	focus: string;
}> = [
	{
		institution: 'BINUS University',
		degree: "Master's",
		major: 'Computer Science',
		period: 'Expected Feb 2027 (Thesis Stage, Available Full-Time)',
		grade: '4.00 / 4.00',
		focus: 'Information Security Management'
	},
	{
		institution: 'BINUS University',
		degree: "Bachelor's",
		major: 'Computer Science',
		period: 'Sep 2022 - Feb 2026',
		grade: '3.90 / 4.00',
		focus: 'Software Engineering'
	}
];

export type CvTrackId = 'fullstack' | 'ai-ml';

export type CvProjectItem = {
	title: string;
	content: string;
	details?: string[];
	tags: string[];
	link?: string;
};

export const cvTracks: Record<
	CvTrackId,
	{
		label: string;
		summary: string;
		skills: Record<string, string[]>;
		prioritizeAiExperience?: boolean;
		extraProjects?: CvProjectItem[];
	}
> = {
	fullstack: {
		label: 'Full-Stack',
		summary: profile.intro,
		skills
	},
	'ai-ml': {
		label: 'AI/ML',
		summary:
			"Software & AI Systems Engineer with 1.5 years of production experience building Python (FastAPI) async microservices, multi-step LLM pipelines, and query-adaptive hybrid information retrieval systems. Published in Procedia Computer Science (doi:10.1016/j.procs.2025.09.115) and completing a Master's thesis on calibrated ML query routing.",
		skills: {
			Languages: ['Python', 'SQL', 'TypeScript', 'Go', 'PHP', 'Kotlin'],
			'AI & Frameworks': [
				'FastAPI',
				'LLM Pipelines',
				'Hybrid Information Retrieval',
				'XGBoost',
				'SvelteKit',
				'React',
				'Laravel'
			],
			'Databases & Infra': [
				'PostgreSQL',
				'SQLite',
				'Docker',
				'Linux',
				'S3',
				'REST APIs',
				'CI/CD (GitHub Actions, GitLab CI)',
				'Supabase'
			]
		},
		prioritizeAiExperience: true,
		extraProjects: [
			{
				title: "Query-Adaptive Hybrid Retrieval Routing (Master's Thesis)",
				content:
					"Master's thesis on lightweight predictive routing for dynamic hybrid information retrieval, using calibrated XGBoost regression over 45 lexical and PCA features to balance retrieval quality and latency across sparse (BM25) and dense retrievers.",
				details: [
					'Formulated soft-alpha labeling over a 21-step retrieval grid weighted by NDCG sensitivity to train a calibrated XGBoost router across sparse (BM25) and dense retrievers.',
					'Engineered 45 query features (13 lexical and 32 PCA embeddings) with feature-group ablations, beta utility tuning, and end-to-end latency evaluation against QDAP baselines.'
				],
				tags: ['Research', 'Python', 'XGBoost', 'BM25', 'Dense Retrieval', 'PCA']
			}
		]
	}
};

export default {
	projects,
	contacts,
	whatsappContact,
	skills,
	flatSkills,
	profile,
	professionalExperiences,
	education
};
