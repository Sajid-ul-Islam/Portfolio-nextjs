"use client";

import Link from "next/link";
import Image from "next/image";
import {
  Zap,
  Code,
  Folder,
  MessageSquare,
  Star,
  ChevronRight,
  BookOpen,
  Terminal as TerminalIcon,
  Bot,
  BarChart3,
  Briefcase,
  Layers,
  Globe,
  Download,
  Quote,
  Target,
  Cpu,
  Workflow,
  type LucideIcon,
} from "lucide-react";
import { motion } from "framer-motion";

import SocialLinks from "./SocialLinks";
import { useRecentPagesContext } from "@/lib/recentPagesContext";
import { personalInfo, metrics, projects, testimonials, type Project, type Testimonial } from "../../data/portfolio";
import { useLayout } from "../../lib/layoutContext";
import dynamic from "next/dynamic";
import { soundFx } from "@/app/lib/soundFx";

// Lazy-load the GitHub feed (network-bound) so it doesn't block first paint.
const GitHubFeed = dynamic(() => import("./GitHubFeed"), {
  ssr: false,
  loading: () => (
    <div className="glass-panel border border-[var(--vscode-border)] p-6 rounded-2xl animate-pulse h-96">
      <div className="h-4 bg-white/5 rounded w-1/4 mb-4" />
      <div className="space-y-3">
        <div className="h-10 bg-white/5 rounded w-full" />
        <div className="h-10 bg-white/5 rounded w-full" />
        <div className="h-10 bg-white/5 rounded w-full" />
      </div>
    </div>
  ),
});

// ─────────────────────────────────────────────────────────────────────────────
// Subcomponents
// ─────────────────────────────────────────────────────────────────────────────

interface StartLinkProps {
  href: string;
  icon: React.ReactNode;
  label: string;
  desc?: string;
  shortcut?: string;
}

function StartLink({ href, icon, label, desc, shortcut }: StartLinkProps) {
  return (
    <Link href={href} className="block w-full" onClick={() => soundFx.playTabSwitch()}>
      <motion.div
        whileHover={{ y: -1 }}
        whileTap={{ scale: 0.99 }}
        className="group flex flex-col gap-2 p-4 rounded-lg bg-[var(--vscode-sideBar-background)]/60 hover:bg-[var(--vscode-list-hoverBackground)] transition-[background-color,border-color] duration-150 border border-[var(--vscode-border)] hover:border-white/20"
      >
        <div className="flex items-center justify-between text-[var(--vscode-accent)]">
          <div className="p-2 rounded-lg bg-[var(--vscode-accent)]/10 group-hover:bg-[var(--vscode-accent)]/20 transition-colors">
            {icon}
          </div>
          <div className="flex items-center gap-2">
            {shortcut && (
              <span className="text-[9px] font-mono text-[var(--vscode-text-secondary)] opacity-0 group-hover:opacity-100 transition-opacity bg-white/5 px-1.5 py-0.5 rounded">
                {shortcut}
              </span>
            )}
            <ChevronRight
              size={16}
              className="opacity-0 group-hover:opacity-100 transition-all -translate-x-2 group-hover:translate-x-0"
            />
          </div>
        </div>
        <div className="flex flex-col mt-2">
          <span className="font-semibold text-vscode-sm text-[var(--vscode-text-primary)]">
            {label}
          </span>
          {desc && (
            <span className="text-vscode-xs text-[var(--vscode-text-secondary)] mt-1">
              {desc}
            </span>
          )}
        </div>
      </motion.div>
    </Link>
  );
}

interface StatCardProps {
  label: string;
  value: string;
  sub: string;
  icon: React.ReactNode;
  delay: number;
}

