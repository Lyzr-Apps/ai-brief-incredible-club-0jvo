'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { copyToClipboard } from '@/lib/clipboard'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { Separator } from '@/components/ui/separator'
import { format, isToday, isYesterday } from 'date-fns'
import {
  HiOutlineNewspaper,
  HiOutlineMagnifyingGlass,
  HiOutlineUser,
  HiOutlineCommandLine,
  HiOutlineBookmark,
  HiBookmark,
  HiOutlineArrowTopRightOnSquare,
  HiOutlineShare,
  HiOutlineChevronLeft,
  HiOutlineXMark,
  HiOutlineSparkles,
  HiOutlineCheck,
  HiOutlineClock,
  HiOutlineBell,
  HiOutlineInformationCircle,
  HiOutlineGlobeAlt,
  HiOutlineFlag,
  HiOutlineUserGroup,
  HiOutlineBolt,
} from 'react-icons/hi2'

// ─── Types ────────────────────────────────────────────────────────────────────

interface Briefing {
  id: string
  headline: string
  summary: string
  category: string
  impact_level: string
  global_impact: string
  india_relevance: string
  who_should_care: string[]
  action_item: string
  source_url: string
  generated_at: string
  published_at: string
  saved: boolean
}

type TabId = 'briefing' | 'intel' | 'access' | 'admin'

// ─── Constants ────────────────────────────────────────────────────────────────

const BRIEFING_AGENT_ID = '69a1c8f464718f82ff22f394'

const CATEGORIES = [
  'Infrastructure',
  'Regulatory',
  'Market Data',
  'Tech & Innovation',
  'Policy',
  'Product Launches',
] as const

const IMPACT_LEVELS = ['CRITICAL', 'HIGH', 'MED', 'LOW'] as const

const STORAGE_KEY_BRIEFINGS = 'outpaced_briefings'
const STORAGE_KEY_NOTIFICATIONS = 'outpaced_notifications'

// ─── Sample Data ──────────────────────────────────────────────────────────────

function getSampleBriefings(): Briefing[] {
  const now = Date.now()
  return [
    {
      id: 'sample-1',
      headline: 'OpenAI Launches GPT-5 with Real-Time Reasoning',
      summary: 'OpenAI has released GPT-5 with significantly improved real-time reasoning capabilities, marking a major leap in large language model performance across coding, analysis, and creative tasks.',
      category: 'Product Launches',
      impact_level: 'CRITICAL',
      global_impact: 'GPT-5 sets a new benchmark for AI capabilities, forcing competitors to accelerate their roadmaps. Enterprise AI adoption is expected to surge as reasoning accuracy improves by 40% over GPT-4.',
      india_relevance: 'Indian SaaS companies building on OpenAI APIs will see immediate capability upgrades. Startups like Ola Krutrim and Sarvam AI face increased competitive pressure. Indian enterprises currently evaluating AI adoption now have stronger ROI arguments.',
      who_should_care: ['Founders', 'Developers', 'SMB Operators'],
      action_item: 'If you are building on OpenAI APIs, test your existing prompts against GPT-5 this week. Performance gains may allow you to simplify prompt chains and reduce token costs.',
      source_url: 'https://openai.com/blog',
      generated_at: new Date(now).toISOString(),
      published_at: new Date(now).toISOString(),
      saved: false,
    },
    {
      id: 'sample-2',
      headline: 'India Proposes AI Governance Framework Draft',
      summary: 'MeitY has released a draft AI governance framework proposing risk-based regulation, mandatory disclosure requirements for high-risk AI systems, and a new AI safety board.',
      category: 'Regulatory',
      impact_level: 'HIGH',
      global_impact: 'India joins the EU and US in formalizing AI governance. The risk-based approach signals a pragmatic middle ground that could influence other developing nations regulatory strategies.',
      india_relevance: 'Indian AI startups will need compliance readiness for high-risk categories including healthcare, finance, and hiring. The framework creates opportunity for RegTech and AI audit startups. Deadline for public comments is 60 days.',
      who_should_care: ['Founders', 'Developers', 'Investors'],
      action_item: 'Review the MeitY draft framework and assess whether your AI product falls under the high-risk category. Submit feedback during the public comment period if applicable.',
      source_url: 'https://meity.gov.in',
      generated_at: new Date(now - 86400000).toISOString(),
      published_at: new Date(now - 86400000).toISOString(),
      saved: false,
    },
    {
      id: 'sample-3',
      headline: 'Anthropic Raises $3B at $18B Valuation',
      summary: 'Anthropic has closed a $3 billion funding round led by Google and Spark Capital, pushing its valuation to $18 billion and intensifying the AI infrastructure investment race.',
      category: 'Market Data',
      impact_level: 'MED',
      global_impact: 'The funding round signals sustained investor confidence in foundation model companies despite market concerns about AI profitability timelines. Competition with OpenAI and Google DeepMind intensifies.',
      india_relevance: 'Indian VCs are watching global AI valuations to benchmark domestic AI startups. Anthropic expansion could bring more Claude API availability in India. Indian developers building on Claude should expect improved enterprise features.',
      who_should_care: ['Founders', 'Investors'],
      action_item: 'If evaluating AI APIs for your product, compare Claude latest models against GPT-4 for your specific use case. Anthropic new funding may accelerate feature releases.',
      source_url: 'https://anthropic.com',
      generated_at: new Date(now - 172800000).toISOString(),
      published_at: new Date(now - 172800000).toISOString(),
      saved: false,
    },
  ]
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatBriefingDate(dateStr: string): string {
  try {
    const d = new Date(dateStr)
    if (isNaN(d.getTime())) return 'Unknown date'
    if (isToday(d)) return `Today, ${format(d, 'h:mm a')}`
    if (isYesterday(d)) return `Yesterday, ${format(d, 'h:mm a')}`
    return format(d, 'MMM d, yyyy')
  } catch {
    return 'Unknown date'
  }
}

function getImpactClasses(level: string): string {
  switch (level?.toUpperCase()) {
    case 'CRITICAL':
      return 'bg-red-900/50 text-red-300 border-red-700'
    case 'HIGH':
      return 'bg-amber-900/50 text-amber-300 border-amber-700'
    case 'MED':
      return 'bg-blue-900/50 text-blue-300 border-blue-700'
    case 'LOW':
      return 'bg-gray-800/50 text-gray-400 border-gray-600'
    default:
      return 'bg-gray-800/50 text-gray-400 border-gray-600'
  }
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### '))
          return (
            <h4 key={i} className="font-semibold text-sm mt-3 mb-1">
              {line.slice(4)}
            </h4>
          )
        if (line.startsWith('## '))
          return (
            <h3 key={i} className="font-semibold text-base mt-3 mb-1">
              {line.slice(3)}
            </h3>
          )
        if (line.startsWith('# '))
          return (
            <h2 key={i} className="font-bold text-lg mt-4 mb-2">
              {line.slice(2)}
            </h2>
          )
        if (line.startsWith('- ') || line.startsWith('* '))
          return (
            <li key={i} className="ml-4 list-disc text-sm">
              {formatInline(line.slice(2))}
            </li>
          )
        if (/^\d+\.\s/.test(line))
          return (
            <li key={i} className="ml-4 list-decimal text-sm">
              {formatInline(line.replace(/^\d+\.\s/, ''))}
            </li>
          )
        if (!line.trim()) return <div key={i} className="h-1" />
        return (
          <p key={i} className="text-sm">
            {formatInline(line)}
          </p>
        )
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <strong key={i} className="font-semibold">
        {part}
      </strong>
    ) : (
      part
    )
  )
}

