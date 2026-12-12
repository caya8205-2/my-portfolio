import { PortfolioSnapshot } from "../types/cms";

export const defaultPortfolioData: PortfolioSnapshot = {
  settings: {
    hero: {
      name: "Heryana Romansyah\u00A0P.",
      lead: "I build Rust tools, desktop apps, and web systems at Banyumedia.",
      ctaLabel: "Contact me",
      ctaHref: "#contact",
      cvLabel: "Download CV",
      cvUrl: "/CV-Heryana-Romansyah.pdf",
      availability: "Open to remote",
      location: "Yogyakarta, ID",
    },
    about: {
      heading: "Ryan, based in Yogyakarta.",
      paragraphs: [
        "I work as a Software Engineer in R&D at Banyumedia Digital. Most of my time goes into TypeScript backends, React and Svelte interfaces, Laravel business software, and Rust utilities.",
        "Outside of work, I run local AI models, play games, and spend extra time fixing the small interface bugs that usually get ignored.",
      ],
      documentedRange: "2024 to 2026",
    },
    skills: {
      heading: "Tools and technologies",
      lead: "Languages, frameworks, databases, and local AI tools I use day to day.",
      sections: [
        {
          category: "Fullstack",
          items: [
            { name: "TypeScript", src: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/typescript/typescript-original.svg", monogram: "TS" },
            { name: "Bun", src: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/bun/bun-original.svg", monogram: "BN" },
            { name: "Laravel", slug: "laravel", colorLight: "FF2D20", colorDark: "FF453A", monogram: "LV" },
            { name: "Svelte", slug: "svelte", colorLight: "FF3E00", colorDark: "FF5C29", monogram: "SV" },
            { name: "pnpm", src: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/pnpm/pnpm-original.svg", monogram: "PN" },
            { name: "Turborepo", slug: "turborepo", colorLight: "DC2626", colorDark: "F87171", monogram: "TR" },
          ],
        },
        {
          category: "Frontend",
          items: [
            { name: "React", slug: "react", colorLight: "0284C7", colorDark: "61DAFB", monogram: "RE" },
            { name: "Vite", src: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/vitejs/vitejs-original.svg", monogram: "VT" },
            { name: "Tailwind CSS", slug: "tailwindcss", colorLight: "0284C7", colorDark: "38BDF8", monogram: "TW" },
            { name: "HugeIcons", localSrc: "/logos/hugeicons.png", monogram: "HI" },
          ],
        },
        {
          category: "Backend",
          items: [
            { name: "Node.js", slug: "nodedotjs", colorLight: "3E7E2E", colorDark: "6CC05A", monogram: "ND" },
            { name: "Rust", slug: "rust", colorLight: "161616", colorDark: "DEA584", monogram: "RS" },
            { name: "PHP", slug: "php", colorLight: "4F5696", colorDark: "8C94D4", monogram: "PH" },
          ],
        },
        {
          category: "Systems",
          items: [
            { name: "Fastify", slug: "fastify", colorLight: "161616", colorDark: "F4F4F5", monogram: "FY" },
            { name: "Express", slug: "express", colorLight: "161616", colorDark: "F4F4F5", monogram: "EX" },
            { name: "Docker", slug: "docker", colorLight: "1D63ED", colorDark: "38BDF8", monogram: "DK" },
            { name: "PostgreSQL", src: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/postgresql/postgresql-original.svg", monogram: "PG" },
            { name: "SQLite", src: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/sqlite/sqlite-original.svg", monogram: "SQ" },
            { name: "MySQL", src: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/mysql/mysql-original.svg", monogram: "MY" },
            { name: "REST API", localSrc: "/logos/rest-api.svg", monogram: "{}" },
            { name: "Redis", slug: "redis", colorLight: "DC2626", colorDark: "F87171", monogram: "RD" },
          ],
        },
        {
          category: "Desktop & Mobile",
          items: [
            { name: "Tauri", src: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/tauri/tauri-original.svg", monogram: "TA" },
            { name: "Electron", slug: "electron", colorLight: "2B6CB0", colorDark: "7DD3FC", monogram: "EL" },
            { name: "Flutter", src: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/flutter/flutter-original.svg", monogram: "FL" },
            { name: "Dart", src: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/dart/dart-original.svg", monogram: "DT" },
            { name: "Capacitor", slug: "capacitor", colorLight: "0284C7", colorDark: "38BDF8", monogram: "CP" },
          ],
        },
        {
          category: "AI",
          items: [
            { name: "Hermes", localSrc: "/logos/hermes.png", localDarkSrc: "/logos/hermes-dark.png", monogram: "HM" },
            { name: "OpenClaw", localSrc: "/logos/openclaw.svg", monogram: "OC" },
            { name: "Google Colab", localSrc: "/logos/colab.svg", monogram: "GC" },
            { name: "Python", src: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/python/python-original.svg", monogram: "PY" },
            { name: "Jupyter Notebook", src: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/jupyter/jupyter-original.svg", monogram: "JP" },
            { name: "Unsloth", localSrc: "/logos/unsloth.png", monogram: "US" },
            { name: "Heretic", localSrc: "/logos/heretic.png?v=2", monogram: "HT" },
            { name: "Hugging Face", localSrc: "/logos/huggingface.svg", monogram: "HF" },
            { name: "Llama.cpp", localSrc: "/logos/llamacpp.png", monogram: "LC" },
            { name: "A1111", localSrc: "/logos/a1111.svg", monogram: "A1" },
            { name: "ComfyUI", localSrc: "/logos/comfyui.svg", monogram: "CF" },
          ],
        },
        {
          category: "Tooling",
          items: [
            { name: "Git", slug: "git", colorLight: "D93F21", colorDark: "F97316", monogram: "GT" },
            { name: "Linux", src: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/linux/linux-original.svg", monogram: "LX" },
            { name: "VS Code", localSrc: "/logos/vscode.svg", monogram: "VS" },
            { name: "WSL 2", localSrc: "/logos/wsl.svg", monogram: "WS" },
            { name: "Nginx", slug: "nginx", colorLight: "008030", colorDark: "4ADE80", monogram: "NX" },
            { name: "Apache", src: "https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/apache/apache-original.svg", monogram: "AP" },
            { name: "Laragon", localSrc: "/logos/laragon.svg", monogram: "LG" },
            { name: "XAMPP", slug: "xampp", colorLight: "FB7A24", colorDark: "FB923C", monogram: "XM" },
          ],
        },
      ],
    },
    approach: {
      heading: "How I work",
      lead: "I start with the smallest version that runs, test it against real usage, and tighten the rough edges before adding features.",
      habits: [
        {
          num: "01",
          title: "Clear milestones",
          description:
            "I break each build into working slices so the interface, API, and database changes ship together instead of waiting for a late integration pass.",
        },
        {
          num: "02",
          title: "Readable handoff",
          description:
            "I keep file structure explicit, names plain, and state transitions predictable so anyone picking up the repository can change things without guessing.",
        },
        {
          num: "03",
          title: "Quiet interfaces",
          description:
            "I lean on typography, clear contrast, and restrained motion so the content and controls carry the screen without decorative noise.",
        },
      ],
    },
    contact: {
      heading: "Get in touch",
      sub: "Available for remote engineering roles, freelance builds, or technical conversations. Email or WhatsApp gets the fastest reply.",
      availability: "Open to remote",
      location: "Yogyakarta, ID",
      links: [
        { label: "GitHub", handle: "@caya8205-2", href: "https://github.com/caya8205-2" },
        { label: "Email", handle: "yannz.2005@gmail.com", href: "mailto:yannz.2005@gmail.com" },
        { label: "Instagram", handle: "@ryannotfound404", href: "https://instagram.com/ryannotfound404" },
        { label: "Whatsapp", handle: "081287110249", href: "https://wa.me/6281287110249" },
      ],
    },
  },
  projects: [
    {
      id: "default-innertube-rs",
      slug: "innertube-rs",
      name: "innertube-rs",
      description:
        "Asynchronous Rust port of YouTube.js (InnerTube API client). Replaces Node.js sidecars and heavy CLI subprocesses across Noctune and AVPull with native format resolution, cipher deciphering, feed parsing, and streaming.",
      tags: ["Rust", "YouTube InnerTube", "Async Tokio", "Reqwest", "Streaming", "Open Source"],
      status: "Personal / Open Source",
      year: "2026",
      category: "rust",
      github_url: "https://github.com/caya8205-2/innertube-rs",
      case_study_slug: "innertube-rs",
      featured: false,
      sort_order: 1,
      published: true,
    },
    {
      id: "default-spotstream",
      slug: "spotstream",
      name: "spotstream",
      description:
        "Lightweight Rust CLI adapter built on librespot for direct Spotify audio decryption, playlist fetching, and metadata extraction. Pipes decoded 44.1kHz stereo PCM directly to stdout for Discord bots, media servers, and FFmpeg pipelines, published on crates.io.",
      tags: ["Rust", "librespot", "CLI", "PCM Streaming", "crates.io", "Open Source"],
      status: "Personal / Open Source",
      year: "2026",
      category: "rust",
      website_url: "https://docs.rs/spotstream/0.1.0/spotstream/",
      github_url: "https://github.com/caya8205-2/spotstream",
      featured: false,
      sort_order: 2,
      published: true,
    },
    {
      id: "default-noctune",
      slug: "noctune",
      name: "Noctune",
      description:
        "Local-first desktop music player combining Spotify discovery, YouTube playback, synced lyrics, Nightly Mix playlists, smart autoqueue, cache learning, and background prefetch in a Tauri app.",
      tags: ["TypeScript", "React", "Fastify", "Rust", "Tauri", "SQLite"],
      status: "Personal",
      year: "2026",
      category: "rust",
      image: "/noctune/noctune-full-player.webp",
      image_alt: "Noctune full player screen showing playback queue and active track",
      website_url: "https://noctune.web.id",
      github_url: "https://github.com/caya8205-2/noctune",
      case_study_slug: "noctune",
      featured: true,
      featured_summary: "Local-first desktop music player built with Tauri, Rust, and React.",
      sort_order: 3,
      published: true,
    },
    {
      id: "default-erp-tumbuh",
      slug: "erp-tumbuh",
      name: "ERP Tumbuh",
      description:
        "Internal multi-company ERP platform for companies, branches, roles, inventory, purchasing, accounts payable, payments, and accounting foundations with per-company financial-book isolation and audit logs.",
      tags: ["Laravel", "PHP", "MySQL", "Tailwind CSS", "Blade", "Alpine.js"],
      status: "Internal / Team Project",
      year: "2026",
      category: "web",
      image: "/erp-tumbuh/erp-setup-dashboard.webp",
      image_alt: "ERP Tumbuh setup dashboard showing operational steps and company readiness",
      case_study_slug: "erp-tumbuh",
      featured: true,
      featured_summary: "Multi-company Laravel ERP with per-company financial books and audit trails.",
      sort_order: 5,
      published: true,
    },
    {
      id: "default-pockt",
      slug: "pockt",
      name: "Pockt",
      description:
        "Self-hosted personal finance tracker calculating real-time spendable cash after bills and payday allocations, with single-owner auth, bilingual ID/EN support, dual themes, and an MCP server for AI agents.",
      tags: ["SvelteKit", "TypeScript", "Fastify", "MCP Server", "Drizzle ORM", "SQLite"],
      status: "Personal",
      year: "2026",
      category: "web",
      image: "/pockt/dashboard-light.webp",
      image_alt: "Pockt personal finance dashboard showing disposable cash and cash flow",
      github_url: "https://github.com/caya8205-2/pockt",
      case_study_slug: "pockt",
      featured: true,
      featured_summary: "Self-hosted finance app tracking spendable cash with an MCP server for AI agents.",
      sort_order: 4,
      published: true,
    },
    {
      id: "default-avpull",
      slug: "avpull",
      name: "AVPull",
      description:
        "Open-source Node.js and Bun CLI for downloading YouTube audio or video into MP3, WAV, MP4, and WebM. Bundles FFmpeg, supports batch queues, and ships on npm.",
      tags: ["Node.js", "Bun", "FFmpeg", "CLI", "npm Package", "youtubei.js"],
      status: "Personal",
      year: "2026",
      category: "rust",
      image: "/avpull/avpull-help.webp",
      image_alt: "AVPull command line interface help screen showing format and batch options",
      website_url: "https://caya8205-2.github.io/avpull",
      github_url: "https://github.com/caya8205-2/avpull",
      case_study_slug: "avpull",
      featured: false,
      sort_order: 6,
      published: true,
    },
    {
      id: "default-ferrum-scan",
      slug: "ferrum-scan",
      name: "ferrum-scan",
      description:
        "Multithreaded repository scanner and health inspector CLI written in Rust. Traverses directories in parallel to report LOC breakdown, duplicate files via content hashing, storage use, and Git health.",
      tags: ["Rust", "CLI", "Rayon", "Clap", "Git Analytics", "Open Source"],
      status: "Personal",
      year: "2026",
      category: "rust",
      image: "/ferrum-scan/ferrum-scan-demo.webp",
      image_alt: "ferrum-scan terminal scan output showing language LOC breakdown and speed",
      github_url: "https://github.com/caya8205-2/ferrum-scan",
      case_study_slug: "ferrum-scan",
      featured: true,
      featured_summary: "Multithreaded Rust CLI that scans repositories for LOC, duplicates, and Git health.",
      sort_order: 7,
      published: true,
    },
    {
      id: "default-selena-port",
      slug: "selena-port",
      name: "selena-port",
      description:
        "Local offline game server emulator fork (AscNet / InfiniteLoop) for Punishing: Gray Raven. Adds a dedicated setup launcher, SHA-256 verified Kuro Launcher client support, and a browser self-service panel for inspecting saves and managing inventory without chat commands.",
      tags: ["C#", "Rust", "MongoDB", "mitmproxy", "Game Server Emulator", "Open Source"],
      status: "Open Source Fork",
      year: "2026",
      category: "rust",
      github_url: "https://github.com/caya8205-2/selena-port",
      featured: false,
      sort_order: 8,
      published: true,
    },
    {
      id: "default-shittim-server",
      slug: "shittim-server",
      name: "Shittim-Server (Blue Archive Local Emulator)",
      description:
        "Actively maintained continuation of Neoexm/Shittim-Server (unmaintained upstream since August): a local C# / ASP.NET Core (.NET 10) server emulator for Blue Archive (Steam 1.93) backed by SQLite and mitmproxy. Fixes packet-handler exceptions, squad preset saving, and proxy stability while adding new features such as mock leaderboards for raids and PvP.",
      tags: ["C#", "ASP.NET Core", "SQLite", "mitmproxy", ".NET 10", "Open Source"],
      status: "Open Source Fork",
      year: "2026",
      category: "rust",
      github_url: "https://github.com/caya8205-2/Shittim-Server",
      featured: false,
      sort_order: 9,
      published: true,
    },
    {
      id: "default-planify",
      slug: "planify",
      name: "Planify",
      description:
        "AI project documentation app that generates structured software docs (PRD, SRS, user flows, architecture diagrams) from LLMs, with modular prompts, coin usage tracking, and PDF export.",
      tags: ["Node.js", "TypeScript", "Supabase", "LLM APIs", "REST API", "PDF Generation"],
      status: "Team Project",
      year: "2025",
      category: "ai",
      github_url: "https://github.com/yudha556/planify",
      featured: false,
      sort_order: 10,
      published: true,
    },
    {
      id: "default-discord-bot",
      slug: "discord-bot",
      name: "Discord Bot",
      description:
        "Modular Discord bot refactored from a 5.4k-line monolith. Features an AI persona with persistent memory, a conversation pipeline for LoRA/Unsloth fine-tuning, and a Spotify-backed music player.",
      tags: ["Node.js", "Discord.js", "Unsloth", "LoRA", "Groq API", "Spotify API"],
      status: "Personal",
      year: "2024",
      category: "ai",
      github_url: "https://github.com/caya8205-2/bot-ditos",
      featured: false,
      sort_order: 11,
      published: true,
    },
  ],
  caseStudies: {
    "innertube-rs": {
      slug: "innertube-rs",
      name: "innertube-rs",
      eyebrow: "Rust InnerTube client library, 2026",
      year: "2026",
      summary:
        "A pure Rust asynchronous port of YouTube.js (InnerTube internal API client), built to replace Node.js sidecars and heavy subprocesses across personal media tools with a fast, embeddable native library.",
      role: "Port author and maintainer",
      stack: ["Rust", "Tokio", "Reqwest", "Serde", "Protobuf", "YouTube.js", "InnerTube API"],
      challenge:
        "Media tools in the workspace like Noctune (desktop player) and AVPull (CLI downloader) previously relied on YouTube.js running inside Node.js/Bun sidecars or heavy yt-dlp subprocesses. This introduced cold-start delays, extra memory overhead, and packaging complexity for desktop distribution.",
      approach:
        "Ported YouTube.js architecture into idiomatic, asynchronous Rust using Tokio and Reqwest. Implemented core InnerTube endpoints (Player, Browse, Search, Next, Account), strongly typed response parsers, signature and n-token deciphering algorithms, and streaming data helpers for format selection and segmented downloads.",
      outcome:
        "A lightweight, embeddable native Rust crate that directly powers Noctune and AVPull with fast responses, minimal memory footprint, and zero external runtime dependencies.",
      images: [],
      links: [{ label: "View source", href: "https://github.com/caya8205-2/innertube-rs" }],
      published: true,
    },
    noctune: {
      slug: "noctune",
      name: "Noctune",
      eyebrow: "Desktop music system, 2026",
      year: "2026",
      summary:
        "A local-first desktop music player made for uninterrupted listening: discover with Spotify, play through YouTube, and keep the next track ready before the current one ends.",
      role: "Product, engineering, and interaction design",
      stack: ["React", "TypeScript", "Tauri", "Rust", "Fastify", "SQLite", "Spotify Web API", "youtubei.js"],
      challenge:
        "Streaming playback often fails at the seams: discovery, resolving a playable source, queueing, and caching are usually handled as separate problems. Noctune treats them as one continuous listening experience.",
      approach:
        "The app combines local persistence with background prefetch, cache learning, smart autoqueue, lyrics, and a diversified Nightly Mix. The desktop shell keeps the experience quick and native while the backend handles resolution and playback intelligence.",
      outcome:
        "A desktop music player that handles source matching, caching, and prefetching in the background without interrupting playback.",
      images: [
        { src: "/noctune/noctune-full-player.webp", alt: "Noctune full player view", caption: "The listening surface: playback, queue, and context in one focused view." },
        { src: "/noctune/noctune-wrapped.webp", alt: "Noctune Wrapped listening statistics", caption: "Wrapped turns listening history into a focused personal listening recap across plays, hours, artists, tracks, and daily activity." },
        { src: "/noctune/noctune-matcher-debug.webp", alt: "Noctune Matcher Debug match cache", caption: "Matcher Debug makes resolution behavior inspectable, with a searchable cache of source matches and their quality signals." },
        { src: "/noctune/noctune-discover-weekly.webp", alt: "Noctune Discover Weekly smart playlist", caption: "Discover Weekly keeps fresh finds in a dedicated smart playlist, with the current track and playback context always in view." },
        { src: "/noctune/noctune-cache-settings.webp", alt: "Noctune cache settings", caption: "Playback settings expose the system's local-first behavior without making it feel technical." },
      ],
      links: [
        { label: "Visit Noctune", href: "https://noctune.web.id" },
        { label: "View source", href: "https://github.com/caya8205-2/noctune" },
      ],
      published: true,
    },
    "erp-tumbuh": {
      slug: "erp-tumbuh",
      name: "ERP Tumbuh",
      eyebrow: "Internal operational platform, 2026",
      year: "2026",
      summary:
        "A multi-company ERP foundation for the work that must be correct: permissions, inventory movement, purchasing, accounts payable, payments, and accounting records.",
      role: "Full-stack contributor",
      stack: ["Laravel", "PHP", "MySQL", "Blade", "Tailwind CSS", "Alpine.js", "Vite", "Spatie Permission"],
      challenge:
        "Operational systems need strict boundaries. A company, financial book, and user role cannot be allowed to leak into another context, while the application must remain flexible enough to grow into new business modules.",
      approach:
        "The ERP is built around multi-company context, financial-book isolation, audit logging, reusable services, and role-based guards. Inventory, purchasing, AP, payments, and accounting all build on the same controlled foundation, reinforced by security and data-integrity testing.",
      outcome:
        "A durable internal platform designed to evolve safely from core master data into end-to-end operations.",
      images: [],
      showcases: [
        {
          title: "Setup Dashboard",
          description: "Shows setup progress and remaining company configuration steps before going live.",
          images: [{ src: "/erp-tumbuh/erp-setup-dashboard.webp", alt: "ERP setup dashboard" }],
          featured: true,
        },
        {
          title: "Go Live & Financial Books",
          description: "A guided go-live flow paired with financial-book setup, keeping the business workspace and financial boundaries explicit from day one.",
          images: [
            { src: "/erp-tumbuh/erp-golive.webp", alt: "ERP go live setup" },
            { src: "/erp-tumbuh/erp-financial-book.webp", alt: "ERP financial book setup" },
          ],
        },
        {
          title: "Business Identity",
          description: "Business details are collected as a lightweight, step-by-step setup flow that makes a dense configuration task approachable.",
          images: [{ src: "/erp-tumbuh/erp-identitas-bisnis.webp", alt: "ERP business identity setup" }],
        },
        {
          title: "Create SPH",
          description: "A structured purchasing flow for creating a supplier price quotation while preserving readable line-item detail and review context.",
          images: [
            { src: "/erp-tumbuh/erp-create-sph.webp", alt: "ERP create supplier price quotation" },
            { src: "/erp-tumbuh/erp-sph-draft.webp", alt: "ERP supplier price quotation list" },
            { src: "/erp-tumbuh/erp-sph-preview.webp", alt: "ERP supplier price quotation print preview" },
          ],
        },
        {
          title: "Sales Order",
          description: "A sales-order flow that turns an approved quotation into a confirmed order, carrying the commercial context forward without repeating setup work.",
          images: [
            { src: "/erp-tumbuh/erp-so-draft.webp", alt: "ERP sales order draft" },
            { src: "/erp-tumbuh/erp-create-so.webp", alt: "ERP create sales order" },
          ],
        },
        {
          title: "Delivery Order",
          description: "A delivery workflow that prepares a confirmed sales order for shipment, captures delivery details, and produces a clear document preview.",
          images: [
            { src: "/erp-tumbuh/erp-do-draft.webp", alt: "ERP delivery order draft" },
            { src: "/erp-tumbuh/erp-create-do.webp", alt: "ERP create delivery order" },
            { src: "/erp-tumbuh/erp-do-preview.webp", alt: "ERP delivery order print preview" },
          ],
        },
        {
          title: "Create Invoice",
          description: "An invoice workflow that moves from a clear draft state into a focused creation form without losing the financial context.",
          images: [
            { src: "/erp-tumbuh/erp-create-invoice.webp", alt: "ERP create invoice step 1" },
            { src: "/erp-tumbuh/erp-create-invoice-2.webp", alt: "ERP create invoice step 2" },
            { src: "/erp-tumbuh/erp-create-invoice-3.webp", alt: "ERP create invoice step 3" },
            { src: "/erp-tumbuh/erp-invoice-draft.webp", alt: "ERP invoice draft" },
            { src: "/erp-tumbuh/erp-invoice-preview.webp", alt: "ERP customer invoice print preview" },
          ],
        },
      ],
      published: true,
    },
    avpull: {
      slug: "avpull",
      name: "AVPull",
      eyebrow: "Open-source CLI, 2026",
      year: "2026",
      summary:
        "A compact command-line tool for pulling YouTube audio or video into the format you need without relying on external downloader binaries.",
      role: "Product and engineering",
      stack: ["Node.js", "Bun", "Commander.js", "youtubei.js", "FFmpeg", "npm"],
      challenge:
        "Media download tools often require fragile external setup. AVPull keeps installation simple while still supporting formats, quality controls, batch jobs, and conversion.",
      approach:
        "The CLI uses youtubei.js for media discovery and bundles FFmpeg for processing. It offers direct commands for fast users, interactive prompts for occasional users, and an npm distribution for a low-friction install path.",
      outcome:
        "A self-contained CLI package that handles YouTube download and FFmpeg conversion from one command.",
      images: [
        { src: "/avpull/avpull-help.webp", alt: "AVPull help command in terminal", caption: "The primary command surface makes formats, quality, output folders, and batch downloads immediately discoverable." },
        { src: "/avpull/avpull-download-success.webp", alt: "AVPull completed download in terminal", caption: "A clear completion state confirms the downloaded media and keeps the workflow reliable from command to file." },
        { src: "/avpull/avpull-landing-page.webp", alt: "AVPull landing page download options", caption: "The landing page provides a low-friction entry point for installing AVPull and choosing the right download workflow." },
      ],
      links: [
        { label: "Visit landing page", href: "https://avpull.caya.web.id" },
        { label: "View source", href: "https://github.com/caya8205-2/avpull" },
      ],
      published: true,
    },
    pockt: {
      slug: "pockt",
      name: "Pockt",
      eyebrow: "Personal finance and agentic system, 2026",
      year: "2026",
      summary:
        "A self-hosted personal finance app that calculates spendable cash after bills and payday allocations, with an MCP server so AI agents (Hermes, Claude Code, Codex, Antigravity, Copilot, Cursor) can read and record transactions.",
      role: "Architecture, full-stack engineering, and interaction design",
      stack: ["SvelteKit 5", "TypeScript", "Fastify", "MCP Server SDK", "Drizzle ORM", "SQLite", "Tailwind CSS v4", "Turborepo", "Vitest", "Playwright"],
      challenge:
        "Traditional finance apps lack interoperability with modern AI workflows and are often cluttered with complex ledgers. Personal money management needs immediate disposable income visibility plus direct integration with AI coding and assistant agents.",
      approach:
        "Built as a clean Turborepo monorepo pairing SvelteKit 5 and Fastify with Drizzle ORM and SQLite. Alongside single-owner auth, bilingual support (ID/EN), Hallmark OKLCH dual theme system, and payday allocation, it includes an MCP server exposing finance tools (dashboard, incomes, expenses, bills, debts, backups) so any MCP-compliant agent can query and record transactions directly.",
      outcome:
        "A self-hosted financial companion and agentic hub that makes everyday cash flow tracking and automated AI finance management fast, private, and straightforward.",
      images: [],
      showcases: [
        {
          title: "Free-to-Spend Dashboard",
          description: "Shows net spendable cash, monthly cash flow totals, and recent transactions in one view.",
          images: [
            { src: "/pockt/dashboard-dark.webp", alt: "Pockt dashboard dark theme" },
            { src: "/pockt/dashboard-light.webp", alt: "Pockt dashboard light theme" },
          ],
          featured: true,
        },
        {
          title: "Authentication & Login",
          description: "Secure single-owner access with session-based tokens, cookie protection, and rate limiting.",
          images: [
            { src: "/pockt/login-dark.webp", alt: "Pockt login dark theme" },
            { src: "/pockt/login-light.webp", alt: "Pockt login light theme" },
          ],
        },
        {
          title: "Owner Registration Setup",
          description: "First-time setup screen to configure the single owner account and credentials.",
          images: [
            { src: "/pockt/register-dark.webp", alt: "Pockt register dark theme" },
            { src: "/pockt/register-light.webp", alt: "Pockt register light theme" },
          ],
        },
        {
          title: "Payday Allocation",
          description: "Planning matrix balancing incoming salary against upcoming commitments, bills, and debt repayments.",
          images: [
            { src: "/pockt/payday-dark.webp", alt: "Pockt payday allocation dark theme" },
            { src: "/pockt/payday-light.webp", alt: "Pockt payday allocation light theme" },
          ],
        },
        {
          title: "Income Tracking",
          description: "Fast transaction recording for salaries, freelance projects, and secondary income sources.",
          images: [
            { src: "/pockt/incomes-dark.webp", alt: "Pockt incomes dark theme" },
            { src: "/pockt/incomes-light.webp", alt: "Pockt incomes light theme" },
          ],
        },
      ],
      links: [
        { label: "Visit website", href: "https://pockt.caya.web.id" },
        { label: "View source", href: "https://github.com/caya8205-2/pockt" },
      ],
      published: true,
    },
    "ferrum-scan": {
      slug: "ferrum-scan",
      name: "ferrum-scan",
      eyebrow: "Rust CLI tool, 2026",
      year: "2026",
      summary: "A multithreaded repository scanner and health inspector CLI written in Rust.",
      role: "Creator and developer",
      stack: ["Rust", "Rayon", "Clap", "ignore", "comfy-table", "Git"],
      challenge:
        "Inspecting repository health, code metrics, storage breakdown, and duplicate files across large codebases often requires slow, fragmented tools. ferrum-scan delivers instant insights without external heavy dependencies.",
      approach:
        "Built in Rust with rayon and ignore for parallel traversal that respects .gitignore. It computes lines of code (LOC), calculates storage breakdown, finds duplicate files via fast parallel content hashing, and inspects Git health metrics with formatted terminal tables or markdown/JSON exports.",
      outcome:
        "A single native binary that scans large repositories in parallel without external dependencies.",
      images: [
        { src: "/ferrum-scan/ferrum-scan-demo.webp", alt: "Ferrum-scan repository scan output and LOC metrics in terminal", caption: "Parallel directory scan showcasing fast traversal, total files scanned, and detailed Lines of Code (LOC) breakdown by language." },
        { src: "/ferrum-scan/ferrum-scan-health.webp", alt: "Ferrum-scan duplicate files detector, storage breakdown, and repository health rating", caption: "In-depth health inspector showing duplicate file detection with parallel content hashing, directory storage analysis, and Git health metrics." },
        { src: "/ferrum-scan/ferrum-scan-help.webp", alt: "Ferrum-scan CLI help output with available options and flags", caption: "Clean command-line interface with flags for storage breakdown (-s), duplicate detection (-d), full scans (--full), and markdown/JSON export." },
      ],
      links: [{ label: "View source", href: "https://github.com/caya8205-2/ferrum-scan" }],
      published: true,
    },
  },
  posts: [],
};