function StatCard({ label, value, sub, icon, delay }: StatCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
      className="flex items-center gap-4 p-4 rounded-lg bg-[var(--vscode-card-bg)] border border-[var(--vscode-border)] hover:border-white/15 hover:bg-white/[0.04] transition-[background-color,border-color] duration-150 group"
    >
      <div className="p-2.5 rounded-md bg-[var(--vscode-accent)]/10 text-[var(--vscode-accent)] flex-shrink-0">
        {icon}
      </div>
      <div className="flex flex-col min-w-0">
        <span className="text-xl md:text-2xl font-bold tabular-nums text-[var(--vscode-text-primary)] leading-none mb-1.5">
          {value}
        </span>
        <span className="text-[10px] text-[var(--vscode-text-secondary)] uppercase tracking-wider font-mono truncate">
          {label}
        </span>
      </div>
    </motion.div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Redesigned Welcome Page Component
// ─────────────────────────────────────────────────────────────────────────────

const statIcons = [
  <Briefcase size={20} key="briefcase" />,
  <Layers size={20} key="layers" />,
  <BarChart3 size={20} key="barchart" />,
  <Globe size={20} key="globe" />,
];

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.08 },
  },
};

const itemVariants = {
  hidden: { y: 15, opacity: 0 },
  visible: {
    y: 0,
    opacity: 1,
    transition: { type: "spring", stiffness: 120, damping: 18 },
  },
};