// ─── ErrorBoundary ────────────────────────────────────────────────────────────

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button
              onClick={() => this.setState({ hasError: false, error: '' })}
              className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm"
            >
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ─── BriefingCard Component ───────────────────────────────────────────────────

function BriefingCard({
  briefing,
  onOpen,
  onToggleSave,
}: {
  briefing: Briefing
  onOpen: (b: Briefing) => void
  onToggleSave: (id: string) => void
}) {
  return (
    <div
      onClick={() => onOpen(briefing)}
      className="glass-card rounded-xl p-4 cursor-pointer transition-all duration-300 hover:scale-[1.01] hover:shadow-lg hover:shadow-green-900/10"
    >
      <div className="flex items-center gap-2 mb-3">
        <span className="font-mono text-[10px] uppercase tracking-widest px-2 py-0.5 rounded border border-accent/40 text-accent">
          {briefing?.category ?? 'Uncategorized'}
        </span>
        <span className={cn('text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded border', getImpactClasses(briefing?.impact_level ?? 'LOW'))}>
          {briefing?.impact_level ?? 'LOW'}
        </span>
        <span className="ml-auto text-[10px] font-mono text-muted-foreground">
          {formatBriefingDate(briefing?.generated_at ?? '')}
        </span>
      </div>
      <h3 className="font-semibold text-base leading-snug mb-2 text-foreground">
        {briefing?.headline ?? 'Untitled'}
      </h3>
      <p className="text-sm text-muted-foreground line-clamp-3 mb-3">
        {briefing?.summary ?? ''}
      </p>
      <div className="flex items-center gap-2">
        {briefing?.source_url ? (
          <button
            onClick={(e) => {
              e.stopPropagation()
              window.open(briefing.source_url, '_blank', 'noopener,noreferrer')
            }}
            className="flex items-center gap-1 text-[11px] font-mono text-muted-foreground hover:text-accent transition-colors"
          >
            <HiOutlineArrowTopRightOnSquare className="w-3.5 h-3.5" />
            Source
          </button>
        ) : null}
        <button
          onClick={(e) => {
            e.stopPropagation()
            onToggleSave(briefing.id)
          }}
          className="ml-auto text-muted-foreground hover:text-accent transition-colors"
        >
          {briefing?.saved ? (
            <HiBookmark className="w-4 h-4 text-accent" />
          ) : (
            <HiOutlineBookmark className="w-4 h-4" />
          )}
        </button>
      </div>
    </div>
  )
}

// ─── DetailView Component ─────────────────────────────────────────────────────

function DetailView({
  briefing,
  onClose,
  onToggleSave,
}: {
  briefing: Briefing
  onClose: () => void
  onToggleSave: (id: string) => void
}) {
  const [copied, setCopied] = useState(false)

  const handleShare = async () => {
    const text = `${briefing?.headline ?? ''}\n\n${briefing?.summary ?? ''}\n\nSource: ${briefing?.source_url ?? ''}`
    const success = await copyToClipboard(text)
    if (success) {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-background">
      <ScrollArea className="h-full">
        <div className="max-w-[480px] mx-auto px-4 py-4 pb-8">
          {/* Header */}
          <div className="flex items-center gap-3 mb-6">
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-secondary transition-colors"
            >
              <HiOutlineChevronLeft className="w-5 h-5 text-foreground" />
            </button>
            <span className="text-sm font-mono text-muted-foreground uppercase tracking-wider">
              Briefing Detail
            </span>
            <div className="ml-auto flex items-center gap-2">
              <button
                onClick={handleShare}
                className="p-1.5 rounded-lg hover:bg-secondary transition-colors text-muted-foreground hover:text-foreground"
              >
                {copied ? (
                  <HiOutlineCheck className="w-5 h-5 text-accent" />
                ) : (
                  <HiOutlineShare className="w-5 h-5" />
                )}
              </button>
              <button
                onClick={() => onToggleSave(briefing.id)}
                className="p-1.5 rounded-lg hover:bg-secondary transition-colors"
              >
                {briefing?.saved ? (
                  <HiBookmark className="w-5 h-5 text-accent" />
                ) : (
                  <HiOutlineBookmark className="w-5 h-5 text-muted-foreground" />
                )}
              </button>
            </div>
          </div>

          {/* Category + Impact */}
          <div className="flex items-center gap-2 mb-4">
            <span className="font-mono text-[10px] uppercase tracking-widest px-2 py-0.5 rounded border border-accent/40 text-accent">
              {briefing?.category ?? 'Uncategorized'}
            </span>
            <span className={cn('text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded border', getImpactClasses(briefing?.impact_level ?? 'LOW'))}>
              {briefing?.impact_level ?? 'LOW'}
            </span>
          </div>

          {/* Headline */}
          <h1 className="text-xl font-bold leading-tight mb-3 text-foreground">
            {briefing?.headline ?? 'Untitled'}
          </h1>

          {/* Timestamp */}
          <div className="flex items-center gap-1.5 text-xs font-mono text-muted-foreground mb-6">
            <HiOutlineClock className="w-3.5 h-3.5" />
            {formatBriefingDate(briefing?.generated_at ?? '')}
          </div>

          {/* Summary */}
          <div className="mb-6">
            <div className="text-sm text-foreground/90 leading-relaxed">
              {renderMarkdown(briefing?.summary ?? '')}
            </div>
          </div>

          <Separator className="mb-6 bg-border" />

          {/* Global Impact */}
          {(briefing?.global_impact ?? '').length > 0 && (
            <div className="mb-6">
              <div className="flex items-center gap-2 mb-2">
                <HiOutlineGlobeAlt className="w-4 h-4 text-accent" />
                <h2 className="text-sm font-semibold uppercase tracking-wider text-foreground">
                  Global Impact
                </h2>
              </div>
              <div className="border-l-2 border-accent/50 pl-4">
                <div className="text-sm text-muted-foreground leading-relaxed">
                  {renderMarkdown(briefing?.global_impact ?? '')}
                </div>
              </div>
            </div>
          )}

          {/* India Relevance */}
          {(briefing?.india_relevance ?? '').length > 0 && (
            <div className="mb-6">
              <div className="flex items-center gap-2 mb-2">
                <HiOutlineFlag className="w-4 h-4 text-amber-400" />
                <h2 className="text-sm font-semibold uppercase tracking-wider text-foreground">
                  Why India
                </h2>
              </div>
              <div className="border-l-2 border-amber-500/50 pl-4">
                <div className="text-sm text-muted-foreground leading-relaxed">
                  {renderMarkdown(briefing?.india_relevance ?? '')}
                </div>
              </div>
            </div>
          )}

          {/* Who Should Care */}
          <div className="mb-6">
            <div className="flex items-center gap-2 mb-3">
              <HiOutlineUserGroup className="w-4 h-4 text-blue-400" />
              <h2 className="text-sm font-semibold uppercase tracking-wider text-foreground">
                Who Should Care
              </h2>
            </div>
            <div className="flex flex-wrap gap-2">
              {Array.isArray(briefing?.who_should_care) && briefing.who_should_care.length > 0 ? (
                briefing.who_should_care.map((person, idx) => (
                  <span
                    key={idx}
                    className="text-xs font-mono px-2.5 py-1 rounded-full bg-secondary text-secondary-foreground border border-border"
                  >
                    {person}
                  </span>
                ))
              ) : (
                <span className="text-xs text-muted-foreground">No audience specified</span>
              )}
            </div>
          </div>

          {/* Action Item */}
          {(briefing?.action_item ?? '').length > 0 && (
            <div className="mb-6">
              <div className="flex items-center gap-2 mb-2">
                <HiOutlineBolt className="w-4 h-4 text-accent" />
                <h2 className="text-sm font-semibold uppercase tracking-wider text-foreground">
                  Action Item
                </h2>
              </div>
              <div className="glass-card rounded-lg p-4 border-l-2 border-accent">
                <div className="text-sm text-foreground/90 leading-relaxed">
                  {renderMarkdown(briefing?.action_item ?? '')}
                </div>
              </div>
            </div>
          )}

          {/* Source */}
          {briefing?.source_url ? (
            <a
              href={briefing.source_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-sm font-mono text-accent hover:underline"
            >
              <HiOutlineArrowTopRightOnSquare className="w-4 h-4" />
              View Source
            </a>
          ) : null}
        </div>
      </ScrollArea>
    </div>
  )
}

// ─── BriefingFeed Component ───────────────────────────────────────────────────

function BriefingFeed({
  briefings,
  onOpen,
  onToggleSave,
}: {
  briefings: Briefing[]
  onOpen: (b: Briefing) => void
  onToggleSave: (id: string) => void
}) {
  const sortedBriefings = [...briefings].sort(
    (a, b) => new Date(b?.published_at ?? 0).getTime() - new Date(a?.published_at ?? 0).getTime()
  )

  if (sortedBriefings.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center px-6">
        <HiOutlineNewspaper className="w-12 h-12 text-muted-foreground/40 mb-4" />
        <p className="text-sm text-muted-foreground mb-1">No briefings yet today.</p>
        <p className="text-xs text-muted-foreground/60">
          Check back soon or generate one from the Admin panel.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-3 pb-4">
      {sortedBriefings.map((b, idx) => (
        <div key={b?.id ?? idx} style={{ animationDelay: `${idx * 80}ms` }} className="opacity-0 animate-fade-in-up">
          <BriefingCard briefing={b} onOpen={onOpen} onToggleSave={onToggleSave} />
        </div>
      ))}
    </div>
  )
}

// ─── AdminPanel Component ─────────────────────────────────────────────────────

function AdminPanel({
  onPublish,
  activeAgentId,
  setActiveAgentId,
}: {
  onPublish: (b: Briefing) => void
  activeAgentId: string | null
  setActiveAgentId: (id: string | null) => void
}) {
  const [topic, setTopic] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [preview, setPreview] = useState<Briefing | null>(null)
  const [publishSuccess, setPublishSuccess] = useState(false)
  const [editCategory, setEditCategory] = useState('')
  const [editImpact, setEditImpact] = useState('')

  const handleGenerate = async () => {
    if (!topic.trim()) return
    setLoading(true)
    setError(null)
    setPreview(null)
    setPublishSuccess(false)
    setActiveAgentId(BRIEFING_AGENT_ID)

    try {
      const result = await callAIAgent(topic.trim(), BRIEFING_AGENT_ID)
      if (result.success && result?.response?.result) {
        const r = result.response.result
        const briefing: Briefing = {
          id: crypto.randomUUID(),
          headline: r?.headline ?? 'Untitled',
          summary: r?.summary ?? '',
          category: r?.category ?? 'Tech & Innovation',
          impact_level: r?.impact_level ?? 'MED',
          global_impact: r?.global_impact ?? '',
          india_relevance: r?.india_relevance ?? '',
          who_should_care: Array.isArray(r?.who_should_care) ? r.who_should_care : [],
          action_item: r?.action_item ?? '',
          source_url: r?.source_url ?? '',
          generated_at: r?.generated_at ?? new Date().toISOString(),
          published_at: new Date().toISOString(),
          saved: false,
        }
        setPreview(briefing)
        setEditCategory(briefing.category)
        setEditImpact(briefing.impact_level)
      } else {
        setError(result?.error ?? result?.response?.message ?? 'Failed to generate briefing. Please try again.')
      }
    } catch {
      setError('Network error. Please check your connection.')
    } finally {
      setLoading(false)
      setActiveAgentId(null)
    }
  }

  const handlePublish = () => {
    if (!preview) return
    const updated: Briefing = { ...preview, category: editCategory, impact_level: editImpact }
    onPublish(updated)
    setPublishSuccess(true)
    setTimeout(() => {
      setPreview(null)
      setPublishSuccess(false)
      setTopic('')
    }, 2000)
  }

  return (
    <div className="space-y-4 pb-4">
      {/* Input area */}
      <div className="glass-card rounded-xl p-4">
        <div className="flex items-center gap-2 mb-3">
          <HiOutlineCommandLine className="w-4 h-4 text-accent" />
          <h2 className="text-sm font-mono uppercase tracking-wider text-foreground">
            Generate Briefing
          </h2>
        </div>
        <Textarea
          placeholder="Enter AI news topic or paste article URL..."
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          rows={3}
          className="bg-background/60 border-border text-foreground placeholder:text-muted-foreground/50 resize-none font-mono text-sm mb-3"
        />
        <Button
          onClick={handleGenerate}
          disabled={loading || !topic.trim()}
          className="w-full bg-accent text-accent-foreground hover:bg-accent/90 font-mono uppercase tracking-wider text-xs h-10"
        >
          {loading ? (
            <span className="flex items-center gap-2">
              <span className="w-4 h-4 border-2 border-accent-foreground/30 border-t-accent-foreground rounded-full animate-spin" />
              Generating...
            </span>
          ) : (
            <span className="flex items-center gap-2">
              <HiOutlineSparkles className="w-4 h-4" />
              Generate Briefing
            </span>
          )}
        </Button>
      </div>

      {/* Loading skeleton */}
      {loading && (
        <div className="glass-card rounded-xl p-4 space-y-3">
          <div className="flex gap-2">
            <div className="skeleton-shimmer h-4 w-24 rounded" />
            <div className="skeleton-shimmer h-4 w-16 rounded" />
          </div>
          <div className="skeleton-shimmer h-5 w-full rounded" />
          <div className="skeleton-shimmer h-5 w-3/4 rounded" />
          <div className="skeleton-shimmer h-16 w-full rounded" />
          <div className="skeleton-shimmer h-12 w-full rounded" />
          <div className="skeleton-shimmer h-12 w-full rounded" />
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="glass-card rounded-xl p-4 border border-red-800/50">
          <p className="text-sm text-red-400">{error}</p>
        </div>
      )}

      {/* Preview */}
      {preview && !publishSuccess && (
        <div className="glass-card rounded-xl p-4 space-y-4 animate-fade-in-up">
          <div className="flex items-center gap-2 mb-1">
            <HiOutlineSparkles className="w-4 h-4 text-accent" />
            <h3 className="text-sm font-mono uppercase tracking-wider text-accent">
              Preview
            </h3>
          </div>

          {/* Editable Category */}
          <div>
            <Label className="text-xs font-mono text-muted-foreground uppercase tracking-wider mb-1.5 block">
              Category
            </Label>
            <div className="flex flex-wrap gap-1.5">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setEditCategory(cat)}
                  className={cn(
                    'text-[10px] font-mono uppercase tracking-wider px-2 py-1 rounded border transition-colors',
                    editCategory === cat
                      ? 'border-accent text-accent bg-accent/10'
                      : 'border-border text-muted-foreground hover:border-muted-foreground'
                  )}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Editable Impact */}
          <div>
            <Label className="text-xs font-mono text-muted-foreground uppercase tracking-wider mb-1.5 block">
              Impact Level
            </Label>
            <div className="flex gap-1.5">
              {IMPACT_LEVELS.map((lvl) => (
                <button
                  key={lvl}
                  onClick={() => setEditImpact(lvl)}
                  className={cn(
                    'text-[10px] font-mono uppercase tracking-wider px-2.5 py-1 rounded border transition-colors',
                    editImpact === lvl
                      ? getImpactClasses(lvl)
                      : 'border-border text-muted-foreground hover:border-muted-foreground'
                  )}
                >
                  {lvl}
                </button>
              ))}
            </div>
          </div>

          <Separator className="bg-border" />

          {/* Preview fields */}
          <div>
            <h3 className="text-base font-semibold text-foreground mb-1">
              {preview?.headline ?? 'Untitled'}
            </h3>
            <div className="text-sm text-muted-foreground leading-relaxed">
              {renderMarkdown(preview?.summary ?? '')}
            </div>
          </div>

          {(preview?.global_impact ?? '').length > 0 && (
            <div>
              <div className="flex items-center gap-1.5 mb-1">
                <HiOutlineGlobeAlt className="w-3.5 h-3.5 text-accent" />
                <span className="text-xs font-mono uppercase tracking-wider text-muted-foreground">
                  Global Impact
                </span>
              </div>
              <div className="text-xs text-muted-foreground/80 leading-relaxed border-l-2 border-accent/30 pl-3">
                {renderMarkdown(preview?.global_impact ?? '')}
              </div>
            </div>
          )}

          {(preview?.india_relevance ?? '').length > 0 && (
            <div>
              <div className="flex items-center gap-1.5 mb-1">
                <HiOutlineFlag className="w-3.5 h-3.5 text-amber-400" />
                <span className="text-xs font-mono uppercase tracking-wider text-muted-foreground">
                  India Relevance
                </span>
              </div>
              <div className="text-xs text-muted-foreground/80 leading-relaxed border-l-2 border-amber-500/30 pl-3">
                {renderMarkdown(preview?.india_relevance ?? '')}
              </div>
            </div>
          )}

          {Array.isArray(preview?.who_should_care) && preview.who_should_care.length > 0 && (
            <div>
              <div className="flex items-center gap-1.5 mb-2">
                <HiOutlineUserGroup className="w-3.5 h-3.5 text-blue-400" />
                <span className="text-xs font-mono uppercase tracking-wider text-muted-foreground">
                  Audience
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {preview.who_should_care.map((p, i) => (
                  <span key={i} className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-secondary text-secondary-foreground border border-border">
                    {p}
                  </span>
                ))}
              </div>
            </div>
          )}

          {(preview?.action_item ?? '').length > 0 && (
            <div>
              <div className="flex items-center gap-1.5 mb-1">
                <HiOutlineBolt className="w-3.5 h-3.5 text-accent" />
                <span className="text-xs font-mono uppercase tracking-wider text-muted-foreground">
                  Action Item
                </span>
              </div>
              <div className="text-xs text-foreground/80 leading-relaxed glass-card rounded-lg p-3 border-l-2 border-accent/50">
                {renderMarkdown(preview?.action_item ?? '')}
              </div>
            </div>
          )}

          {preview?.source_url ? (
            <div className="flex items-center gap-1.5">
              <HiOutlineArrowTopRightOnSquare className="w-3.5 h-3.5 text-muted-foreground" />
              <a
                href={preview.source_url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-mono text-accent hover:underline truncate"
              >
                {preview.source_url}
              </a>
            </div>
          ) : null}

          <Button
            onClick={handlePublish}
            className="w-full bg-accent text-accent-foreground hover:bg-accent/90 font-mono uppercase tracking-wider text-xs h-10"
          >
            <HiOutlineCheck className="w-4 h-4 mr-2" />
            Publish Briefing
          </Button>
        </div>
      )}

      {/* Publish success */}
      {publishSuccess && (
        <div className="glass-card rounded-xl p-4 border border-accent/40 animate-fade-in-up">
          <div className="flex items-center gap-2">
            <HiOutlineCheck className="w-5 h-5 text-accent" />
            <p className="text-sm text-accent font-mono">Briefing published successfully.</p>
          </div>
        </div>
      )}

      {/* Agent status */}
      <div className="glass-card rounded-xl p-3">
        <div className="flex items-center gap-2">
          <div className={cn('w-2 h-2 rounded-full', activeAgentId === BRIEFING_AGENT_ID ? 'bg-accent animate-pulse' : 'bg-muted-foreground/30')} />
          <span className="text-[10px] font-mono text-muted-foreground uppercase tracking-widest">
            Briefing Intelligence Agent
          </span>
          {activeAgentId === BRIEFING_AGENT_ID && (
            <span className="text-[10px] font-mono text-accent ml-auto">Processing...</span>
          )}
        </div>
        <p className="text-[10px] font-mono text-muted-foreground/50 mt-1">
          Perplexity sonar-pro / Web search enabled
        </p>
      </div>
    </div>
  )
}

// ─── IntelSearch Component ────────────────────────────────────────────────────

function IntelSearch({
  briefings,
  onOpen,
  onToggleSave,
}: {
  briefings: Briefing[]
  onOpen: (b: Briefing) => void
  onToggleSave: (id: string) => void
}) {
  const [search, setSearch] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null)

  const filtered = briefings.filter((b) => {
    const matchesSearch =
      !search.trim() ||
      (b?.headline ?? '').toLowerCase().includes(search.toLowerCase()) ||
      (b?.summary ?? '').toLowerCase().includes(search.toLowerCase()) ||
      (b?.category ?? '').toLowerCase().includes(search.toLowerCase())

    const matchesCategory = !selectedCategory || b?.category === selectedCategory

    return matchesSearch && matchesCategory
  })

  const sorted = [...filtered].sort(
    (a, b) => new Date(b?.published_at ?? 0).getTime() - new Date(a?.published_at ?? 0).getTime()
  )

  return (
    <div className="space-y-4 pb-4">
      {/* Search input */}
      <div className="glass-card rounded-xl p-3 flex items-center gap-2">
        <HiOutlineMagnifyingGlass className="w-4 h-4 text-muted-foreground shrink-0" />
        <input
          type="text"
          placeholder="Search briefings..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="bg-transparent border-none outline-none text-sm text-foreground placeholder:text-muted-foreground/50 font-mono w-full"
        />
        {search && (
          <button onClick={() => setSearch('')} className="text-muted-foreground hover:text-foreground">
            <HiOutlineXMark className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Category filters */}
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        <button
          onClick={() => setSelectedCategory(null)}
          className={cn(
            'text-[10px] font-mono uppercase tracking-wider px-2.5 py-1 rounded-full border whitespace-nowrap transition-colors shrink-0',
            !selectedCategory
              ? 'border-accent text-accent bg-accent/10'
              : 'border-border text-muted-foreground hover:border-muted-foreground'
          )}
        >
          All
        </button>
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(selectedCategory === cat ? null : cat)}
            className={cn(
              'text-[10px] font-mono uppercase tracking-wider px-2.5 py-1 rounded-full border whitespace-nowrap transition-colors shrink-0',
              selectedCategory === cat
                ? 'border-accent text-accent bg-accent/10'
                : 'border-border text-muted-foreground hover:border-muted-foreground'
            )}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Results */}
      {sorted.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <HiOutlineMagnifyingGlass className="w-10 h-10 text-muted-foreground/30 mb-3" />
          <p className="text-sm text-muted-foreground mb-1">No results found.</p>
          <p className="text-xs text-muted-foreground/60">Try different keywords or remove filters.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {sorted.map((b, idx) => (
            <div
              key={b?.id ?? idx}
              onClick={() => onOpen(b)}
              className="glass-card rounded-lg p-3 cursor-pointer transition-all duration-200 hover:bg-secondary/30"
            >
              <div className="flex items-start gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-mono text-[9px] uppercase tracking-widest text-accent">
                      {b?.category ?? ''}
                    </span>
                    <span className={cn('text-[9px] font-mono uppercase tracking-wider px-1.5 py-0 rounded border', getImpactClasses(b?.impact_level ?? 'LOW'))}>
                      {b?.impact_level ?? 'LOW'}
                    </span>
                  </div>
                  <h4 className="text-sm font-medium text-foreground leading-snug line-clamp-2">
                    {b?.headline ?? 'Untitled'}
                  </h4>
                  <p className="text-[10px] font-mono text-muted-foreground/60 mt-1">
                    {formatBriefingDate(b?.published_at ?? '')}
                  </p>
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    onToggleSave(b.id)
                  }}
                  className="shrink-0 text-muted-foreground hover:text-accent transition-colors mt-1"
                >
                  {b?.saved ? (
                    <HiBookmark className="w-3.5 h-3.5 text-accent" />
                  ) : (
                    <HiOutlineBookmark className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// ─── AccessPanel Component ────────────────────────────────────────────────────

function AccessPanel({
  briefings,
  onOpen,
  onToggleSave,
}: {
  briefings: Briefing[]
  onOpen: (b: Briefing) => void
  onToggleSave: (id: string) => void
}) {
  const [notificationsEnabled, setNotificationsEnabled] = useState(false)

  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY_NOTIFICATIONS)
      if (stored === 'true') setNotificationsEnabled(true)
    } catch {
      // localStorage not available
    }
  }, [])

  const handleNotificationToggle = (checked: boolean) => {
    setNotificationsEnabled(checked)
    try {
      localStorage.setItem(STORAGE_KEY_NOTIFICATIONS, String(checked))
    } catch {
      // localStorage not available
    }
  }

  const savedBriefings = briefings.filter((b) => b?.saved)

  return (
    <div className="space-y-4 pb-4">
      {/* Profile card */}
      <div className="glass-card rounded-xl p-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-accent/20 flex items-center justify-center">
            <HiOutlineUser className="w-5 h-5 text-accent" />
          </div>
          <div>
            <p className="text-sm font-semibold text-foreground">Outpaced User</p>
            <p className="text-xs font-mono text-muted-foreground">user@outpaced.ai</p>
          </div>
        </div>
      </div>

      {/* Notification Pref */}
      <div className="glass-card rounded-xl p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <HiOutlineBell className="w-4 h-4 text-muted-foreground" />
            <span className="text-sm text-foreground">Daily Notifications</span>
          </div>
          <Switch checked={notificationsEnabled} onCheckedChange={handleNotificationToggle} />
        </div>
        <p className="text-xs text-muted-foreground/60 mt-2 ml-6">
          Receive a push notification when new briefings are published.
        </p>
      </div>

      {/* Saved Briefings */}
      <div>
        <div className="flex items-center gap-2 mb-3 px-1">
          <HiBookmark className="w-4 h-4 text-accent" />
          <h2 className="text-sm font-mono uppercase tracking-wider text-foreground">
            Saved Briefings
          </h2>
          <span className="text-[10px] font-mono text-muted-foreground ml-auto">
            {savedBriefings.length} saved
          </span>
        </div>

        {savedBriefings.length === 0 ? (
          <div className="glass-card rounded-xl p-6 text-center">
            <HiOutlineBookmark className="w-8 h-8 text-muted-foreground/30 mx-auto mb-2" />
            <p className="text-sm text-muted-foreground">No saved briefings yet.</p>
            <p className="text-xs text-muted-foreground/60 mt-1">
              Tap the bookmark icon on any briefing to save it.
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {savedBriefings.map((b, idx) => (
              <div
                key={b?.id ?? idx}
                onClick={() => onOpen(b)}
                className="glass-card rounded-lg p-3 cursor-pointer transition-all duration-200 hover:bg-secondary/30"
              >
                <div className="flex items-start gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-mono text-[9px] uppercase tracking-widest text-accent">
                        {b?.category ?? ''}
                      </span>
                      <span className={cn('text-[9px] font-mono uppercase tracking-wider px-1.5 py-0 rounded border', getImpactClasses(b?.impact_level ?? 'LOW'))}>
                        {b?.impact_level ?? 'LOW'}
                      </span>
                    </div>
                    <h4 className="text-sm font-medium text-foreground leading-snug line-clamp-2">
                      {b?.headline ?? 'Untitled'}
                    </h4>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      onToggleSave(b.id)
                    }}
                    className="shrink-0 text-accent hover:text-foreground transition-colors mt-1"
                  >
                    <HiBookmark className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* About section */}
      <div className="glass-card rounded-xl p-4">
        <div className="flex items-center gap-2 mb-2">
          <HiOutlineInformationCircle className="w-4 h-4 text-muted-foreground" />
          <span className="text-sm font-semibold text-foreground">About</span>
        </div>
        <p className="text-xs text-muted-foreground leading-relaxed">
          Outpaced is an AI intelligence briefing platform designed for builders, founders, and
          developers in India. Stay ahead with curated daily insights on AI developments, policy
          changes, and market movements that matter.
        </p>
        <p className="text-[10px] font-mono text-muted-foreground/40 mt-3">Version 1.0.0</p>
      </div>
    </div>
  )
}

// ─── BottomNav Component ──────────────────────────────────────────────────────

function BottomNav({
  activeTab,
  onTabChange,
}: {
  activeTab: TabId
  onTabChange: (tab: TabId) => void
}) {
  const tabs: { id: TabId; label: string; icon: React.ReactNode }[] = [
    { id: 'briefing', label: 'Briefing', icon: <HiOutlineNewspaper className="w-5 h-5" /> },
    { id: 'intel', label: 'Intel', icon: <HiOutlineMagnifyingGlass className="w-5 h-5" /> },
    { id: 'access', label: 'Access', icon: <HiOutlineUser className="w-5 h-5" /> },
    { id: 'admin', label: 'Admin', icon: <HiOutlineCommandLine className="w-5 h-5" /> },
  ]

  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 bg-background/90 backdrop-blur-lg border-t border-border">
      <div className="max-w-[480px] mx-auto flex items-center justify-around h-16 relative">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => onTabChange(tab.id)}
            className={cn(
              'flex flex-col items-center justify-center gap-0.5 flex-1 h-full transition-colors relative',
              activeTab === tab.id ? 'text-accent' : 'text-muted-foreground hover:text-foreground'
            )}
          >
            {activeTab === tab.id && (
              <div className="absolute top-0 w-8 h-0.5 bg-accent rounded-full" />
            )}
            {tab.icon}
            <span className="text-[9px] font-mono uppercase tracking-widest">{tab.label}</span>
          </button>
        ))}
      </div>
    </div>
  )
}