export default function HomeClient() {
  const { recentPages } = useRecentPagesContext();
  const { setShowTerminal, setShowAIChat, setUnreadAIChat } = useLayout();

  const featuredProjects = projects.filter((p) => p.featured).slice(0, 4);

  // Dynamic paragraph rendering for the bio (splitting on sentences for clear scannability)
  const bioParagraphs = personalInfo.bio
    .split(/(?<=\.)\s+/)
    .filter((p) => p.trim().length > 0);

  return (
    <div className="max-w-6xl mx-auto p-4 sm:p-6 lg:p-8 pb-24 md:pb-8 mobile-safe-bottom font-sans">
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="space-y-8"
      >
        {/* Header Section */}
        <motion.header variants={itemVariants} className="relative z-10">
          <div className="flex flex-col gap-6 p-6 sm:p-8 glass-panel border border-[var(--vscode-border)] rounded-xl relative overflow-hidden">
            <div className="z-10 flex flex-col sm:flex-row items-start gap-5 sm:gap-6 w-full min-w-0">
              {/* Profile Avatar */}
              <div className="relative flex-shrink-0">
                <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full overflow-hidden border border-white/15">
                  <Image
                    src="/img/profile.jpg"
                    alt={personalInfo.name}
                    width={96}
                    height={96}
                    className="object-cover w-full h-full"
                    priority
                  />
                </div>
                <span className="absolute bottom-0.5 right-0.5 w-3.5 h-3.5 bg-emerald-400 rounded-full border-2 border-[var(--vscode-editor-background)]" title="Available for projects" />
              </div>

              {/* Bio & Details */}
              <div className="min-w-0 flex-1 space-y-3">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-mono text-[var(--vscode-text-secondary)]">
                  <span className="inline-flex items-center gap-1.5 text-emerald-400">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                    Available for collaboration
                  </span>
                  <span className="text-white/20">·</span>
                  <span>Dhaka, Bangladesh</span>
                </div>
                <div>
                  <h1 className="text-3xl sm:text-4xl font-bold text-[var(--vscode-text-primary)] tracking-tight leading-tight">
                    {personalInfo.name}
                  </h1>
                  <p className="text-vscode-sm sm:text-vscode-base text-[var(--vscode-accent)] font-medium font-mono mt-1">
                    {personalInfo.title}
                  </p>
                </div>
                {/* Properly structured paragraph blocks - full width */}
                <div className="space-y-2.5 text-vscode-sm text-[var(--vscode-text-body)] leading-relaxed w-full max-w-3xl [text-wrap:pretty]">
                  {bioParagraphs.map((para, idx) => (
                    <p key={idx}>{para}</p>
                  ))}
                </div>
              </div>
            </div>

            {/* Quick Link Actions */}
            <div className="z-10 flex flex-row items-center justify-between gap-4 flex-wrap pt-5 border-t border-white/5 w-full">
              <div className="flex items-center gap-3 flex-wrap">
                <SocialLinks />
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <Link
                  href="/experience"
                  onClick={() => soundFx.playTabSwitch()}
                  className="min-h-[40px] sm:min-h-0 flex items-center px-3 py-2 text-xs font-mono text-[var(--vscode-text-primary)] bg-white/[0.04] hover:bg-white/[0.08] border border-[var(--vscode-border)] rounded-md transition-colors"
                >
                  Experience
                </Link>
                <Link
                  href="/projects"
                  onClick={() => soundFx.playTabSwitch()}
                  className="min-h-[40px] sm:min-h-0 flex items-center px-3 py-2 text-xs font-mono text-[var(--vscode-text-primary)] bg-white/[0.04] hover:bg-white/[0.08] border border-[var(--vscode-border)] rounded-md transition-colors"
                >
                  Projects
                </Link>
                <Link
                  href="/skills"
                  onClick={() => soundFx.playTabSwitch()}
                  className="min-h-[40px] sm:min-h-0 flex items-center px-3 py-2 text-xs font-mono text-[var(--vscode-text-primary)] bg-white/[0.04] hover:bg-white/[0.08] border border-[var(--vscode-border)] rounded-md transition-colors"
                >
                  Skills
                </Link>
                <a
                  href={personalInfo.resumeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[40px] sm:min-h-0 flex items-center gap-2 px-4 py-2 bg-[var(--vscode-accent)] text-[#0d1117] font-semibold text-xs font-mono rounded-md hover:opacity-90 active:scale-[0.98] transition-[opacity,transform] duration-150"
                >
                  <Download size={14} />
                  Download Resume
                </a>
              </div>
            </div>
          </div>
        </motion.header>

        {/* Stats Grid */}
        <motion.div variants={itemVariants} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {metrics.map((metric, i) => (
            <StatCard
              key={metric.label}
              label={metric.label}
              value={metric.value}
              sub={metric.sub}
              icon={statIcons[i]}
              delay={0.15 + i * 0.08}
            />
          ))}
        </motion.div>

        {/* Forward Deployed Engineering (FDE) Execution Model */}
        <motion.div
          variants={itemVariants}
          className="glass-panel border border-[var(--vscode-border)] p-6 sm:p-8 rounded-xl"
        >
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-5 border-b border-white/5">
            <div>
              <span className="text-[11px] font-mono text-[var(--vscode-text-secondary)] uppercase tracking-wider">
                Operational Mindset · FDE Playbook
              </span>
              <h2 className="text-xl sm:text-2xl font-bold text-[var(--vscode-text-primary)] mt-1 tracking-tight">
                Forward Deployed Engineering: From Friction to Production
              </h2>
            </div>
            <span className="text-[11px] font-mono text-[var(--vscode-accent)] self-start sm:self-auto">
              Domain Immersion → Rapid Code → Real ROI
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-5">
            {/* Pillar 1 */}
            <div className="glass-card p-5 rounded-lg border border-[var(--vscode-border)] flex flex-col justify-between space-y-3">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono font-semibold text-[var(--vscode-accent)]">01</span>
                  <Target size={16} className="text-[var(--vscode-text-secondary)]" />
                </div>
                <h3 className="text-vscode-sm font-semibold text-[var(--vscode-text-primary)]">
                  Domain Immersion
                </h3>
                <p className="text-vscode-xs text-[var(--vscode-text-body)] leading-relaxed [text-wrap:pretty]">
                  Working with stakeholders directly to audit live operational data, find bottlenecks, and turn business problems into clear technical specs.
                </p>
              </div>
              <span className="text-[10px] font-mono text-[var(--vscode-text-secondary)] uppercase tracking-wider">
                Root-Cause Scoping
              </span>
            </div>

            {/* Pillar 2 */}
            <div className="glass-card p-5 rounded-lg border border-[var(--vscode-border)] flex flex-col justify-between space-y-3">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono font-semibold text-[var(--vscode-accent)]">02</span>
                  <Cpu size={16} className="text-[var(--vscode-text-secondary)]" />
                </div>
                <h3 className="text-vscode-sm font-semibold text-[var(--vscode-text-primary)]">
                  Rapid Production Code
                </h3>
                <p className="text-vscode-xs text-[var(--vscode-text-body)] leading-relaxed [text-wrap:pretty]">
                  Shipping Next.js apps, automated SQL pipelines, and RAG/bot workflows quickly, tested against live production data.
                </p>
              </div>
              <span className="text-[10px] font-mono text-[var(--vscode-text-secondary)] uppercase tracking-wider">
                Working Software in Days
              </span>
            </div>

            {/* Pillar 3 */}
            <div className="glass-card p-5 rounded-lg border border-[var(--vscode-border)] flex flex-col justify-between space-y-3">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono font-semibold text-[var(--vscode-accent)]">03</span>
                  <BarChart3 size={16} className="text-[var(--vscode-text-secondary)]" />
                </div>
                <h3 className="text-vscode-sm font-semibold text-[var(--vscode-text-primary)]">
                  Quantifiable ROI & Handoff
                </h3>
                <p className="text-vscode-xs text-[var(--vscode-text-body)] leading-relaxed [text-wrap:pretty]">
                  Building live dashboards in Power BI and Tableau plus automated reporting so non-technical teams can act on the numbers without waiting on analysts.
                </p>
              </div>
              <span className="text-[10px] font-mono text-[var(--vscode-text-secondary)] uppercase tracking-wider">
                Measurable Enterprise Value
              </span>
            </div>
          </div>
        </motion.div>

        {/* GitHub Activity Feed */}
        <motion.div variants={itemVariants} className="w-full">
          <GitHubFeed />
        </motion.div>

        {/* Featured Projects Mini-Gallery */}
        <motion.div
          variants={itemVariants}
          className="glass-panel border border-[var(--vscode-border)] p-6 rounded-2xl"
        >
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2">
              <Folder size={18} className="text-[var(--vscode-accent)]" />
              <h3 className="text-[10px] font-bold uppercase tracking-wider text-[var(--vscode-text-primary)] font-mono">
                Featured Projects
              </h3>
            </div>
            <Link
              href="/projects"
              className="text-[10px] font-mono uppercase tracking-widest text-[var(--vscode-accent)] hover:text-[var(--vscode-text-linkHover)] transition-colors flex items-center gap-1"
            >
              View All <ChevronRight size={12} />
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
            {featuredProjects.map((project) => (
              <Link
                key={project.id}
                href={`/projects/${project.id}`}
                onClick={() => soundFx.playTabSwitch()}
                className="group relative aspect-video rounded-lg overflow-hidden border border-[var(--vscode-border)] hover:border-white/25 transition-colors"
              >
                <Image
                  src={project.image}
                  alt={project.title}
                  fill
                  placeholder="blur"
                  blurDataURL="data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxMCIgaGVpZ2h0PSI2Ij48cmVjdCB3aWR0aD0iMTAiIGhlaWdodD0iNiIgZmlsbD0iIzFhMWExYSIvPjwvc3ZnPg=="
                  className="object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/60 to-black/10 opacity-95 group-hover:opacity-100 transition-opacity" />
                <div className="absolute bottom-0 left-0 right-0 p-3">
                  <p className="text-white text-[11px] font-semibold truncate drop-shadow-sm">{project.title}</p>
                  <p className="text-white/80 text-[9px] font-mono truncate">
                    {project.technologies.slice(0, 2).join(" · ")}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </motion.div>

        {/* Testimonials */}
        {testimonials && testimonials.length > 0 && (
          <motion.div
            variants={itemVariants}
            className="glass-panel border border-[var(--vscode-border)] p-6 rounded-2xl"
          >
            <div className="flex items-center gap-2 mb-5">
              <Quote size={18} className="text-[var(--vscode-accent)]" />
              <h3 className="text-[10px] font-bold uppercase tracking-wider text-[var(--vscode-text-primary)] font-mono">
                Testimonials
              </h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {testimonials.map((t, i) => (
                <div
                  key={i}
                  className="p-4 rounded-xl bg-white/[0.02] border border-white/5 hover:border-[var(--vscode-accent)]/20 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-black/20 transition-all duration-300"
                >
                  <p className="text-vscode-sm text-[var(--vscode-text-body)] leading-relaxed italic mb-3">
                    &ldquo;{t.quote}&rdquo;
                  </p>
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-full bg-[var(--vscode-accent)]/10 flex items-center justify-center flex-shrink-0 border border-[var(--vscode-accent)]/20">
                      <span className="text-[10px] font-bold text-[var(--vscode-accent)]">
                        {t.name.charAt(0)}
                      </span>
                    </div>
                    <div>
                      <p className="text-vscode-sm font-bold text-[var(--vscode-text-primary)]">{t.name}</p>
                      <p className="text-[9px] text-[var(--vscode-text-secondary)] font-mono">{t.role}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}

      </motion.div>
    </div>
  );
}