// ─── Main Page Component ──────────────────────────────────────────────────────

export default function Page() {
  const [activeTab, setActiveTab] = useState<TabId>('briefing')
  const [briefings, setBriefings] = useState<Briefing[]>([])
  const [selectedBriefing, setSelectedBriefing] = useState<Briefing | null>(null)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)
  const [showSample, setShowSample] = useState(false)
  const [mounted, setMounted] = useState(false)
  const [sampleData, setSampleData] = useState<Briefing[]>([])

  // Load from localStorage on mount
  useEffect(() => {
    setMounted(true)
    setSampleData(getSampleBriefings())
    try {
      const stored = localStorage.getItem(STORAGE_KEY_BRIEFINGS)
      if (stored) {
        const parsed = JSON.parse(stored)
        if (Array.isArray(parsed)) {
          setBriefings(parsed)
        }
      }
    } catch {
      // localStorage not available
    }
  }, [])

  // Persist to localStorage whenever briefings change
  useEffect(() => {
    if (!mounted) return
    try {
      localStorage.setItem(STORAGE_KEY_BRIEFINGS, JSON.stringify(briefings))
    } catch {
      // localStorage not available
    }
  }, [briefings, mounted])

  const displayBriefings = showSample
    ? [...briefings, ...sampleData.filter((s) => !briefings.some((b) => b.id === s.id))]
    : briefings

  const toggleSave = useCallback((id: string) => {
    setBriefings((prev) =>
      prev.map((b) => (b.id === id ? { ...b, saved: !b.saved } : b))
    )
    setSelectedBriefing((prev) => {
      if (prev && prev.id === id) {
        return { ...prev, saved: !prev.saved }
      }
      return prev
    })
  }, [])

  const handlePublish = useCallback((b: Briefing) => {
    setBriefings((prev) => [b, ...prev])
  }, [])

  const handleOpenDetail = useCallback((b: Briefing) => {
    setSelectedBriefing(b)
  }, [])

  const handleCloseDetail = useCallback(() => {
    setSelectedBriefing(null)
  }, [])

  // Ensure the detail view reflects current saved state
  const currentDetailBriefing = selectedBriefing
    ? (() => {
        const fromState = displayBriefings.find((b) => b.id === selectedBriefing.id)
        return fromState ?? selectedBriefing
      })()
    : null

  const tabTitles: Record<TabId, string> = {
    briefing: 'Today',
    intel: 'Intel',
    access: 'Profile',
    admin: 'Admin',
  }

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-background text-foreground">
        {/* Detail overlay */}
        {currentDetailBriefing && (
          <DetailView
            briefing={currentDetailBriefing}
            onClose={handleCloseDetail}
            onToggleSave={toggleSave}
          />
        )}

        {/* Header */}
        <header className="sticky top-0 z-30 bg-background/90 backdrop-blur-lg border-b border-border/50">
          <div className="max-w-[480px] mx-auto px-4 py-3 flex items-center justify-between">
            <div>
              <h1 className="font-mono text-sm font-bold tracking-[0.3em] uppercase text-accent">
                OUTPACED
              </h1>
              <p className="font-mono text-[9px] tracking-widest uppercase text-muted-foreground/60">
                {tabTitles[activeTab]}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Label htmlFor="sample-toggle" className="text-[10px] font-mono text-muted-foreground uppercase tracking-wider cursor-pointer">
                Sample
              </Label>
              <Switch
                id="sample-toggle"
                checked={showSample}
                onCheckedChange={setShowSample}
              />
            </div>
          </div>
        </header>

        {/* Content */}
        <main className="max-w-[480px] mx-auto px-4 pt-4 pb-24">
          {activeTab === 'briefing' && (
            <BriefingFeed
              briefings={displayBriefings}
              onOpen={handleOpenDetail}
              onToggleSave={toggleSave}
            />
          )}
          {activeTab === 'intel' && (
            <IntelSearch
              briefings={displayBriefings}
              onOpen={handleOpenDetail}
              onToggleSave={toggleSave}
            />
          )}
          {activeTab === 'access' && (
            <AccessPanel
              briefings={displayBriefings}
              onOpen={handleOpenDetail}
              onToggleSave={toggleSave}
            />
          )}
          {activeTab === 'admin' && (
            <AdminPanel
              onPublish={handlePublish}
              activeAgentId={activeAgentId}
              setActiveAgentId={setActiveAgentId}
            />
          )}
        </main>

        {/* Bottom Nav */}
        <BottomNav activeTab={activeTab} onTabChange={setActiveTab} />
      </div>
    </ErrorBoundary>
  )
}
