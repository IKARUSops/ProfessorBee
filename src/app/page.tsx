'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Send,
  Volume2,
  VolumeX,
  History,
  X,
  Sparkles,
  BookOpen,
  Brain,
  Heart,
  GraduationCap,
  ChevronRight,
  RotateCcw,
  MessageCircle,
  ExternalLink,
  Info,
  Globe,
  Users,
  Shield,
  Lightbulb,
  Microscope,
  Palette,
  Keyboard,
  ArrowRight,
  Sun,
  Moon,
  Zap,
  Mic,
  MicOff,
  Copy,
  Check,
  Download,
  ThumbsUp,
  ThumbsDown,
  Flower2,
  Trash2,
  FileText,
  Plus,
  BookMarked,
  Share2,
  Bookmark,
  Clock,
  ImageIcon,
  Network,
  RefreshCw,
  Search,
  BarChart3,
  ArrowDown,
  FileCode,
  Settings,
  Eye,
  EyeOff,
  Bell,
  Pin,
  PlusCircle,
  ClipboardList,
} from 'lucide-react';
import dynamic from 'next/dynamic';
import { useTheme } from 'next-themes';
import { useChatStore, type AnimationState } from '@/lib/chat-store';
import { useSpeechRecognition } from '@/hooks/use-speech-recognition';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';

// Dynamic import for 3D scene (no SSR)
const BeeScene = dynamic(() => import('@/components/bee/BeeScene'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full flex items-center justify-center">
      <div className="flex flex-col items-center gap-3">
        <div className="hex-spinner">
          <svg width="48" height="42" viewBox="0 0 60 52" fill="none">
            <polygon points="30,0 60,15 60,37 30,52 0,37 0,15" stroke="#FFB800" strokeWidth="2" fill="rgba(255,184,0,0.08)" />
          </svg>
        </div>
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-honey bee-pulse" />
          <p className="text-sm text-muted-foreground font-medium loading-ellipsis">Initializing AIRE-Bee</p>
        </div>
        <div className="w-32 h-1 bg-honey/10 rounded-full overflow-hidden">
          <div className="h-full bg-gradient-to-r from-honey/60 to-honey/30 rounded-full loading-progress" />
        </div>
      </div>
    </div>
  ),
});

// Suggested questions for the user
const SUGGESTED_QUESTIONS = [
  { icon: BookOpen, text: "What is AIRELab's mission?", color: 'text-amber-600', bg: 'bg-amber-50 dark:bg-amber-900/20' },
  { icon: Brain, text: "Tell me about Dr. Zahra's research", color: 'text-purple-600 dark:text-purple-400', bg: 'bg-purple-50 dark:bg-purple-900/20' },
  { icon: Heart, text: "How does AI help children's wellbeing?", color: 'text-rose-500 dark:text-rose-400', bg: 'bg-rose-50 dark:bg-rose-900/20' },
  { icon: GraduationCap, text: "What is socially just AI in education?", color: 'text-emerald-600 dark:text-emerald-400', bg: 'bg-emerald-50 dark:bg-emerald-900/20' },
];

// Research topic chips
const RESEARCH_TOPICS = [
  { label: 'Algorithmic Bias', icon: Shield, color: 'bg-rose-100 text-rose-700 border-rose-200 dark:bg-rose-900/20 dark:text-rose-300 dark:border-rose-800' },
  { label: 'Child Psychology', icon: Heart, color: 'bg-pink-100 text-pink-700 border-pink-200 dark:bg-pink-900/20 dark:text-pink-300 dark:border-pink-800' },
  { label: 'AI in Education', icon: Brain, color: 'bg-violet-100 text-violet-700 border-violet-200 dark:bg-violet-900/20 dark:text-violet-300 dark:border-violet-800' },
  { label: 'Social Justice', icon: Users, color: 'bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-900/20 dark:text-amber-300 dark:border-amber-800' },
  { label: 'Equity & Inclusion', icon: Globe, color: 'bg-teal-100 text-teal-700 border-teal-200 dark:bg-teal-900/20 dark:text-teal-300 dark:border-teal-800' },
  { label: 'Culturally Responsive', icon: Palette, color: 'bg-indigo-100 text-indigo-700 border-indigo-200 dark:bg-indigo-900/20 dark:text-indigo-300 dark:border-indigo-800' },
  { label: 'Research Methods', icon: Microscope, color: 'bg-sky-100 text-sky-700 border-sky-200 dark:bg-sky-900/20 dark:text-sky-300 dark:border-sky-800' },
  { label: 'Innovation', icon: Lightbulb, color: 'bg-yellow-100 text-yellow-700 border-yellow-200 dark:bg-yellow-900/20 dark:text-yellow-300 dark:border-yellow-800' },
];

const TTS_CHUNK_MAX_LENGTH = 220;

// Research Highlights cards
const RESEARCH_HIGHLIGHTS = [
  {
    icon: Shield,
    title: 'Algorithmic Fairness in EdTech',
    description: 'Investigating how algorithmic biases in educational technology affect marginalized student populations.',
    gradient: 'from-rose-50 to-amber-50 dark:from-rose-900/10 dark:to-amber-900/10',
    iconBg: 'bg-rose-100 dark:bg-rose-900/20',
    iconColor: 'text-rose-600 dark:text-rose-400',
    border: 'border-rose-100 dark:border-rose-800/20',
  },
  {
    icon: Heart,
    title: 'Culturally Responsive AI Design',
    description: 'Creating AI systems that respect and incorporate diverse cultural perspectives in education.',
    gradient: 'from-violet-50 to-pink-50 dark:from-violet-900/10 dark:to-pink-900/10',
    iconBg: 'bg-violet-100 dark:bg-violet-900/20',
    iconColor: 'text-violet-600 dark:text-violet-400',
    border: 'border-violet-100 dark:border-violet-800/20',
  },
  {
    icon: Brain,
    title: 'Child-AI Interaction Ethics',
    description: 'Exploring ethical frameworks for AI-powered interventions that prioritize children\'s wellbeing.',
    gradient: 'from-amber-50 to-yellow-50 dark:from-amber-900/10 dark:to-yellow-900/10',
    iconBg: 'bg-amber-100 dark:bg-amber-900/20',
    iconColor: 'text-amber-600 dark:text-amber-400',
    border: 'border-amber-100 dark:border-amber-800/20',
  },
  {
    icon: GraduationCap,
    title: 'Equity in Digital Learning',
    description: 'Designing inclusive educational AI tools that bridge gaps for underserved communities globally.',
    gradient: 'from-emerald-50 to-teal-50 dark:from-emerald-900/10 dark:to-teal-900/10',
    iconBg: 'bg-emerald-100 dark:bg-emerald-900/20',
    iconColor: 'text-emerald-600 dark:text-emerald-400',
    border: 'border-emerald-100 dark:border-emerald-800/20',
  },
];

// Bee facts for ticker
const BEE_FACTS = [
  '🍯 A bee visits 50–1,000 flowers per trip',
  '🧠 Bees can recognize human faces',
  '📐 Bees communicate through waggle dances',
  '🌡️ A hive stays at a constant 35°C year-round',
  '🌱 Bees pollinate about 1/3 of the food we eat',
  '⚡ A bee beats its wings 200 times per second',
];

// Research Publications (academic paper cards)
const RESEARCH_PUBLICATIONS = [
  {
    title: 'Algorithmic Fairness in Culturally Diverse Educational AI Systems',
    year: '2024',
    venue: 'AIED Conference',
    topic: 'Algorithmic Fairness',
  },
  {
    title: 'Child-Centered AI: Ethical Frameworks for AI-Powered Interventions',
    year: '2023',
    venue: 'CHI Extended Abstracts',
    topic: 'Child-AI Interaction Ethics',
  },
  {
    title: 'Equity by Design: Culturally Responsive Approaches to EdTech Evaluation',
    year: '2023',
    venue: 'Journal of Educational Technology',
    topic: 'Equity in Digital Learning',
  },
];

// Research Timeline milestones
const RESEARCH_TIMELINE = [
  {
    year: '2015',
    title: 'Foundations in Child Psychology',
    description: 'Began groundbreaking research on culturally responsive interventions for children from diverse backgrounds.',
    icon: Heart,
    color: 'from-rose-400 to-pink-500',
    chatQuestion: 'What were Dr. Zahra\'s early research foundations in child psychology?',
  },
  {
    year: '2017',
    title: 'Educational Technology & Equity',
    description: 'Published seminal work on how EdTech can either bridge or widen educational gaps for underserved populations.',
    icon: GraduationCap,
    color: 'from-amber-400 to-yellow-500',
    chatQuestion: 'How did Dr. Zahra\'s work on educational technology and equity evolve?',
  },
  {
    year: '2019',
    title: 'AIRELab Established',
    description: 'Founded the AI in Research and Education Lab (AIRELab) to pursue socially just AI-powered interventions.',
    icon: Lightbulb,
    color: 'from-violet-400 to-purple-500',
    chatQuestion: 'Tell me about the founding of AIRELab and its mission',
  },
  {
    year: '2020',
    title: 'Algorithmic Bias Discovery',
    description: 'Identified critical algorithmic biases in educational AI systems that disproportionately affect minority children.',
    icon: Shield,
    color: 'from-red-400 to-rose-500',
    chatQuestion: 'What algorithmic biases did Dr. Zahra discover in educational AI?',
  },
  {
    year: '2021',
    title: 'Culturally Responsive AI Framework',
    description: 'Developed a comprehensive framework for designing AI systems that respect and incorporate cultural diversity.',
    icon: Palette,
    color: 'from-emerald-400 to-teal-500',
    chatQuestion: 'What is the culturally responsive AI framework Dr. Zahra developed?',
  },
  {
    year: '2022',
    title: 'Child-AI Interaction Ethics',
    description: 'Published influential ethical guidelines for AI-powered interventions involving children\'s learning and wellbeing.',
    icon: Brain,
    color: 'from-sky-400 to-blue-500',
    chatQuestion: 'What ethical guidelines did Dr. Zahra establish for child-AI interactions?',
  },
  {
    year: '2023',
    title: 'Global Equity in Digital Learning',
    description: 'Expanded research to global contexts, designing inclusive AI tools for underserved communities worldwide.',
    icon: Globe,
    color: 'from-amber-400 to-orange-500',
    chatQuestion: 'How did Dr. Zahra\'s research expand to global equity in digital learning?',
  },
  {
    year: '2024',
    title: 'Future of Socially Just AI',
    description: 'Leading the next wave of research on making AI systems equitable, accessible, and beneficial for all children.',
    icon: Zap,
    color: 'from-honey to-amber-warm',
    chatQuestion: 'What is the future direction of Dr. Zahra\'s research on socially just AI?',
  },
];

// Onboarding steps data
const ONBOARDING_STEPS = [
  { step: 1, title: 'Meet AIRE-Bee', description: 'Your AI companion for exploring Dr. Zahra\'s research. Watch it react to your questions!', targetId: 'bee-scene-area' },
  { step: 2, title: 'Ask me anything', description: 'Type your question or use voice input. AIRE-Bee knows about child psychology, AI in education, and more!', targetId: 'chat-input-area' },
  { step: 3, title: 'Explore research', description: 'Click on topic chips to dive into specific research areas. Each chip opens a new conversation path!', targetId: 'topic-chips-area' },
];

// Conversation Themes data
const CONVERSATION_THEMES = [
  { id: 'honey', label: 'Honey', color: '#FFB800', gradient: 'from-amber-400 to-yellow-500' },
  { id: 'ocean', label: 'Ocean', color: '#0ea5e9', gradient: 'from-cyan-400 to-blue-500' },
  { id: 'forest', label: 'Forest', color: '#10b981', gradient: 'from-emerald-400 to-green-600' },
  { id: 'sunset', label: 'Sunset', color: '#f97316', gradient: 'from-orange-400 to-red-500' },
  { id: 'lavender', label: 'Lavender', color: '#a78bfa', gradient: 'from-violet-400 to-purple-500' },
];

// Default notification items
const DEFAULT_NOTIFICATIONS = [
  'New research update available',
  'Bee learned something new about Dr. Zahra\'s research',
];

// Placeholder suggestions for animated typing cursor
const PLACEHOLDER_SUGGESTIONS = [
  "What is AIRELab's mission?",
  "Tell me about Dr. Zahra's research",
  "How does AI impact children's wellbeing?",
  "What is culturally responsive AI?",
  "How can AI be more equitable in education?",
  "Tell me about algorithmic bias in EdTech",
];

// Emotion to color mapping
const EMOTION_COLORS: Record<string, string> = {
  happy: 'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-900/30 dark:text-amber-300 dark:border-amber-700',
  serious: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800/30 dark:text-slate-300 dark:border-slate-600',
  thinking: 'bg-purple-100 text-purple-700 border-purple-200 dark:bg-purple-900/30 dark:text-purple-300 dark:border-purple-700',
  idle: 'bg-blue-50 text-blue-600 border-blue-100 dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-700',
};

const EMOTION_LABELS: Record<string, string> = {
  happy: '😊 Happy',
  serious: '😌 Serious',
  thinking: '🤔 Thinking',
  idle: '🐝 Idle',
};

// Session info interface for sidebar
interface SessionInfo {
  sessionId: string;
  createdAt: string;
  updatedAt: string;
  messageCount: number;
  preview: string;
}

// ================================================================== //
//  Seeded pseudo-random for SSR hydration safety                      //
// ================================================================== //
function seededRandom(seed: number) {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  return x - Math.floor(x);
}

// Rounded seeded random for CSS style values (prevents hydration mismatch
// due to floating point precision differences between server and client)
function sr(seed: number) { return Math.round(seededRandom(seed) * 100) / 100; }

// ================================================================== //
//  Relative time helper                                               //
// ================================================================== //
function getRelativeTime(date: Date): string {
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffSec = Math.floor(diffMs / 1000);
  if (diffSec < 5) return 'just now';
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 5) return `${diffMin}m ago`;
  if (diffMin < 60) return date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

// ================================================================== //
//  Floating hexagon component (with parallax)                         //
// ================================================================== //
function FloatingHexagons({ mousePos }: { mousePos: { x: number; y: number } }) {
  const hexagons = useMemo(() => Array.from({ length: 6 }, (_, i) => ({
    id: i,
    left: `${10 + sr(i * 7 + 1) * 80}%`,
    top: `${5 + sr(i * 7 + 2) * 90}%`,
    size: 20 + sr(i * 7 + 3) * 40,
    delay: sr(i * 7 + 4) * 8,
    duration: 10 + sr(i * 7 + 5) * 15,
    opacity: 0.025 + sr(i * 7 + 6) * 0.025,
    rotation: sr(i * 7 + 7) * 60,
    parallaxSpeed: 0.5 + sr(i * 7 + 8) * 1.5,
  })), []);

  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden" suppressHydrationWarning>
      {hexagons.map((h) => (
        <div
          key={h.id}
          className="absolute hex-float"
          style={{
            left: h.left,
            top: h.top,
            '--hex-opacity': h.opacity,
            '--hex-duration': `${h.duration}s`,
            animationDelay: `${h.delay}s`,
            transform: `translate(${mousePos.x * h.parallaxSpeed * 8}px, ${mousePos.y * h.parallaxSpeed * 8}px)`,
            transition: 'transform 0.3s ease-out',
          } as React.CSSProperties}
        >
          <svg
            width={h.size}
            height={h.size * 0.87}
            viewBox="0 0 60 52"
            style={{ transform: `rotate(${h.rotation}deg)` }}
          >
            <polygon
              points="30,0 60,15 60,37 30,52 0,37 0,15"
              fill="none"
              stroke="#FFB800"
              strokeWidth="1.5"
              className="dark:opacity-80"
            />
          </svg>
        </div>
      ))}
    </div>
  );
}

// ================================================================== //
//  Honeycomb particle component (with parallax)                       //
// ================================================================== //
function HoneycombParticles({ mousePos }: { mousePos: { x: number; y: number } }) {
  const particles = useMemo(() => Array.from({ length: 20 }, (_, i) => ({
    id: i,
    left: `${sr(i * 5 + 100) * 100}%`,
    top: `${sr(i * 5 + 200) * 100}%`,
    size: 2 + sr(i * 5 + 300) * 4,
    delay: sr(i * 5 + 400) * 5,
    duration: 8 + sr(i * 5 + 500) * 12,
    opacity: 0.08 + sr(i * 5 + 600) * 0.12,
    parallaxSpeed: 0.3 + sr(i * 5 + 700) * 0.8,
  })), []);

  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden" suppressHydrationWarning>
      {particles.map((p) => (
        <div
          key={p.id}
          className="absolute rounded-full gentle-float"
          style={{
            left: p.left,
            top: p.top,
            width: p.size,
            height: p.size,
            backgroundColor: `rgba(255, 184, 0, ${p.opacity})`,
            animationDelay: `${p.delay}s`,
            animationDuration: `${p.duration}s`,
            transform: `translate(${mousePos.x * p.parallaxSpeed * 5}px, ${mousePos.y * p.parallaxSpeed * 5}px)`,
            transition: 'transform 0.4s ease-out',
          }}
        />
      ))}
    </div>
  );
}

// ================================================================== //
//  Honey drip decoration at the top                                   //
// ================================================================== //
function HoneyDripDecoration() {
  return (
    <div className="absolute top-0 left-0 right-0 pointer-events-none z-20 overflow-hidden h-6">
      {[20, 35, 55, 72, 88].map((left, i) => (
        <div
          key={i}
          className="absolute honey-drip"
          style={{
            left: `${left}%`,
            top: 0,
            animationDelay: `${i * 0.8}s`,
          }}
        >
          <div className="w-2 h-3 rounded-b-full bg-gradient-to-b from-honey/20 to-honey/5 dark:from-honey/10 dark:to-transparent" />
        </div>
      ))}
    </div>
  );
}

// ================================================================== //
//  Sparkle burst effect for happy state                               //
// ================================================================== //
function SparkleBurst({ active }: { active: boolean }) {
  const sparkles = useMemo(() => Array.from({ length: 8 }, (_, i) => {
    const angle = (i / 8) * Math.PI * 2;
    const distance = 15 + sr(i * 3 + 700) * 20;
    return {
      id: i,
      x: Math.cos(angle) * distance,
      y: Math.sin(angle) * distance,
      delay: sr(i * 3 + 800) * 0.3,
      size: 3 + sr(i * 3 + 900) * 3,
    };
  }), []);

  if (!active) return null;

  return (
    <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
      {sparkles.map((s) => (
        <div
          key={s.id}
          className="absolute sparkle-particle"
          style={{
            '--sparkle-x': `${s.x}px`,
            '--sparkle-y': `${s.y}px`,
            animationDelay: `${s.delay}s`,
            width: s.size,
            height: s.size,
          } as React.CSSProperties}
        >
          <div className="w-full h-full rounded-full bg-honey/60" />
        </div>
      ))}
    </div>
  );
}

// ================================================================== //
//  Bee trail SVG decoration                                           //
// ================================================================== //
function BeeTrailDots() {
  return (
    <div className="absolute pointer-events-none opacity-30 dark:opacity-20" style={{ top: '30%', left: '10%' }}>
      <svg width="40" height="80" viewBox="0 0 40 80" fill="none">
        <circle cx="20" cy="10" r="2" fill="#FFB800" className="bee-trail-dot" style={{ animationDelay: '0s' }} />
        <circle cx="18" cy="25" r="1.5" fill="#FFB800" className="bee-trail-dot" style={{ animationDelay: '0.2s' }} />
        <circle cx="22" cy="40" r="1.5" fill="#FFB800" className="bee-trail-dot" style={{ animationDelay: '0.4s' }} />
        <circle cx="19" cy="55" r="1" fill="#FFB800" className="bee-trail-dot" style={{ animationDelay: '0.6s' }} />
        <circle cx="23" cy="68" r="1" fill="#FFB800" className="bee-trail-dot" style={{ animationDelay: '0.8s' }} />
      </svg>
    </div>
  );
}

// ================================================================== //
//  Bee Flight Path SVG decoration                                     //
// ================================================================== //
function BeeFlightPath() {
  return (
    <div className="absolute inset-0 pointer-events-none z-10 overflow-hidden">
      <svg
        className="absolute top-0 left-0 w-full h-full"
        viewBox="0 0 500 200"
        preserveAspectRatio="none"
        fill="none"
      >
        <path
          d="M-20,100 C50,30 100,170 180,80 C240,10 280,150 340,60 C400,-10 430,130 520,50"
          stroke="rgba(255, 184, 0, 0.08)"
          strokeWidth="2"
          className="bee-flight-path-line"
        />
        <path
          d="M-40,140 C30,60 90,200 170,110 C230,40 290,180 350,90 C410,20 460,160 540,80"
          stroke="rgba(255, 184, 0, 0.05)"
          strokeWidth="1.5"
          className="bee-flight-path-line"
          style={{ animationDelay: '-5s' }}
        />
        {/* Small bee icon at the end of the path */}
        <circle r="3" fill="rgba(255, 184, 0, 0.15)">
          <animateMotion
            dur="15s"
            repeatCount="indefinite"
            path="M-20,100 C50,30 100,170 180,80 C240,10 280,150 340,60 C400,-10 430,130 520,50"
          />
        </circle>
      </svg>
    </div>
  );
}

// ================================================================== //
//  Bee Fact Ticker marquee                                            //
// ================================================================== //
function BeeFactTicker() {
  return (
    <div className="w-full max-w-lg mx-auto overflow-hidden py-1">
      <div className="relative">
        {/* Fade edges */}
        <div className="absolute left-0 top-0 bottom-0 w-8 bg-gradient-to-r from-warm-gradient-soft-dark-start to-transparent z-10 pointer-events-none" />
        <div className="absolute right-0 top-0 bottom-0 w-8 bg-gradient-to-l from-warm-gradient-soft-dark-start to-transparent z-10 pointer-events-none" />
        <div className="marquee-track flex items-center gap-8 whitespace-nowrap" aria-label="Bee facts ticker">
          {BEE_FACTS.map((fact, i) => (
            <span
              key={`a-${i}`}
              className="text-[10px] text-honey/50 dark:text-honey/30 font-medium inline-flex items-center gap-1 flex-shrink-0"
            >
              {fact}
            </span>
          ))}
          {/* Duplicate set for seamless marquee loop - hidden from screen readers */}
          {BEE_FACTS.map((fact, i) => (
            <span
              key={`b-${i}`}
              aria-hidden="true"
              className="text-[10px] text-honey/50 dark:text-honey/30 font-medium inline-flex items-center gap-1 flex-shrink-0"
            >
              {fact}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

// ================================================================== //
//  Powered by AI Badge                                                //
// ================================================================== //
function PoweredByAIBadge() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 1.2, duration: 0.5 }}
      className="flex items-center justify-center gap-1.5 ai-badge-glow rounded-full px-3 py-1 bg-honey/5 dark:bg-honey/8 border border-honey/10 dark:border-honey/8"
    >
      <Zap className="w-2.5 h-2.5 text-honey/60 dark:text-honey/50" />
      <span className="text-[8px] font-medium text-honey/50 dark:text-honey/40 tracking-wider uppercase">
        Powered by AI
      </span>
    </motion.div>
  );
}

// Hydration-safe mounted check (avoids setState in effect)
function useHydrated() {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
}

// ================================================================== //
//  Confetti Effect - triggers when animationState changes TO 'happy'    //
// ================================================================== //
function ConfettiEffect({ triggerKey }: { triggerKey: number }) {
  const confettiColors = useMemo(() => ['#FFB800', '#FFD54F', '#FF8F00', '#FFCA28', '#F59E0B', '#D97706'], []);
  const particles = useMemo(() => Array.from({ length: 18 }, (_, i) => {
    const angle = (i / 18) * Math.PI * 2;
    const dist = 30 + sr(i * 7 + 500) * 50;
    return {
      id: i,
      x: Math.cos(angle) * dist,
      y: -Math.abs(Math.sin(angle) * dist) - 20 - sr(i * 7 + 510) * 30,
      rotate: (sr(i * 7 + 520) > 0.5 ? 1 : -1) * (360 + sr(i * 7 + 530) * 360),
      size: 4 + sr(i * 7 + 540) * 5,
      color: confettiColors[i % confettiColors.length],
      duration: 1 + sr(i * 7 + 550) * 0.6,
      isSquare: sr(i * 7 + 560) > 0.5,
      delay: sr(i * 7 + 570) * 0.15,
    };
  }), [confettiColors]);

  return (
    <AnimatePresence>
      <div key={triggerKey} className="absolute inset-0 pointer-events-none flex items-center justify-center z-20" suppressHydrationWarning>
        {particles.map((p) => (
          <div
            key={p.id}
            className="absolute confetti-particle"
            style={{
              '--confetti-x': `${p.x}px`,
              '--confetti-y': `${p.y + 60}px`,
              '--confetti-rotate': `${p.rotate}deg`,
              '--confetti-duration': `${p.duration}s`,
              animationDelay: `${p.delay}s`,
              width: p.size,
              height: p.isSquare ? p.size : p.size * 0.6,
              backgroundColor: p.color,
              borderRadius: p.isSquare ? '1px' : '50%',
            } as React.CSSProperties}
          />
        ))}
      </div>
    </AnimatePresence>
  );
}

// ================================================================== //
//  Cursor Honey Trail - follows mouse on desktop only                  //
// ================================================================== //
function CursorTrail({ mousePos }: { mousePos: { x: number; y: number } }) {
  const trailCount = 6;
  const positionsRef = useRef<Array<{ x: number; y: number }>>(
    Array.from({ length: trailCount }, () => ({ x: 0, y: 0 }))
  );
  const [positions, setPositions] = useState<Array<{ x: number; y: number }>>(
    Array.from({ length: trailCount }, () => ({ x: -100, y: -100 }))
  );
  const rafRef = useRef<number>(0);

  useEffect(() => {
    const screenX = ((mousePos.x + 1) / 2) * (typeof window !== 'undefined' ? window.innerWidth : 0);
    const screenY = ((1 - mousePos.y) / 2) * (typeof window !== 'undefined' ? window.innerHeight : 0);

    const animate = () => {
      positionsRef.current = positionsRef.current.map((pos, i) => {
        const target = i === 0 ? { x: screenX, y: screenY } : positionsRef.current[i - 1];
        const ease = 0.25 - i * 0.03;
        return {
          x: pos.x + (target.x - pos.x) * ease,
          y: pos.y + (target.y - pos.y) * ease,
        };
      });
      setPositions([...positionsRef.current]);
      rafRef.current = requestAnimationFrame(animate);
    };

    rafRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(rafRef.current);
  }, [mousePos]);

  // Hide on mobile
  if (typeof window !== 'undefined' && window.innerWidth < 768) return null;

  return (
    <div className="fixed inset-0 pointer-events-none z-[9999] hidden md:block" aria-hidden="true">
      {positions.map((pos, i) => (
        <div
          key={i}
          className="cursor-trail-dot"
          style={{
            left: pos.x,
            top: pos.y,
            width: 6 - i * 0.7,
            height: 6 - i * 0.7,
            opacity: 0.35 - i * 0.05,
            transform: `translate(-50%, -50%)`,
          }}
        />
      ))}
    </div>
  );
}

// ================================================================== //
//  Dark mode toggle component                                         //
// ================================================================== //
function DarkModeToggle() {
  const { setTheme, resolvedTheme } = useTheme();
  const mounted = useHydrated();
  const [revealStyle, setRevealStyle] = useState<React.CSSProperties | null>(null);
  const btnRef = useRef<HTMLButtonElement>(null);

  const handleToggle = useCallback(() => {
    const isDark = resolvedTheme === 'dark';
    // Circular reveal from toggle button
    if (btnRef.current) {
      const rect = btnRef.current.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const maxDim = Math.max(vw, vh);
      const px = (cx / vw) * 100;
      const py = (cy / vh) * 100;
      setRevealStyle({
        '--reveal-x': `${px}%`,
        '--reveal-y': `${py}%`,
        background: isDark ? '#FFFDE7' : '#0d0d1a',
        clipPath: `circle(0% at ${px}% ${py}%)`,
      } as React.CSSProperties);
      // Animate the reveal
      requestAnimationFrame(() => {
        setRevealStyle(prev => prev ? {
          ...prev,
          clipPath: `circle(${Math.ceil(maxDim)}px at ${px}% ${py}%)`,
          transition: 'clip-path 0.5s cubic-bezier(0.16, 1, 0.3, 1)',
        } : null);
      });
      setTimeout(() => {
        setTheme(isDark ? 'light' : 'dark');
        setRevealStyle(null);
      }, 450);
    } else {
      setTheme(isDark ? 'light' : 'dark');
    }
  }, [resolvedTheme, setTheme]);

  if (!mounted) {
    return (
      <Button
        variant="ghost"
        size="icon"
        className="rounded-full hover:bg-honey/10 h-8 w-8 header-btn-hover dark-glow-interactive"
        aria-label="Toggle theme"
      >
        <Sun className="w-4 h-4 text-amber-600 opacity-50" />
      </Button>
    );
  }

  const isDark = resolvedTheme === 'dark';

  return (
    <>
      <Button
        ref={btnRef}
        variant="ghost"
        size="icon"
        onClick={handleToggle}
        className="rounded-full hover:bg-honey/10 h-8 w-8 transition-all duration-300"
        title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
        aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      >
        <AnimatePresence mode="wait" initial={false}>
          {isDark ? (
            <motion.div
              key="sun"
              initial={{ rotate: -90, scale: 0 }}
              animate={{ rotate: 0, scale: 1 }}
              exit={{ rotate: 90, scale: 0 }}
              transition={{ duration: 0.2 }}
            >
              <Sun className="w-4 h-4 text-honey" />
            </motion.div>
          ) : (
            <motion.div
              key="moon"
              initial={{ rotate: 90, scale: 0 }}
              animate={{ rotate: 0, scale: 1 }}
              exit={{ rotate: -90, scale: 0 }}
              transition={{ duration: 0.2 }}
            >
              <Moon className="w-4 h-4 text-amber-600" />
            </motion.div>
          )}
        </AnimatePresence>
      </Button>
      {revealStyle && (
        <div
          className="dark-mode-reveal"
          style={revealStyle}
        />
      )}
    </>
  );
}

// ================================================================== //
//  Knowledge Graph SVG Component                                       //
// ================================================================== //
function KnowledgeGraphSVG({
  data,
  onNodeClick,
}: {
  data: { nodes: Array<{ id: string; label: string; type: string }>; edges: Array<{ source: string; target: string; label: string }> };
  onNodeClick: (label: string) => void;
}) {
  const [hoveredNode, setHoveredNode] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [dimensions, setDimensions] = useState({ width: 600, height: 400 });

  useEffect(() => {
    const updateSize = () => {
      if (containerRef.current) {
        setDimensions({
          width: containerRef.current.clientWidth,
          height: containerRef.current.clientHeight,
        });
      }
    };
    updateSize();
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, []);

  const typeColors: Record<string, string> = {
    topic: '#f59e0b',
    method: '#8b5cf6',
    outcome: '#10b981',
    context: '#0ea5e9',
  };

  const typeBgColors: Record<string, string> = {
    topic: 'rgba(245,158,11,0.15)',
    method: 'rgba(139,92,246,0.15)',
    outcome: 'rgba(16,185,129,0.15)',
    context: 'rgba(14,165,233,0.15)',
  };

  // Layout: arrange nodes in concentric circles based on type
  const typeOrder = ['topic', 'method', 'outcome', 'context'];
  const nodePositions = useMemo(() => {
    const cx = dimensions.width / 2;
    const cy = dimensions.height / 2;
    const maxRadius = Math.min(cx, cy) - 60;
    const positions: Record<string, { x: number; y: number }> = {};

    // Group nodes by type
    const groups: Record<string, typeof data.nodes> = {};
    for (const node of data.nodes) {
      const t = node.type || 'topic';
      if (!groups[t]) groups[t] = [];
      groups[t].push(node);
    }

    typeOrder.forEach((type, ringIdx) => {
      const group = groups[type] || [];
      const radius = maxRadius * (0.3 + ringIdx * 0.23);
      group.forEach((node, i) => {
        const angle = (i / group.length) * Math.PI * 2 - Math.PI / 2 + ringIdx * 0.3;
        positions[node.id] = {
          x: cx + Math.cos(angle) * radius,
          y: cy + Math.sin(angle) * radius,
        };
      });
    });

    return positions;
  }, [data, dimensions]);

  return (
    <div ref={containerRef} className="w-full h-full">
      <svg
        width={dimensions.width}
        height={dimensions.height}
        viewBox={`0 0 ${dimensions.width} ${dimensions.height}`}
        className="w-full h-full"
      >
        {/* Edges */}
        {data.edges.map((edge, i) => {
          const sourcePos = nodePositions[edge.source];
          const targetPos = nodePositions[edge.target];
          if (!sourcePos || !targetPos) return null;

          const midX = (sourcePos.x + targetPos.x) / 2;
          const midY = (sourcePos.y + targetPos.y) / 2;
          const dx = targetPos.x - sourcePos.x;
          const dy = targetPos.y - sourcePos.y;
          const cx1 = midX - dy * 0.15;
          const cy1 = midY + dx * 0.15;

          return (
            <motion.g
              key={`edge-${i}`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.3 + i * 0.03 }}
            >
              <path
                d={`M${sourcePos.x},${sourcePos.y} Q${cx1},${cy1} ${targetPos.x},${targetPos.y}`}
                fill="none"
                stroke={hoveredNode === edge.source || hoveredNode === edge.target ? 'rgba(255,184,0,0.5)' : 'rgba(255,184,0,0.15)'}
                strokeWidth={hoveredNode === edge.source || hoveredNode === edge.target ? 2 : 1}
                className="transition-all duration-200"
              />
              <text
                x={midX}
                y={midY - 4}
                textAnchor="middle"
                fill="rgba(255,184,0,0.4)"
                fontSize="7"
                className="select-none"
              >
                {edge.label}
              </text>
            </motion.g>
          );
        })}

        {/* Nodes */}
        {data.nodes.map((node, i) => {
          const pos = nodePositions[node.id];
          if (!pos) return null;
          const color = typeColors[node.type] || typeColors.topic;
          const bgColor = typeBgColors[node.type] || typeBgColors.topic;
          const isHovered = hoveredNode === node.id;
          const radius = isHovered ? 28 : 22;

          return (
            <motion.g
              key={node.id}
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: i * 0.04, type: 'spring', damping: 15, stiffness: 200 }}
              style={{ transformOrigin: `${pos.x}px ${pos.y}px` }}
              onMouseEnter={() => setHoveredNode(node.id)}
              onMouseLeave={() => setHoveredNode(null)}
              onClick={() => onNodeClick(node.label)}
              className="cursor-pointer"
              role="button"
              aria-label={`Explore ${node.label}`}
            >
              <circle
                cx={pos.x}
                cy={pos.y}
                r={radius + 6}
                fill="none"
                stroke={color}
                strokeWidth="1"
                opacity={isHovered ? 0.3 : 0}
                className="transition-all duration-200"
              />
              <circle
                cx={pos.x}
                cy={pos.y}
                r={radius}
                fill={bgColor}
                stroke={color}
                strokeWidth="2"
                className="transition-all duration-200"
              />
              <text
                x={pos.x}
                y={pos.y + 1}
                textAnchor="middle"
                dominantBaseline="middle"
                fill={color}
                fontSize={isHovered ? '10' : '8'}
                fontWeight="600"
                className="select-none transition-all duration-200 pointer-events-none"
              >
                {node.label.length > 18 ? node.label.substring(0, 16) + '...' : node.label}
              </text>
              {/* Tooltip on hover */}
              {isHovered && (
                <text
                  x={pos.x}
                  y={pos.y + radius + 14}
                  textAnchor="middle"
                  fill="rgba(255,184,0,0.7)"
                  fontSize="9"
                  className="select-none pointer-events-none"
                >
                  Click to explore
                </text>
              )}
            </motion.g>
          );
        })}
      </svg>
    </div>
  );
}

// ================================================================== //
//  Word Cloud Component                                                //
// ================================================================== //
const STOP_WORDS = new Set([
  'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of',
  'with', 'by', 'from', 'is', 'it', 'as', 'be', 'was', 'are', 'were', 'been',
  'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'could', 'should',
  'may', 'might', 'shall', 'can', 'this', 'that', 'these', 'those', 'i', 'you',
  'he', 'she', 'we', 'they', 'me', 'him', 'her', 'us', 'them', 'my', 'your',
  'his', 'its', 'our', 'their', 'what', 'which', 'who', 'whom', 'when', 'where',
  'how', 'not', 'no', 'nor', 'if', 'then', 'so', 'than', 'too', 'very', 'just',
  'about', 'also', 'such', 'only', 'more', 'some', 'any', 'all', 'each', 'every',
  'both', 'few', 'many', 'much', 'other', 'into', 'over', 'after', 'before',
  'between', 'under', 'above', 'up', 'down', 'out', 'off', 'here', 'there',
  'why', 'because', 'while', 'during', 'through', 'being', 'having', 'doing',
  'am', 'got', 'get', 'let', 'make', 'made', 'know', 'like', 'well', 'really',
  'even', 'still', 'way', 'thing', 'things', 'want', 'need', 'go', 'come',
  'think', 'see', 'say', 'said', 'use', 'used', 'using', 'one', 'two',
]);

function WordCloud({
  messages,
  onWordClick,
}: {
  messages: Array<{ content: string; role: string }>;
  onWordClick: (word: string) => void;
}) {
  const words = useMemo(() => {
    const freq: Record<string, number> = {};
    for (const msg of messages) {
      const tokens = msg.content.toLowerCase().replace(/[^a-z\s]/g, ' ').split(/\s+/);
      for (const token of tokens) {
        const w = token.trim();
        if (w.length > 2 && !STOP_WORDS.has(w)) {
          freq[w] = (freq[w] || 0) + 1;
        }
      }
    }

    const sorted = Object.entries(freq)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 18);

    const maxFreq = sorted.length > 0 ? sorted[0][1] : 1;
    return sorted.map(([word, count], i) => ({
      word,
      count,
      size: 10 + (count / maxFreq) * 14,
      opacity: 0.4 + (count / maxFreq) * 0.6,
      rotation: sr(i * 13 + 42) > 0.7 ? (sr(i * 13 + 43) > 0.5 ? 45 : 90) : 0,
    }));
  }, [messages]);

  if (words.length === 0) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="w-full max-w-lg mx-auto px-4 py-2"
    >
      <div className="glass rounded-xl p-3 border border-honey/10 dark:border-honey/8">
        <div className="flex items-center gap-1.5 mb-2">
          <Sparkles className="w-3 h-3 text-honey/60" />
          <span className="text-[9px] font-medium text-muted-foreground uppercase tracking-wider">Word Cloud</span>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5">
          {words.map(({ word, size, opacity, rotation }, i) => (
            <motion.button
              key={word}
              initial={{ opacity: 0, scale: 0 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: i * 0.03, type: 'spring', damping: 15, stiffness: 200 }}
              onClick={() => onWordClick(word)}
              className="hover:scale-110 transition-transform duration-150 cursor-pointer"
              style={{
                fontSize: `${size}px`,
                color: `rgba(255, 184, 0, ${opacity})`,
                transform: `rotate(${rotation}deg)`,
                lineHeight: 1.2,
              }}
              aria-label={`Explore ${word}`}
            >
              {word}
            </motion.button>
          ))}
        </div>
      </div>
    </motion.div>
  );
}

// ================================================================== //
//  Research Timeline Component                                         //
// ================================================================== //
function ResearchTimeline({
  onMilestoneClick,
}: {
  onMilestoneClick: (question: string) => void;
}) {
  return (
    <div className="relative pl-8">
      {/* Glowing vertical line */}
      <div className="absolute left-3 top-0 bottom-0 w-[2px] bg-gradient-to-b from-honey/10 via-honey/50 to-honey/10 timeline-glow-line" />

      {RESEARCH_TIMELINE.map((milestone, i) => {
        const IconComponent = milestone.icon;
        return (
          <motion.div
            key={milestone.year}
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.1, duration: 0.5, type: 'spring', damping: 20, stiffness: 150 }}
            className="relative mb-5 last:mb-0 cursor-pointer group"
            onClick={() => onMilestoneClick(milestone.chatQuestion)}
            role="button"
            tabIndex={0}
            aria-label={`Explore: ${milestone.title} (${milestone.year})`}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') onMilestoneClick(milestone.chatQuestion); }}
          >
            {/* Dot on timeline */}
            <div className="absolute -left-5 top-1 w-4 h-4 rounded-full border-2 border-honey/60 bg-background dark:bg-slate-800 group-hover:border-honey group-hover:shadow-[0_0_8px_rgba(255,184,0,0.4)] transition-all duration-300 flex items-center justify-center z-10">
              <div className="w-1.5 h-1.5 rounded-full bg-honey/50 group-hover:bg-honey transition-colors" />
            </div>

            {/* Content card */}
            <div className="glass rounded-xl p-3 border border-honey/10 dark:border-honey/8 group-hover:border-honey/30 dark:group-hover:border-honey/20 group-hover:shadow-[0_4px_16px_rgba(255,184,0,0.1)] transition-all duration-300 ml-1">
              <div className="flex items-start gap-2.5">
                <div className={`w-8 h-8 rounded-lg bg-gradient-to-br ${milestone.color} flex items-center justify-center flex-shrink-0 shadow-sm`}>
                  <IconComponent className="w-4 h-4 text-white" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-0.5">
                    <span className="text-[10px] font-bold text-honey bg-honey/10 dark:bg-honey/8 px-1.5 py-0.5 rounded">{milestone.year}</span>
                    <h4 className="text-xs font-semibold text-foreground truncate">{milestone.title}</h4>
                  </div>
                  <p className="text-[10px] text-muted-foreground leading-relaxed">{milestone.description}</p>
                  <div className="mt-1.5 flex items-center gap-1 text-[9px] text-honey/60 group-hover:text-honey/80 transition-colors">
                    <ArrowRight className="w-2.5 h-2.5" />
                    <span>Ask about this</span>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}

// ================================================================== //
//  Main Home component                                                //
// ================================================================== //

export default function Home() {
  const {
    messages,
    animationState,
    isTyping,
    isSpeaking,
    sessionId,
    mousePosition,
    mouthOpen,
    sidebarOpen,
    audioEnabled,
    bookmarks,
    addMessage,
    setAnimationState,
    setIsTyping,
    setIsSpeaking,
    setMousePosition,
    setMouthOpen,
    setSidebarOpen,
    setAudioEnabled,
    toggleBookmark,
    clearMessages,
  } = useChatStore();

  const { resolvedTheme } = useTheme();
  const mounted = useHydrated();
  const { toast } = useToast();
  const { transcript, isListening, isSupported: isSpeechSupported, startListening, stopListening } = useSpeechRecognition();

  const [inputValue, setInputValue] = useState('');
  const [audioContext, setAudioContext] = useState<AudioContext | null>(null);
  const [showIntro, setShowIntro] = useState(true);
  const [showAbout, setShowAbout] = useState(false);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [messageCount, setMessageCount] = useState(0);
  const [prevMessageCount, setPrevMessageCount] = useState(0);
  const [isBouncing, setIsBouncing] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [inputFocused, setInputFocused] = useState(false);
  const [streamingText, setStreamingText] = useState('');
  const [streamingMsgId, setStreamingMsgId] = useState<string | null>(null);
  const [reactions, setReactions] = useState<Record<string, 'up' | 'down' | null>>({});
  const [sessions, setSessions] = useState<SessionInfo[]>([]);
  const [sessionsLoading, setSessionsLoading] = useState(false);
  const [deletingSessionId, setDeletingSessionId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [sendPulsing, setSendPulsing] = useState(false);
  const [placeholderIdx, setPlaceholderIdx] = useState(0);
  const [confettiKey, setConfettiKey] = useState(0);
  const prevAnimState = useRef<AnimationState>('idle');
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [suggestionsLoading, setSuggestionsLoading] = useState(false);
  const [showBookmarks, setShowBookmarks] = useState(false);
  const [isStreamingSSE, setIsStreamingSSE] = useState(false);
  const [generatingImageMsgId, setGeneratingImageMsgId] = useState<string | null>(null);
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);
  const [showImageDialog, setShowImageDialog] = useState(false);
  const [showKnowledgeGraph, setShowKnowledgeGraph] = useState(false);
  const [knowledgeGraphData, setKnowledgeGraphData] = useState<{ nodes: Array<{ id: string; label: string; type: string }>; edges: Array<{ source: string; target: string; label: string }> } | null>(null);
  const [knowledgeGraphLoading, setKnowledgeGraphLoading] = useState(false);
  const ttsQueueRunIdRef = useRef(0);
  const ttsQueueRef = useRef<Array<{ serial: number; text: string }>>([]);

  // Feature: Conversation Search
  const [searchQuery, setSearchQuery] = useState('');
  const [searchActive, setSearchActive] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Feature: Chat Statistics Panel
  const [showStats, setShowStats] = useState(false);
  const [showTimeline, setShowTimeline] = useState(false);

  // Feature: Auto-scroll to bottom
  const [isScrolledUp, setIsScrolledUp] = useState(false);
  const [newMessagesBelow, setNewMessagesBelow] = useState(0);
  const lastSeenBottomCount = useRef(0);

  // Feature: Reduce motion
  const [reduceMotion, setReduceMotion] = useState(false);

  // Feature: Copy mode
  const [copyMode, setCopyMode] = useState<'plain' | 'markdown'>('plain');
  const [showCopyMenu, setShowCopyMenu] = useState<string | null>(null);

  // Feature: Smart Onboarding
  const [onboardingStep, setOnboardingStep] = useState(0); // 0 = not started, 1-3 = steps, 4 = completed
  const onboardingCompleteRef = useRef(false);

  // Feature: Notification System
  const [notifications, setNotifications] = useState<Array<{ id: string; text: string; timestamp: number; read: boolean }>>([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const lastOpenDateRef = useRef<string>('');

  // Feature: Quick Actions FAB
  const [fabOpen, setFabOpen] = useState(false);

  // Feature: Message Pinning
  const [pinnedMessages, setPinnedMessages] = useState<string[]>([]); // message IDs

  // Feature: Conversation Themes
  const [conversationTheme, setConversationTheme] = useState<string>('honey');
  const [showThemeSelector, setShowThemeSelector] = useState(false);

  // Feature: AI Conversation Summary
  const [showSummary, setShowSummary] = useState(false);
  const [summaryText, setSummaryText] = useState('');
  const [summaryLoading, setSummaryLoading] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const conversationRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const audioSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const lipSyncFrameRef = useRef<number>(0);
  const streamTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const sseAbortRef = useRef<AbortController | null>(null);

  // Initialize audio context
  useEffect(() => {
    const ctx = new AudioContext();
    setAudioContext(ctx);
    return () => {
      ctx.close();
    };
  }, []);

  // Auto-hide intro after 3.5s
  useEffect(() => {
    const timer = setTimeout(() => setShowIntro(false), 3500);
    return () => clearTimeout(timer);
  }, []);

  // Feature: Smart Onboarding - check localStorage and start onboarding after intro
  useEffect(() => {
    if (!mounted) return;
    try {
      const completed = localStorage.getItem('aire-bee-onboarding-complete');
      if (completed === 'true') {
        onboardingCompleteRef.current = true;
        setOnboardingStep(4);
      } else {
        // Start onboarding after intro fades
        const timer = setTimeout(() => setOnboardingStep(1), 4000);
        return () => clearTimeout(timer);
      }
    } catch {
      // localStorage not available
    }
  }, [mounted]);

  // Feature: Notification System - load from localStorage and generate notifications
  useEffect(() => {
    if (!mounted) return;
    try {
      const saved = localStorage.getItem('aire-bee-notifications');
      if (saved) {
        const parsed = JSON.parse(saved) as Array<{ id: string; text: string; timestamp: number; read: boolean }>;
        setNotifications(parsed);
      }
      // Check if first visit today
      const today = new Date().toDateString();
      const lastOpen = localStorage.getItem('aire-bee-last-open');
      if (lastOpen !== today) {
        localStorage.setItem('aire-bee-last-open', today);
        if (lastOpen) {
          // Not first ever visit, just first today
          const id = crypto.randomUUID();
          setNotifications((prev) => [{ id, text: 'Welcome back! AIRE-Bee has new updates for you.', timestamp: Date.now(), read: false }, ...prev].slice(0, 20));
        }
      }
    } catch {
      // localStorage not available
    }
  }, [mounted]);

  // Feature: Notification System - persist to localStorage
  useEffect(() => {
    if (!mounted || notifications.length === 0) return;
    try {
      localStorage.setItem('aire-bee-notifications', JSON.stringify(notifications));
    } catch {
      // localStorage not available
    }
  }, [notifications, mounted]);

  // Feature: Notification System - notify on new session
  useEffect(() => {
    if (mounted && messages.length === 1 && messages[0].role === 'user') {
      const id = crypto.randomUUID();
      setNotifications((prev) => [{ id, text: 'New conversation started!', timestamp: Date.now(), read: false }, ...prev].slice(0, 20));
    }
  }, [messages.length, mounted]);

  // Feature: Notification System - notify on bookmark
  useEffect(() => {
    if (mounted && bookmarks.length > 0) {
      const id = crypto.randomUUID();
      setNotifications((prev) => [{ id, text: 'Your conversation was saved', timestamp: Date.now(), read: false }, ...prev].slice(0, 20));
    }
  }, [bookmarks.length, mounted]);

  // Feature: Conversation Themes - load from localStorage
  useEffect(() => {
    if (!mounted) return;
    try {
      const saved = localStorage.getItem('aire-bee-conversation-theme');
      if (saved) setConversationTheme(saved);
    } catch {
      // localStorage not available
    }
  }, [mounted]);

  // Feature: Message Pinning - load from localStorage
  useEffect(() => {
    if (!mounted) return;
    try {
      const saved = localStorage.getItem('aire-bee-pinned-messages');
      if (saved) setPinnedMessages(JSON.parse(saved) as string[]);
    } catch {
      // localStorage not available
    }
  }, [mounted]);

  // Feature: Message Pinning - persist to localStorage
  useEffect(() => {
    if (!mounted) return;
    try {
      localStorage.setItem('aire-bee-pinned-messages', JSON.stringify(pinnedMessages));
    } catch {
      // localStorage not available
    }
  }, [pinnedMessages, mounted]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
      }
      if ((e.metaKey || e.ctrlKey) && e.key === 'f') {
        e.preventDefault();
        setSearchActive(true);
        setTimeout(() => searchInputRef.current?.focus(), 50);
      }
      if (e.key === 'Escape') {
        setSidebarOpen(false);
        setShowAbout(false);
        setShowShortcuts(false);
        setShowBookmarks(false);
        setShowKnowledgeGraph(false);
        setShowImageDialog(false);
        setShowStats(false);
        setShowTimeline(false);
        setShowNotifications(false);
        setShowThemeSelector(false);
        setShowSummary(false);
        setFabOpen(false);
        if (searchActive) {
          setSearchActive(false);
          setSearchQuery('');
        }
      }
      if ((e.metaKey || e.ctrlKey) && e.key === '/') {
        e.preventDefault();
        setShowShortcuts((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [setSidebarOpen, searchActive]);

  // Mouse tracking
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      const x = (e.clientX / window.innerWidth) * 2 - 1;
      const y = -(e.clientY / window.innerHeight) * 2 + 1;
      setMousePosition({ x, y });
    };

    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, [setMousePosition]);

  // Auto-scroll messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Cleanup lip sync on unmount
  useEffect(() => {
    return () => {
      if (lipSyncFrameRef.current) {
        cancelAnimationFrame(lipSyncFrameRef.current);
      }
    };
  }, []);

  // Cleanup streaming on unmount
  useEffect(() => {
    return () => {
      if (streamTimeoutRef.current) {
        clearTimeout(streamTimeoutRef.current);
      }
    };
  }, []);

  // Track message count with bounce effect
  useEffect(() => {
    if (messages.length !== prevMessageCount) {
      setPrevMessageCount(messages.length);
      setMessageCount(messages.length);
      if (messages.length > 0) {
        setIsBouncing(true);
        const timer = setTimeout(() => setIsBouncing(false), 400);
        return () => clearTimeout(timer);
      }
    }
  }, [messages.length, prevMessageCount]);

  // Handle speech recognition transcript
  useEffect(() => {
    if (transcript && !isListening) {
      setInputValue(transcript);
      const timer = setTimeout(() => {
        if (transcript.trim()) {
          sendMessage(transcript.trim());
        }
      }, 600);
      return () => clearTimeout(timer);
    } else if (transcript && isListening) {
      setInputValue(transcript);
    }
  }, [transcript, isListening]);

  // Auto-scroll conversation view
  useEffect(() => {
    if (conversationRef.current) {
      conversationRef.current.scrollTop = conversationRef.current.scrollHeight;
      lastSeenBottomCount.current = messages.length;
      setNewMessagesBelow(0);
    }
  }, [messages, isTyping, streamingText, isStreamingSSE]);

  // Track scroll position for auto-scroll button
  const handleConversationScroll = useCallback(() => {
    if (!conversationRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = conversationRef.current;
    const isNearBottom = scrollHeight - scrollTop - clientHeight < 60;
    setIsScrolledUp(!isNearBottom);
    if (isNearBottom) {
      lastSeenBottomCount.current = messages.length;
      setNewMessagesBelow(0);
    } else {
      setNewMessagesBelow(Math.max(0, messages.length - lastSeenBottomCount.current));
    }
  }, [messages.length]);

  // Scroll to bottom function
  const scrollToBottom = useCallback(() => {
    if (conversationRef.current) {
      conversationRef.current.scrollTo({
        top: conversationRef.current.scrollHeight,
        behavior: reduceMotion ? 'auto' : 'smooth',
      });
      lastSeenBottomCount.current = messages.length;
      setNewMessagesBelow(0);
    }
  }, [messages.length, reduceMotion]);

  // Placeholder suggestion cycling
  useEffect(() => {
    const interval = setInterval(() => {
      setPlaceholderIdx((prev) => (prev + 1) % PLACEHOLDER_SUGGESTIONS.length);
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  // Confetti trigger: fire when animationState transitions TO 'happy'
  useEffect(() => {
    if (animationState === 'happy' && prevAnimState.current !== 'happy') {
      setConfettiKey((prev) => prev + 1);
    }
    prevAnimState.current = animationState;
  }, [animationState]);

  // Load sessions from database when sidebar opens
  const loadSessions = useCallback(async () => {
    setSessionsLoading(true);
    try {
      const res = await fetch('/api/history');
      if (res.ok) {
        const data = await res.json();
        setSessions(data.sessions || []);
      }
    } catch {
      // Silently fail - sessions are optional
    } finally {
      setSessionsLoading(false);
    }
  }, []);

  // Load sessions when sidebar opens
  useEffect(() => {
    if (sidebarOpen) {
      loadSessions();
    }
  }, [sidebarOpen, loadSessions]);

  // Load a session from database
  const loadSession = useCallback(async (sid: string) => {
    try {
      const res = await fetch(`/api/history?sessionId=${sid}`);
      if (res.ok) {
        const data = await res.json();
        // Clear current messages and load the session
        clearMessages();
        // Add each message from the session
        for (const m of data.messages) {
          addMessage({
            role: m.role as 'user' | 'assistant',
            content: m.content,
            emotion: m.emotion || undefined,
            sources: m.sources || [],
          });
        }
        setSidebarOpen(false);
        toast({ title: 'Session loaded', description: 'Chat history restored.' });
      }
    } catch {
      toast({ title: 'Error', description: 'Could not load session.' });
    }
  }, [clearMessages, addMessage, setSidebarOpen, toast]);

  // Delete a session
  const deleteSession = useCallback(async (sid: string) => {
    setDeletingSessionId(sid);
    try {
      const res = await fetch(`/api/history?sessionId=${sid}`, { method: 'DELETE' });
      if (res.ok) {
        setSessions((prev) => prev.filter((s) => s.sessionId !== sid));
        // If we deleted the current session, clear messages
        if (sid === sessionId) {
          clearMessages();
        }
        toast({ title: 'Session deleted', description: 'Chat history removed.' });
      }
    } catch {
      toast({ title: 'Error', description: 'Could not delete session.' });
    } finally {
      setDeletingSessionId(null);
      setConfirmDeleteId(null);
    }
  }, [sessionId, clearMessages, toast]);

  // Copy message to clipboard with formatting
  const copyToClipboard = useCallback(async (text: string, id: string, msg?: { role: string; content: string; timestamp: Date; emotion?: string }) => {
    try {
      let copyText = text;
      if (msg && copyMode === 'markdown') {
        const role = msg.role === 'user' ? 'You' : 'AIRE-Bee';
        const time = new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        copyText = `**${role}** (${time})\n\n${msg.content}`;
        if (msg.emotion) copyText += `\n\n*Emotion: ${msg.emotion}*`;
      } else if (msg) {
        const role = msg.role === 'user' ? 'You' : 'AIRE-Bee';
        const time = new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        copyText = `[${time}] ${role}:\n${msg.content}`;
      }
      await navigator.clipboard.writeText(copyText);
      setCopiedId(id);
      toast({ title: 'Copied!', description: copyMode === 'markdown' ? 'Copied as Markdown' : 'Copied to clipboard' });
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // Fallback
    }
  }, [copyMode, toast]);

  // Toggle voice input
  const toggleVoiceInput = useCallback(() => {
    if (!isSpeechSupported) {
      toast({
        title: 'Voice input not supported',
        description: 'Your browser does not support speech recognition. Try Chrome or Edge.',
      });
      return;
    }
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  }, [isSpeechSupported, isListening, startListening, stopListening, toast]);

  // Export conversation
  const exportConversation = useCallback(() => {
    if (messages.length === 0) return;

    const date = new Date().toISOString().slice(0, 10);
    let content = `AIRE-Bee Conversation Export\n${'='.repeat(40)}\nDate: ${new Date().toLocaleString()}\n${'='.repeat(40)}\n\n`;

    messages.forEach((msg) => {
      const role = msg.role === 'user' ? 'You' : 'AIRE-Bee';
      const time = msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      content += `[${time}] ${role}:\n${msg.content}\n`;
      if (msg.emotion) content += `  Emotion: ${msg.emotion}\n`;
      if (msg.sources && msg.sources.length > 0) {
        content += `  Sources: ${msg.sources.map((s) => s.title || s.url).join(', ')}\n`;
      }
      content += '\n';
    });

    content += `${'='.repeat(40)}\nExported from AIRE-Bee · AI Research & Education Lab\n`;

    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `AIRE-Bee-Conversation-${date}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    toast({ title: 'Conversation exported!', description: 'Your chat has been downloaded.' });
  }, [messages, toast]);

  // Share conversation - copy summary to clipboard
  const shareConversation = useCallback(async () => {
    if (messages.length === 0) return;

    const date = new Date().toLocaleDateString();
    const firstUserMsg = messages.find((m) => m.role === 'user');
    const assistantMsgs = messages.filter((m) => m.role === 'assistant');

    const summary = [
      'AIRE-Bee Chat Summary',
      date,
      '',
      `Topic: ${firstUserMsg ? firstUserMsg.content : 'General conversation'}`,
      '',
      'Key Points:',
      ...assistantMsgs.slice(0, 2).map((m, i) => `  ${i + 1}. ${m.content.substring(0, 100)}${m.content.length > 100 ? '...' : ''}`),
      '',
      'Shared from AIRE-Bee | AI Research & Education Lab',
    ].join('\n');

    try {
      await navigator.clipboard.writeText(summary);
      toast({ title: 'Conversation summary copied to clipboard!' });
    } catch {
      toast({ title: 'Could not copy to clipboard', description: 'Please try again.' });
    }
  }, [messages, toast]);

  // Fetch quick reply suggestions after AI response
  const fetchSuggestions = useCallback(async (lastMessage: string, context?: string) => {
    setSuggestionsLoading(true);
    setSuggestions([]);
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000);

      const res = await fetch('/api/suggestions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lastMessage, conversationContext: context }),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (res.ok) {
        const data = await res.json();
        setSuggestions(data.suggestions || []);
      } else {
        setSuggestions([
          'Tell me more about this',
          "How does this relate to Dr. Zahra's work?",
          'What are the practical implications?',
        ]);
      }
    } catch {
      setSuggestions([
        'Tell me more about this',
        "How does this relate to Dr. Zahra's work?",
        'What are the practical implications?',
      ]);
    } finally {
      setSuggestionsLoading(false);
    }
  }, []);

  // Handle reaction click
  const handleReaction = useCallback((msgId: string, type: 'up' | 'down') => {
    setReactions((prev) => {
      const current = prev[msgId];
      if (current === type) {
        return { ...prev, [msgId]: null };
      }
      return { ...prev, [msgId]: type };
    });
    toast({ title: 'Thanks for your feedback!', description: type === 'up' ? 'Glad this was helpful! 🐝' : 'We\'ll try to improve! 🐝' });
  }, [toast]);

  // Streaming text effect
  const startStreaming = useCallback((text: string, msgId: string) => {
    // Cancel any existing stream
    if (streamTimeoutRef.current) {
      clearTimeout(streamTimeoutRef.current);
    }

    setStreamingMsgId(msgId);
    setStreamingText('');
    let idx = 0;

    const streamNext = () => {
      if (idx < text.length) {
        // Stream 1-3 characters at a time for natural look
        const chunkSize = Math.min(1 + Math.floor(Math.random() * 2), text.length - idx);
        idx += chunkSize;
        setStreamingText(text.substring(0, idx));
        streamTimeoutRef.current = setTimeout(streamNext, 20 + Math.random() * 15);
      } else {
        setStreamingMsgId(null);
        setStreamingText('');
      }
    };

    streamNext();
  }, []);

  // Cancel streaming
  const cancelStreaming = useCallback(() => {
    if (streamTimeoutRef.current) {
      clearTimeout(streamTimeoutRef.current);
    }
    if (sseAbortRef.current) {
      sseAbortRef.current.abort();
      sseAbortRef.current = null;
    }
    setStreamingMsgId(null);
    setStreamingText('');
    setIsStreamingSSE(false);
  }, []);

  // Lip sync using audio analyser
  const startLipSync = useCallback((analyser: AnalyserNode) => {
    const dataArray = new Uint8Array(analyser.frequencyBinCount);

    const updateLipSync = () => {
      analyser.getByteFrequencyData(dataArray);
      let sum = 0;
      for (let i = 0; i < dataArray.length; i++) {
        sum += dataArray[i];
      }
      const avg = sum / dataArray.length;
      const mouthValue = Math.min(avg / 80, 1);
      setMouthOpen(mouthValue);
      lipSyncFrameRef.current = requestAnimationFrame(updateLipSync);
    };

    updateLipSync();
  }, [setMouthOpen]);

  // Play audio with lip sync
  const playAudio = useCallback(async (base64Audio: string) => {
    if (!audioContext) return;

    return new Promise<void>(async (resolve) => {
      try {
        if (audioContext.state === 'suspended') {
          await audioContext.resume();
        }

        const binaryString = atob(base64Audio);
        const bytes = new Uint8Array(binaryString.length);
        for (let i = 0; i < binaryString.length; i++) {
          bytes[i] = binaryString.charCodeAt(i);
        }

        const audioBuffer = await audioContext.decodeAudioData(bytes.buffer);

        const analyser = audioContext.createAnalyser();
        analyser.fftSize = 256;
        analyserRef.current = analyser;

        const source = audioContext.createBufferSource();
        source.buffer = audioBuffer;
        source.connect(analyser);
        analyser.connect(audioContext.destination);
        audioSourceRef.current = source;

        setAnimationState('talking');
        setIsSpeaking(true);
        startLipSync(analyser);
        source.start(0);

        source.onended = () => {
          setAnimationState('idle');
          setIsSpeaking(false);
          setMouthOpen(0);
          cancelAnimationFrame(lipSyncFrameRef.current);
          audioSourceRef.current = null;
          analyserRef.current = null;
          resolve();
        };
      } catch (error) {
        console.error('Audio playback error:', error);
        setAnimationState('idle');
        setIsSpeaking(false);
        setMouthOpen(0);
        resolve();
      }
    });
  }, [audioContext, setAnimationState, setIsSpeaking, setMouthOpen, startLipSync]);

  // Stop current audio
  const stopAudio = useCallback(() => {
    if (audioSourceRef.current) {
      try {
        audioSourceRef.current.stop();
      } catch {
        // Source may already be stopped
      }
      audioSourceRef.current = null;
    }
    cancelAnimationFrame(lipSyncFrameRef.current);
    setAnimationState('idle');
    setIsSpeaking(false);
    setMouthOpen(0);
  }, [setAnimationState, setIsSpeaking, setMouthOpen]);

  const splitTextForTTS = useCallback((text: string) => {
    const normalized = text.replace(/\s+/g, ' ').trim();
    if (!normalized) {
      return [] as Array<{ serial: number; text: string }>;
    }

    const sentences = normalized.match(/[^.!?]+[.!?]+|[^.!?]+$/g) || [normalized];
    const chunks: Array<{ serial: number; text: string }> = [];
    let buffer = '';

    const pushBuffer = () => {
      const trimmed = buffer.trim();
      if (trimmed) {
        chunks.push({ serial: chunks.length + 1, text: trimmed });
      }
      buffer = '';
    };

    for (const sentence of sentences) {
      const trimmedSentence = sentence.trim();
      if (!trimmedSentence) continue;

      if (trimmedSentence.length > TTS_CHUNK_MAX_LENGTH) {
        pushBuffer();
        for (let index = 0; index < trimmedSentence.length; index += TTS_CHUNK_MAX_LENGTH) {
          const slice = trimmedSentence.slice(index, index + TTS_CHUNK_MAX_LENGTH).trim();
          if (slice) {
            chunks.push({ serial: chunks.length + 1, text: slice });
          }
        }
        continue;
      }

      const candidate = buffer ? `${buffer} ${trimmedSentence}` : trimmedSentence;
      if (candidate.length <= TTS_CHUNK_MAX_LENGTH) {
        buffer = candidate;
      } else {
        pushBuffer();
        buffer = trimmedSentence;
      }
    }

    pushBuffer();
    return chunks;
  }, []);

  const resetTTSQueue = useCallback(() => {
    ttsQueueRunIdRef.current += 1;
    ttsQueueRef.current = [];
    stopAudio();
  }, [stopAudio]);

  const playTTSQueue = useCallback(async (text: string) => {
    if (!audioEnabled) return;

    const runId = ++ttsQueueRunIdRef.current;
    const queue = splitTextForTTS(text);
    ttsQueueRef.current = queue;

    if (queue.length === 0) {
      return;
    }

    const chunkPromises = queue.map(async (chunk) => {
      try {
        const ttsResponse = await fetch('/api/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: chunk.text }),
        });
        const ttsData = await ttsResponse.json();
        return {
          serial: chunk.serial,
          audio: ttsData.audioAvailable && ttsData.audio ? (ttsData.audio as string) : null,
        };
      } catch (error) {
        console.warn('TTS chunk failed:', error);
        return { serial: chunk.serial, audio: null };
      }
    });

    const readyChunks = new Map<number, string | null>();
    let nextSerial = 1;

    while (chunkPromises.length > 0) {
      const wrappedPromises = chunkPromises.map((promise, index) => (
        promise.then((result) => ({ result, index }))
      ));

      const { result, index } = await Promise.race(wrappedPromises);
      chunkPromises.splice(index, 1);
      readyChunks.set(result.serial, result.audio);

      while (readyChunks.has(nextSerial)) {
        if (ttsQueueRunIdRef.current !== runId) {
          return;
        }

        const audio = readyChunks.get(nextSerial);
        readyChunks.delete(nextSerial);

        if (audio) {
          await playAudio(audio);
        }

        nextSerial += 1;
      }
    }

    if (ttsQueueRunIdRef.current === runId) {
      ttsQueueRef.current = [];
    }
  }, [audioEnabled, playAudio, splitTextForTTS]);

  // Send message with SSE streaming
  const sendMessage = useCallback(async (message: string) => {
    if (!message.trim() || isTyping) return;

    const userMessage = message.trim();
    setInputValue('');
    resetTTSQueue();
    addMessage({ role: 'user', content: userMessage });
    setAnimationState('thinking');
    setIsTyping(true);
    stopAudio();
    cancelStreaming();
    setSuggestions([]);

    // Create a placeholder assistant message for streaming
    const tempId = crypto.randomUUID();
    setStreamingMsgId(tempId);
    setStreamingText('');
    setIsStreamingSSE(true);

    try {
      const abortController = new AbortController();
      sseAbortRef.current = abortController;

      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: userMessage,
          sessionId,
          stream: true,
        }),
        signal: abortController.signal,
      });

      if (!response.ok) {
        throw new Error('Failed to get response');
      }

      // Check if the response is SSE
      const contentType = response.headers.get('content-type') || '';
      if (contentType.includes('text/event-stream')) {
        // SSE streaming mode
        setAnimationState('talking');

        const reader = response.body?.getReader();
        if (!reader) throw new Error('No response body');

        const decoder = new TextDecoder();
        let fullText = '';
        let finalText = '';
        let finalEmotion = 'idle' as AnimationState;
        let finalSources: Array<{ title: string; url: string }> = [];
        let finalSessionId = sessionId;

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const chunk = decoder.decode(value, { stream: true });
          const lines = chunk.split('\n');

          for (const line of lines) {
            if (line.startsWith('data: ')) {
              try {
                const data = JSON.parse(line.slice(6));

                if (data.type === 'token') {
                  fullText += data.content;
                  setStreamingText(fullText);
                } else if (data.type === 'done') {
                  finalEmotion = (data.emotion || 'idle') as AnimationState;
                  finalSources = data.sources || [];
                  finalSessionId = data.sessionId || sessionId;
                  finalText = data.text || '';
                } else if (data.type === 'error') {
                  throw new Error(data.message || 'Stream error');
                }
              } catch {
                // Skip unparseable lines
              }
            }
          }
        }

        // Streaming complete - add the final message
        // Use finalText (parsed by server) instead of raw fullText
        const displayText = finalText || fullText || 'No response received.';

        setStreamingMsgId(null);
        setStreamingText('');
        setIsStreamingSSE(false);

        addMessage({
          role: 'assistant',
          content: displayText,
          emotion: finalEmotion,
          sources: finalSources,
        });

        setAnimationState(finalEmotion);
        setIsTyping(false);

        // Fetch suggestions for the response
        if (displayText) {
          const convContext = messages.slice(-4).map((m) => `${m.role}: ${m.content}`).join('\n');
          fetchSuggestions(displayText, convContext);
        }

        // Try TTS
        if (displayText) {
          try {
            await playTTSQueue(displayText);
          } catch (ttsError) {
            console.warn('TTS failed:', ttsError);
          }
        }

        if (!audioEnabled) {
          setTimeout(() => setAnimationState('idle'), 3000);
        }
      } else {
        // Non-streaming fallback (JSON response)
        const data = await response.json();
        const emotion = data.emotion as AnimationState || 'idle';

        setStreamingMsgId(null);
        setStreamingText('');
        setIsStreamingSSE(false);

        addMessage({
          role: 'assistant',
          content: data.text,
          emotion,
          sources: data.sources || [],
        });

        setAnimationState(emotion);
        setIsTyping(false);

        // Start simulated streaming on the last assistant message
        const msgs = useChatStore.getState().messages;
        const lastMsg = msgs[msgs.length - 1];
        if (lastMsg && lastMsg.role === 'assistant') {
          startStreaming(data.text, lastMsg.id);
        }

        // Fetch suggestions
        if (data.text) {
          const convContext = messages.slice(-4).map((m) => `${m.role}: ${m.content}`).join('\n');
          fetchSuggestions(data.text, convContext);
        }

        // Try TTS
        if (data.text) {
          try {
            await playTTSQueue(data.text);
          } catch (ttsError) {
            console.warn('TTS failed:', ttsError);
          }
        }

        if (!audioEnabled) {
          setTimeout(() => setAnimationState('idle'), 3000);
        }
      }
    } catch (error) {
      console.error('Chat error:', error);
      setStreamingMsgId(null);
      setStreamingText('');
      setIsStreamingSSE(false);
      addMessage({
        role: 'assistant',
        content: "Bzzzt! Something went wrong with my hive's connection. Please try again! 🐝",
        emotion: 'serious',
      });
      setAnimationState('serious');
      setIsTyping(false);
      setTimeout(() => setAnimationState('idle'), 2000);
    }
  }, [isTyping, sessionId, audioEnabled, messages, addMessage, setAnimationState, setIsTyping, stopAudio, playAudio, cancelStreaming, startStreaming, fetchSuggestions]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (inputValue.trim()) {
      setSendPulsing(true);
      setTimeout(() => setSendPulsing(false), 400);
    }
    sendMessage(inputValue);
  };

  const handleSuggestionClick = (question: string) => {
    sendMessage(question);
  };

  const handleTopicClick = (topic: string) => {
    sendMessage(`Tell me about ${topic} in Dr. Zahra's research`);
  };

  const handleResearchCardClick = (title: string) => {
    sendMessage(`Tell me about ${title}`);
  };

  const toggleAudio = () => {
    if (audioEnabled && isSpeaking) stopAudio();
    if (audioEnabled) {
      resetTTSQueue();
    }
    setAudioEnabled(!audioEnabled);
  };

  const handleReset = () => {
    stopAudio();
    cancelStreaming();
    clearMessages();
    setAnimationState('idle');
    setReactions({});
    setSuggestions([]);
    setShowBookmarks(false);
    setSearchActive(false);
    setSearchQuery('');
    setPinnedMessages([]);
    lastSeenBottomCount.current = 0;
    setNewMessagesBelow(0);
  };

  const handleNewChat = () => {
    handleReset();
    setSidebarOpen(false);
  };

  const handlePublicationClick = (topic: string) => {
    sendMessage(`Tell me about ${topic}`);
  };

  const handleBookmarkToggle = (msgId: string) => {
    toggleBookmark(msgId);
    if (!bookmarks.includes(msgId)) {
      toast({ title: 'Message bookmarked!' });
    }
  };

  const handleQuickReplyClick = (suggestion: string) => {
    setSuggestions([]);
    sendMessage(suggestion);
  };

  const scrollToMessage = (msgId: string) => {
    const el = document.getElementById(`msg-${msgId}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      // Brief highlight
      el.classList.add('ring-2', 'ring-honey/40');
      setTimeout(() => {
        el.classList.remove('ring-2', 'ring-honey/40');
      }, 2000);
    }
    setShowBookmarks(false);
  };

  // Feature: Notification System - add notification helper
  const addNotification = useCallback((text: string) => {
    const id = crypto.randomUUID();
    setNotifications((prev) => [
      { id, text, timestamp: Date.now(), read: false },
      ...prev,
    ].slice(0, 20));
  }, []);

  // Feature: Notification System - dismiss notification
  const dismissNotification = useCallback((id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  }, []);

  // Feature: Notification System - mark all as read
  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  // Feature: Message Pinning - toggle pin
  const togglePinMessage = useCallback((msgId: string) => {
    setPinnedMessages((prev) => {
      if (prev.includes(msgId)) {
        return prev.filter((id) => id !== msgId);
      }
      if (prev.length >= 5) {
        toast({ title: 'Maximum 5 pinned messages', description: 'Unpin a message first.' });
        return prev;
      }
      toast({ title: 'Message pinned!' });
      return [...prev, msgId];
    });
  }, [toast]);

  // Feature: Conversation Themes - set theme
  const setConversationThemeAndSave = useCallback((theme: string) => {
    setConversationTheme(theme);
    try {
      localStorage.setItem('aire-bee-conversation-theme', theme);
    } catch {
      // localStorage not available
    }
    toast({ title: `Theme changed to ${theme.charAt(0).toUpperCase() + theme.slice(1)}` });
  }, [toast]);

  // Feature: AI Conversation Summary
  const generateSummary = useCallback(async () => {
    if (messages.length === 0) return;
    setSummaryLoading(true);
    setShowSummary(true);
    try {
      const res = await fetch('/api/summarize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: messages.map((m) => ({ role: m.role, content: m.content })) }),
      });
      if (res.ok) {
        const data = await res.json();
        setSummaryText(data.summary || 'No summary generated.');
      } else {
        setSummaryText('Failed to generate summary. Please try again.');
      }
    } catch {
      setSummaryText('Failed to generate summary. Please try again.');
    } finally {
      setSummaryLoading(false);
    }
  }, [messages]);

  // Feature: Copy summary to clipboard
  const copySummary = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(summaryText);
      toast({ title: 'Summary copied to clipboard!' });
    } catch {
      toast({ title: 'Could not copy', description: 'Please try again.' });
    }
  }, [summaryText, toast]);

  // Generate image from assistant message
  const handleGenerateImage = useCallback(async (msgContent: string, msgId: string) => {
    setGeneratingImageMsgId(msgId);
    try {
      const summary = msgContent.length > 200 ? msgContent.substring(0, 200) + '...' : msgContent;
      const res = await fetch('/api/generate-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: summary }),
      });

      if (res.ok) {
        const data = await res.json();
        if (data.image) {
          setGeneratedImage(data.image);
          setShowImageDialog(true);
        } else {
          toast({ title: 'Image generation unavailable', description: data.message || 'Please try again later.' });
        }
      } else {
        toast({ title: 'Image generation failed', description: 'Could not generate image. Please try again.' });
      }
    } catch {
      toast({ title: 'Image generation error', description: 'Something went wrong. Please try again.' });
    } finally {
      setGeneratingImageMsgId(null);
    }
  }, [toast]);

  // Download generated image
  const handleDownloadImage = useCallback(() => {
    if (!generatedImage) return;
    const link = document.createElement('a');
    link.href = `data:image/png;base64,${generatedImage}`;
    link.download = `AIRE-Bee-visualization-${Date.now()}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast({ title: 'Image downloaded!' });
  }, [generatedImage, toast]);

  // Fetch knowledge graph data
  const fetchKnowledgeGraph = useCallback(async (topic?: string) => {
    setKnowledgeGraphLoading(true);
    try {
      const res = await fetch('/api/knowledge-graph', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic }),
      });
      if (res.ok) {
        const data = await res.json();
        setKnowledgeGraphData(data);
      } else {
        toast({ title: 'Could not load knowledge graph', description: 'Please try again.' });
      }
    } catch {
      toast({ title: 'Knowledge graph error', description: 'Something went wrong.' });
    } finally {
      setKnowledgeGraphLoading(false);
    }
  }, [toast]);

  // Format message content with styling for code, links, lists, blockquotes
  const formatMessageContent = useCallback((content: string) => {
    if (!content) return null;

    const lines = content.split('\n');
    const elements: React.ReactNode[] = [];
    let inCodeBlock = false;
    let codeBlockContent = '';
    let codeBlockIdx = 0;
    let listItems: string[] = [];
    let listType: 'ul' | 'ol' = 'ul';
    let keyIdx = 0;

    const flushList = () => {
      if (listItems.length === 0) return;
      const Tag = listType === 'ol' ? 'ol' : 'ul';
      elements.push(
        <Tag key={`list-${keyIdx++}`}>
          {listItems.map((item, li) => <li key={li}>{item}</li>)}
        </Tag>
      );
      listItems = [];
    };

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];

      // Code block handling
      if (line.startsWith('```')) {
        if (inCodeBlock) {
          elements.push(
            <pre key={`code-${codeBlockIdx++}`}><code>{codeBlockContent.trimEnd()}</code></pre>
          );
          codeBlockContent = '';
          inCodeBlock = false;
        } else {
          flushList();
          inCodeBlock = true;
        }
        continue;
      }

      if (inCodeBlock) {
        codeBlockContent += (codeBlockContent ? '\n' : '') + line;
        continue;
      }

      // Empty line = paragraph break
      if (line.trim() === '') {
        flushList();
        continue;
      }

      // Blockquote
      if (line.startsWith('>')) {
        flushList();
        const quoteText = line.replace(/^>\s*/, '');
        elements.push(<blockquote key={`bq-${keyIdx++}`}>{quoteText}</blockquote>);
        continue;
      }

      // Ordered list
      if (/^\d+\.\s/.test(line)) {
        if (listType !== 'ol') { flushList(); listType = 'ol'; }
        listItems.push(line.replace(/^\d+\.\s*/, ''));
        continue;
      }

      // Unordered list
      if (/^[-*]\s/.test(line)) {
        if (listType !== 'ul') { flushList(); listType = 'ul'; }
        listItems.push(line.replace(/^[-*]\s*/, ''));
        continue;
      }

      // Regular paragraph
      flushList();

      // Inline formatting: code, links
      const parts = line.split(/(`[^`]+`|\[([^\]]+)\]\(([^)]+)\))/);
      const inlineElements: React.ReactNode[] = [];
      for (let j = 0; j < parts.length; j++) {
        const part = parts[j];
        if (!part) continue;
        if (part.startsWith('`') && part.endsWith('`')) {
          inlineElements.push(<code key={`ic-${keyIdx}-${j}`}>{part.slice(1, -1)}</code>);
        } else {
          // Check for URLs
          const urlRegex = /(https?:\/\/[^\s<]+)/g;
          const urlParts = part.split(urlRegex);
          for (let k = 0; k < urlParts.length; k++) {
            if (/^https?:\/\//.test(urlParts[k])) {
              inlineElements.push(<a key={`url-${keyIdx}-${j}-${k}`} href={urlParts[k]} target="_blank" rel="noopener noreferrer">{urlParts[k]}</a>);
            } else if (urlParts[k]) {
              inlineElements.push(<span key={`txt-${keyIdx}-${j}-${k}`}>{urlParts[k]}</span>);
            }
          }
        }
      }
      elements.push(<p key={`p-${keyIdx++}`}>{inlineElements}</p>);
    }

    // Flush remaining list
    flushList();

    // Flush remaining code block
    if (inCodeBlock && codeBlockContent) {
      elements.push(
        <pre key={`code-${codeBlockIdx++}`}><code>{codeBlockContent.trimEnd()}</code></pre>
      );
    }

    return elements;
  }, []);

  // Open knowledge graph panel
  const openKnowledgeGraph = useCallback(() => {
    setShowKnowledgeGraph(true);
    if (!knowledgeGraphData) {
      fetchKnowledgeGraph();
    }
  }, [knowledgeGraphData, fetchKnowledgeGraph]);

  // Handle knowledge graph node click - send as chat question
  const handleGraphNodeClick = useCallback((nodeLabel: string) => {
    setShowKnowledgeGraph(false);
    sendMessage(`Tell me about ${nodeLabel} in Dr. Zahra's research`);
  }, [sendMessage]);

  const isHappy = animationState === 'happy';
  const charCount = inputValue.length;
  const maxChars = 2000;
  const currentPlaceholder = PLACEHOLDER_SUGGESTIONS[placeholderIdx];

  // Feature: Search filtering
  const filteredMessages = useMemo(() => {
    if (!searchQuery.trim()) return messages;
    const q = searchQuery.toLowerCase();
    return messages.filter((msg) => msg.content.toLowerCase().includes(q));
  }, [messages, searchQuery]);

  const searchMatchCount = searchQuery.trim() ? filteredMessages.length : 0;

  // Feature: Highlight matching text
  const highlightText = useCallback((text: string, query: string) => {
    if (!query.trim()) return text;
    const parts = text.split(new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi'));
    return parts.map((part, i) =>
      part.toLowerCase() === query.toLowerCase()
        ? <mark key={i} className="search-highlight">{part}</mark>
        : part
    );
  }, []);

  // Feature: Chat statistics computation
  const chatStats = useMemo(() => {
    if (messages.length === 0) return null;
    const userMsgs = messages.filter((m) => m.role === 'user');
    const assistantMsgs = messages.filter((m) => m.role === 'assistant');
    const emotionCounts: Record<string, number> = {};
    for (const m of assistantMsgs) {
      if (m.emotion) emotionCounts[m.emotion] = (emotionCounts[m.emotion] || 0) + 1;
    }
    const mostCommonEmotion = Object.entries(emotionCounts).sort(([, a], [, b]) => b - a)[0]?.[0] || 'N/A';
    const avgAssistantLength = assistantMsgs.length > 0
      ? Math.round(assistantMsgs.reduce((sum, m) => sum + m.content.length, 0) / assistantMsgs.length)
      : 0;
    const firstTime = messages[0]?.timestamp ? new Date(messages[0].timestamp) : new Date();
    const lastTime = messages[messages.length - 1]?.timestamp ? new Date(messages[messages.length - 1].timestamp) : new Date();
    const durationMs = lastTime.getTime() - firstTime.getTime();
    const durationMin = Math.floor(durationMs / 60000);
    const durationHr = Math.floor(durationMin / 60);
    const durationStr = durationHr > 0 ? `${durationHr}h ${durationMin % 60}m` : `${durationMin}m`;

    // Word frequency analysis
    const wordFreq: Record<string, number> = {};
    for (const m of messages) {
      const tokens = m.content.toLowerCase().replace(/[^a-z\s]/g, ' ').split(/\s+/);
      for (const t of tokens) {
        const w = t.trim();
        if (w.length > 3 && !STOP_WORDS.has(w)) {
          wordFreq[w] = (wordFreq[w] || 0) + 1;
        }
      }
    }
    const topWords = Object.entries(wordFreq).sort(([, a], [, b]) => b - a).slice(0, 5);
    const maxWordFreq = topWords.length > 0 ? topWords[0][1] : 1;

    // Emotion distribution for donut chart
    const emotionDist = Object.entries(emotionCounts).sort(([, a], [, b]) => b - a);
    const totalEmotions = emotionDist.reduce((sum, [, count]) => sum + count, 0);
    const emotionColors: Record<string, string> = {
      happy: '#FFB800', serious: '#8b5cf6', thinking: '#3b82f6', idle: '#10b981',
    };

    // Research area detection from message content
    const researchKeywords: Record<string, string[]> = {
      'Algorithmic Bias': ['bias', 'algorithm', 'fairness', 'discrimination', 'equity'],
      'Child Psychology': ['child', 'children', 'psychology', 'development', 'pediatric'],
      'AI in Education': ['education', 'learning', 'edtech', 'teaching', 'school', 'classroom'],
      'Social Justice': ['justice', 'social', 'equity', 'inclusion', 'diversity', 'marginalized'],
      'Culturally Responsive': ['cultural', 'culturally', 'responsive', 'diverse', 'multicultural'],
      'Ethics in AI': ['ethics', 'ethical', 'moral', 'responsible', 'accountability'],
      'Digital Equity': ['digital', 'access', 'divide', 'underserved', 'gap'],
    };
    const researchAreaCounts: Record<string, number> = {};
    for (const m of messages) {
      const lowerContent = m.content.toLowerCase();
      for (const [area, keywords] of Object.entries(researchKeywords)) {
        if (keywords.some((kw) => lowerContent.includes(kw))) {
          researchAreaCounts[area] = (researchAreaCounts[area] || 0) + 1;
        }
      }
    }
    const topResearchAreas = Object.entries(researchAreaCounts)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 5);
    const maxAreaCount = topResearchAreas.length > 0 ? topResearchAreas[0][1] : 1;

    return {
      totalMessages: messages.length,
      userCount: userMsgs.length,
      assistantCount: assistantMsgs.length,
      ratio: userMsgs.length > 0 ? (assistantMsgs.length / userMsgs.length).toFixed(1) : '0',
      mostCommonEmotion,
      avgAssistantLength,
      durationStr,
      durationMin,
      topWords,
      maxWordFreq,
      emotionDist,
      totalEmotions,
      emotionColors,
      topResearchAreas,
      maxAreaCount,
    };
  }, [messages]);

  // Feature: Message timestamp grouping
  const getTimeGroupLabel = useCallback((date: Date, prevDate: Date | null) => {
    if (!prevDate) return null;
    const diffMs = date.getTime() - prevDate.getTime();
    if (diffMs < 5 * 60 * 1000) return null; // Less than 5 minutes gap
    const now = new Date();
    const diffFromNow = now.getTime() - date.getTime();
    const isToday = date.toDateString() === now.toDateString();
    const yesterday = new Date(now);
    yesterday.setDate(yesterday.getDate() - 1);
    const isYesterday = date.toDateString() === yesterday.toDateString();

    if (diffFromNow < 60 * 1000) return 'Just now';
    if (diffFromNow < 60 * 60 * 1000) return `${Math.floor(diffFromNow / 60000)} minutes ago`;
    if (isToday) return 'Today';
    if (isYesterday) return 'Yesterday';
    return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
  }, []);

  return (
    <div className={`h-screen flex flex-col overflow-hidden relative warm-gradient-soft honeycomb-bg noise-texture dark-vignette transition-colors duration-300 ${reduceMotion ? 'reduce-motion' : ''}`}>
      {/* Animated gradient mesh background */}
      {mounted && <div className="gradient-mesh-bg"><div className="gradient-mesh-blob-3" /></div>}
      {/* Skip-to-content link for accessibility */}
      <a href="#main-content" className="skip-to-content">
        Skip to main content
      </a>

      {/* ARIA live region for new messages */}
      <div aria-live="polite" aria-atomic="true" className="sr-only" id="new-message-announcer" />

      {/* Decorative layers with parallax - client only to prevent hydration mismatch */}
      {mounted && <HoneycombParticles mousePos={mousePosition} />}
      {mounted && <FloatingHexagons mousePos={mousePosition} />}
      {mounted && <CursorTrail mousePos={mousePosition} />}
      {mounted && <HoneyDripDecoration />}
      {mounted && <BeeTrailDots />}

      {/* Welcome intro overlay - enhanced with honeycomb grid, particles, staggered text - client only */}
      <AnimatePresence>
        {mounted && showIntro && (
          <motion.div
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.8 }}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-gradient-to-br from-amber-50 via-yellow-50 to-orange-50 dark:from-slate-900 dark:via-slate-900 dark:to-amber-950 welcome-honeycomb-svg cursor-pointer transition-colors duration-300 overflow-hidden"
            onClick={() => setShowIntro(false)}
          >
            {/* Animated honeycomb grid background */}
            <div className="absolute inset-0 pointer-events-none" suppressHydrationWarning>
              {Array.from({ length: 12 }, (_, i) => {
                const col = i % 4;
                const row = Math.floor(i / 4);
                const x = 15 + col * 25 + (row % 2 === 1 ? 12 : 0);
                const y = 15 + row * 30;
                return (
                  <div
                    key={i}
                    className="absolute honeycomb-grid-cell"
                    style={{
                      left: `${x}%`,
                      top: `${y}%`,
                      '--hex-grid-delay': `${0.1 + i * 0.06}s`,
                      '--hex-grid-opacity': 0.06 + sr(i * 11 + 50) * 0.04,
                    } as React.CSSProperties}
                  >
                    <svg width="40" height="35" viewBox="0 0 60 52" fill="none">
                      <polygon points="30,0 60,15 60,37 30,52 0,37 0,15" stroke="rgba(255,184,0,0.3)" strokeWidth="1" fill="rgba(255,184,0,0.03)" />
                    </svg>
                  </div>
                );
              })}
            </div>

            {/* Floating honey droplets */}
            <div className="absolute inset-0 pointer-events-none" suppressHydrationWarning>
              {Array.from({ length: 6 }, (_, i) => {
                const dx = 15 + sr(i * 11 + 200) * 70;
                const dy = 70 + sr(i * 11 + 210) * 25;
                return (
                  <div
                    key={`drop-${i}`}
                    className="absolute honey-droplet rounded-full"
                    style={{
                      left: `${dx}%`,
                      top: `${dy}%`,
                      width: 3 + sr(i * 11 + 220) * 3,
                      height: 5 + sr(i * 11 + 230) * 4,
                      background: `rgba(255, 184, 0, ${0.2 + sr(i * 11 + 240) * 0.2})`,
                      '--droplet-rise': `${-60 - sr(i * 11 + 250) * 40}px`,
                      '--droplet-duration': `${4 + sr(i * 11 + 260) * 4}s`,
                      '--droplet-delay': `${sr(i * 11 + 270) * 5}s`,
                    } as React.CSSProperties}
                  />
                );
              })}
            </div>

            {/* Floating honey particles */}
            <div className="absolute inset-0 pointer-events-none" suppressHydrationWarning>
              {Array.from({ length: 8 }, (_, i) => {
                const px = 10 + sr(i * 9 + 30) * 80;
                const py = 60 + sr(i * 9 + 40) * 35;
                return (
                  <div
                    key={i}
                    className="absolute honey-particle-float"
                    style={{
                      left: `${px}%`,
                      top: `${py}%`,
                      width: 4 + sr(i * 9 + 50) * 4,
                      height: 4 + sr(i * 9 + 50) * 4,
                      borderRadius: '50%',
                      backgroundColor: `rgba(255, 184, 0, ${0.3 + sr(i * 9 + 60) * 0.3})`,
                      '--honey-float-y': `${-40 - sr(i * 9 + 70) * 40}px`,
                      '--honey-float-x': `${-15 + sr(i * 9 + 80) * 30}px`,
                      '--honey-float-duration': `${3 + sr(i * 9 + 90) * 3}s`,
                      '--honey-float-delay': `${sr(i * 9 + 100) * 3}s`,
                    } as React.CSSProperties}
                  />
                );
              })}
            </div>

            <div className="flex flex-col items-center gap-3 text-center px-6 relative z-10">
              {/* Bee icon with dramatic entrance + pulsing glow */}
              <div className="welcome-bee-entrance">
                <div className="welcome-glow-pulse breathe-glow rounded-3xl">
                  <div className="w-24 h-24 rounded-3xl bg-gradient-to-br from-honey to-amber-warm flex items-center justify-center shadow-2xl shadow-honey/30">
                    <motion.span
                      className="text-5xl"
                      animate={{ y: [0, -6, 0] }}
                      transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
                    >
                      🐝
                    </motion.span>
                  </div>
                </div>
              </div>

              {/* Staggered text: "Welcome to" then "AIRE-Bee" */}
              <motion.p
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4, duration: 0.5 }}
                className="text-sm text-amber-700/50 dark:text-amber-300/40 font-medium tracking-wider uppercase"
              >
                Welcome to
              </motion.p>
              <motion.h1
                initial={{ opacity: 0, y: 20, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ delay: 0.6, duration: 0.5, ease: 'easeOut' }}
                className="text-4xl font-extrabold bg-gradient-to-r from-amber-700 via-amber-600 to-yellow-500 dark:from-amber-400 dark:via-yellow-400 dark:to-honey bg-clip-text text-transparent gradient-text-animate"
              >
                AIRE-Bee
              </motion.h1>

              {/* Subtitle with stagger */}
              <motion.p
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.9, duration: 0.5 }}
                className="text-xs text-amber-800/50 dark:text-amber-200/40 font-medium max-w-xs tracking-wide"
              >
                AI Research &amp; Education Lab
              </motion.p>

              {/* Description */}
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 1.2, duration: 0.4 }}
                className="text-[11px] text-amber-800/35 dark:text-amber-200/25 max-w-xs"
              >
                Your AI companion exploring research in child psychology &amp; education
              </motion.p>

              {/* Click to start hint */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 1.8 }}
                className="flex items-center gap-2 mt-1"
              >
                <div className="w-1.5 h-1.5 rounded-full bg-honey animate-pulse" />
                <span className="text-[10px] text-amber-700/40 dark:text-amber-400/30">Click anywhere to start</span>
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* About Dr. Zahra Panel */}

      {/* Smart Onboarding Overlay */}
      <AnimatePresence>
        {mounted && onboardingStep >= 1 && onboardingStep <= 3 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="fixed inset-0 z-[80] bg-black/30 dark:bg-black/50 pointer-events-auto"
            onClick={() => { setOnboardingStep(4); try { localStorage.setItem('aire-bee-onboarding-complete', 'true'); } catch { /* ignore */ } }}
          >
            <div className="onboarding-tooltip" style={{ top: onboardingStep === 1 ? '18%' : onboardingStep === 2 ? '82%' : '52%', left: '50%', transform: 'translateX(-50%)' }} onClick={(e) => e.stopPropagation()}>
              <div className="flex items-center gap-2 mb-2">
                <Sparkles className="w-4 h-4 text-honey" />
                <h3 className="text-sm font-bold text-foreground">{ONBOARDING_STEPS[onboardingStep - 1].title}</h3>
                <span className="text-[10px] text-muted-foreground ml-auto">{onboardingStep}/3</span>
              </div>
              <p className="text-xs text-muted-foreground mb-3">{ONBOARDING_STEPS[onboardingStep - 1].description}</p>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  onClick={() => { setOnboardingStep(4); try { localStorage.setItem('aire-bee-onboarding-complete', 'true'); } catch { /* ignore */ } }}
                  className="text-xs bg-gradient-to-r from-honey to-amber-warm hover:from-honey-dark hover:to-honey text-white rounded-full px-4 h-7"
                >
                  Skip
                </Button>
                <div className="flex gap-1 flex-1 justify-center">
                  {[1, 2, 3].map((s) => (
                    <div key={s} className={`w-2 h-2 rounded-full transition-colors ${s === onboardingStep ? 'bg-honey' : 'bg-honey/20'}`} />
                  ))}
                </div>
                <Button
                  size="sm"
                  onClick={() => {
                    if (onboardingStep < 3) {
                      setOnboardingStep(onboardingStep + 1);
                    } else {
                      setOnboardingStep(4);
                      try { localStorage.setItem('aire-bee-onboarding-complete', 'true'); } catch { /* ignore */ }
                    }
                  }}
                  className="text-xs bg-gradient-to-r from-honey to-amber-warm hover:from-honey-dark hover:to-honey text-white rounded-full px-4 h-7"
                >
                  {onboardingStep < 3 ? 'Next' : 'Got it!'}
                </Button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Notification initial load - generate defaults if empty */}
      {mounted && notifications.length === 0 && (() => {
        const initial = DEFAULT_NOTIFICATIONS.map((text, i) => ({
          id: `default-${i}`,
          text,
          timestamp: Date.now() - (i + 1) * 1800000,
          read: true,
        }));
        setNotifications(initial);
        return null;
      })()}
      <AnimatePresence>
        {showAbout && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowAbout(false)}
              className="fixed inset-0 bg-black/20 dark:bg-black/50 about-backdrop-overlay z-40"
            />
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed bottom-0 left-0 right-0 glass z-50 shadow-2xl rounded-t-3xl max-h-[70vh] overflow-hidden"
            >
              <div className="p-6 max-w-lg mx-auto">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-base font-bold bg-gradient-to-r from-amber-700 to-yellow-600 dark:from-amber-400 dark:to-honey bg-clip-text text-transparent">
                    About Dr. Fatima T. Zahra
                  </h2>
                  <Button variant="ghost" size="icon" onClick={() => setShowAbout(false)} className="rounded-full h-8 w-8 hover:bg-honey/10">
                    <X className="w-4 h-4" />
                  </Button>
                </div>
                <div className="space-y-4">
                  <div className="flex items-start gap-3">
                    <div className="profile-gradient-border flex-shrink-0">
                      <div className="w-10 h-10 rounded-[14px] bg-gradient-to-br from-amber-100 to-yellow-100 dark:from-amber-900/30 dark:to-yellow-900/30 flex items-center justify-center">
                      <GraduationCap className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                      </div>
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-foreground">Associate Professor</h3>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        Specializing in child psychology, AI in education, and evaluation methodology
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="profile-gradient-border flex-shrink-0">
                      <div className="w-10 h-10 rounded-[14px] bg-gradient-to-br from-violet-100 to-purple-100 dark:from-violet-900/30 dark:to-purple-900/30 flex items-center justify-center">
                      <Globe className="w-5 h-5 text-violet-600 dark:text-violet-400" />
                      </div>
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-foreground">Founder &amp; Director of AIRELab</h3>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        AI in Research and Education Lab — designing socially just, AI-powered interventions for children
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="profile-gradient-border flex-shrink-0">
                      <div className="w-10 h-10 rounded-[14px] bg-gradient-to-br from-rose-100 to-pink-100 dark:from-rose-900/30 dark:to-pink-900/30 flex items-center justify-center">
                      <Heart className="w-5 h-5 text-rose-500 dark:text-rose-400" />
                      </div>
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-foreground">Research Focus</h3>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        Algorithmic bias, culturally responsive AI, educational equity, and interventions for marginalized communities
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-2 pt-2">
                    <a
                      href="https://fatimazahra.org"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="about-animated-link inline-flex items-center gap-1 text-xs px-3 py-1.5 rounded-full bg-amber-100 text-amber-700 hover:bg-amber-200 dark:bg-amber-900/30 dark:text-amber-300 dark:hover:bg-amber-900/50 transition-colors"
                    >
                      <Globe className="w-3 h-3" /> fatimazahra.org
                    </a>
                    <a
                      href="https://airelab.online"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="about-animated-link inline-flex items-center gap-1 text-xs px-3 py-1.5 rounded-full bg-violet-100 text-violet-700 hover:bg-violet-200 dark:bg-violet-900/30 dark:text-violet-300 dark:hover:bg-violet-900/50 transition-colors"
                    >
                      <Globe className="w-3 h-3" /> airelab.online
                    </a>
                  </div>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Keyboard shortcuts overlay */}
      <AnimatePresence>
        {showShortcuts && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowShortcuts(false)}
              className="fixed inset-0 bg-black/20 dark:bg-black/50 backdrop-blur-sm z-40"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 glass z-50 shadow-2xl rounded-2xl p-6 w-[300px]"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <Keyboard className="w-4 h-4 text-honey" />
                  <h2 className="text-sm font-semibold text-foreground">Keyboard Shortcuts</h2>
                </div>
                <Button variant="ghost" size="icon" onClick={() => setShowShortcuts(false)} className="rounded-full h-7 w-7">
                  <X className="w-3 h-3" />
                </Button>
              </div>
              <div className="space-y-2">
                {[
                  { keys: '⌘ K', desc: 'Focus chat input' },
                  { keys: '⌘ F', desc: 'Search in conversation' },
                  { keys: '⌘ /', desc: 'Show shortcuts' },
                  { keys: 'Esc', desc: 'Close panels' },
                  { keys: 'Enter', desc: 'Send message' },
                  { keys: 'Tab', desc: 'Navigate messages' },
                ].map((s) => (
                  <div key={s.keys} className="flex items-center justify-between py-1">
                    <span className="text-xs text-muted-foreground">{s.desc}</span>
                    <kbd className="text-[10px] px-2 py-0.5 rounded bg-amber-50 text-amber-700 dark:bg-amber-900/20 dark:text-amber-300 font-mono border border-amber-100 dark:border-amber-800">{s.keys}</kbd>
                  </div>
                ))}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Header */}
      <header className="compact-header header-frosted header-gradient-line header-shimmer-border glass-frosted sticky top-0 z-30 flex items-center justify-between px-4 sm:px-6 py-2.5 relative overflow-x-hidden overflow-y-visible">
        <div className="header-shimmer-line" />
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="flex items-center gap-2 sm:gap-3"
        >
          <div className="compact-header-logo w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-br from-honey to-amber-warm flex items-center justify-center shadow-lg shadow-honey/20">
            <span className="text-base sm:text-xl">🐝</span>
          </div>
          <div>
            <h1 className="compact-header-title header-title-refined text-base sm:text-lg bg-gradient-to-r from-amber-700 via-amber-600 to-yellow-600 dark:from-amber-400 dark:via-yellow-400 dark:to-honey bg-clip-text text-transparent gradient-text-animate title-shimmer">
              AIRE-Bee
            </h1>
            <p className="compact-header-subtitle text-[8px] sm:text-[10px] text-muted-foreground font-medium tracking-wide">
              AI Research & Education Lab
            </p>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="flex items-center gap-1"
        >
          {/* Message count badge with bounce */}
          {messageCount > 0 && (
            <Badge
              variant="outline"
              className={`text-[9px] px-2 py-0 mr-1 bg-amber-50 text-amber-700 border-amber-100 dark:bg-amber-900/20 dark:text-amber-300 dark:border-amber-800 ${isBouncing ? 'bounce-count' : ''}`}
            >
              {messageCount} msg{messageCount !== 1 ? 's' : ''}
            </Badge>
          )}
          {/* Always visible: Primary actions */}
          <DarkModeToggle />
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setShowAbout(true)}
                  className="rounded-full hover:bg-honey/10 h-8 w-8 header-btn-hover dark-glow-interactive"
                  aria-label="About Dr. Zahra"
                >
                  <Info className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>About Dr. Zahra</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setSidebarOpen(!sidebarOpen)}
                  className="rounded-full hover:bg-honey/10 h-8 w-8 header-btn-hover dark-glow-interactive"
                  aria-label="Chat history"
                >
                  <History className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Chat history</TooltipContent>
            </Tooltip>
          </TooltipProvider>

          {/* Overflow menu for secondary actions (mobile only) */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="rounded-full hover:bg-honey/10 h-8 w-8 md:hidden" aria-label="More actions">
                <Settings className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52">
              <DropdownMenuLabel className="text-xs text-muted-foreground">Actions</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => { setShowNotifications(!showNotifications); if (!showNotifications) markAllNotificationsRead(); }}>
                <Bell className="w-4 h-4" />
                <span>Notifications</span>
                {notifications.filter((n) => !n.read).length > 0 && (
                  <span className="ml-auto text-[10px] bg-red-500 text-white rounded-full px-1.5 py-0.5 leading-none">{notifications.filter((n) => !n.read).length}</span>
                )}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setShowThemeSelector(!showThemeSelector)}>
                <Palette className="w-4 h-4" />
                <span>Theme</span>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={generateSummary} disabled={messages.length === 0}>
                <ClipboardList className="w-4 h-4" />
                <span>Summarize</span>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={shareConversation} disabled={messages.length === 0}>
                <Share2 className="w-4 h-4" />
                <span>Share</span>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={exportConversation} disabled={messages.length === 0}>
                <Download className="w-4 h-4" />
                <span>Export</span>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={openKnowledgeGraph}>
                <Network className="w-4 h-4" />
                <span>Knowledge Graph</span>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={toggleAudio}>
                {audioEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                <span>{audioEnabled ? 'Mute' : 'Unmute'}</span>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={handleReset}>
                <RotateCcw className="w-4 h-4" />
                <span>Reset</span>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setShowBookmarks(true)} disabled={bookmarks.length === 0}>
                <Bookmark className="w-4 h-4" />
                <span>Bookmarks{bookmarks.length > 0 ? ` (${bookmarks.length})` : ''}</span>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setShowStats(true)} disabled={messages.length === 0}>
                <BarChart3 className="w-4 h-4" />
                <span>Statistics</span>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setShowTimeline(true)}>
                <Clock className="w-4 h-4" />
                <span>Timeline</span>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => { setReduceMotion((prev) => !prev); toast({ title: reduceMotion ? 'Animations enabled' : 'Reduce motion enabled' }); }}>
                {reduceMotion ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                <span>{reduceMotion ? 'Enable animations' : 'Reduce motion'}</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Desktop-only: all secondary buttons inline */}
          <TooltipProvider>
            <div className="hidden md:flex items-center gap-1">
              {/* Notification Bell */}
              <div className="relative">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => { setShowNotifications(!showNotifications); if (!showNotifications) markAllNotificationsRead(); }}
                  className="rounded-full hover:bg-honey/10 h-8 w-8 relative"
                  aria-label="Notifications"
                >
                  <Bell className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  {notifications.filter((n) => !n.read).length > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 w-3 h-3 rounded-full bg-red-500 text-[7px] text-white flex items-center justify-center font-bold">
                      {notifications.filter((n) => !n.read).length}
                    </span>
                  )}
                </Button>
                {showNotifications && (
                  <div className="notification-dropdown custom-scrollbar">
                    <div className="flex items-center justify-between px-4 py-2.5 border-b border-honey/10 dark:border-honey/8">
                      <span className="text-xs font-semibold text-foreground">Notifications</span>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => { setNotifications([]); setShowNotifications(false); }}
                        className="text-[10px] text-muted-foreground hover:text-foreground h-6 px-2"
                        aria-label="Clear all notifications"
                      >
                        Clear all
                      </Button>
                    </div>
                    {notifications.length === 0 ? (
                      <div className="px-4 py-6 text-center text-xs text-muted-foreground">
                        No notifications yet
                      </div>
                    ) : (
                      notifications.slice(0, 10).map((notif) => (
                        <div key={notif.id} className={`notification-item ${!notif.read ? 'notification-unread' : ''}`}>
                          <div className="flex items-start gap-2">
                            <div className="flex-1 min-w-0">
                              <p className="text-xs text-foreground/80 leading-snug">{notif.text}</p>
                              <p className="text-[9px] text-muted-foreground/50 mt-0.5">{getRelativeTime(new Date(notif.timestamp))}</p>
                            </div>
                            <button
                              onClick={() => dismissNotification(notif.id)}
                              className="text-muted-foreground/30 hover:text-muted-foreground/60 flex-shrink-0 p-0.5"
                              aria-label="Dismiss notification"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>

              {/* Theme selector */}
              <div className="relative">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setShowThemeSelector(!showThemeSelector)}
                  className="rounded-full hover:bg-honey/10 h-8 w-8"
                  aria-label="Change theme"
                >
                  <Palette className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                </Button>
                {showThemeSelector && (
                  <div className="theme-selector-dropdown">
                    <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider px-2 mb-1">Accent Theme</p>
                    {CONVERSATION_THEMES.map((theme) => (
                      <div
                        key={theme.id}
                        className={`theme-option ${conversationTheme === theme.id ? 'theme-option-active' : ''}`}
                        onClick={() => { setConversationThemeAndSave(theme.id); setShowThemeSelector(false); }}
                        role="button"
                        tabIndex={0}
                        aria-label={`Set theme to ${theme.label}`}
                      >
                        <div
                          className="theme-dot"
                          style={{ backgroundColor: theme.color, borderColor: conversationTheme === theme.id ? '#FFB800' : 'transparent' }}
                        />
                        <span>{theme.label}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Summarize button */}
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={generateSummary}
                    disabled={messages.length === 0}
                    className="rounded-full hover:bg-honey/10 h-8 w-8 disabled:opacity-30"
                    aria-label="Summarize conversation"
                  >
                    <ClipboardList className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Summarize</TooltipContent>
              </Tooltip>

              {/* Share button */}
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={shareConversation}
                    disabled={messages.length === 0}
                    className="rounded-full hover:bg-honey/10 h-8 w-8 disabled:opacity-30 header-btn-hover"
                    aria-label="Share conversation"
                  >
                    <Share2 className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Share conversation</TooltipContent>
              </Tooltip>

              {/* Export button */}
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={exportConversation}
                    disabled={messages.length === 0}
                    className="rounded-full hover:bg-honey/10 h-8 w-8 disabled:opacity-30"
                    aria-label="Export conversation"
                  >
                    <Download className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Export conversation</TooltipContent>
              </Tooltip>

              {/* Knowledge Graph button */}
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={openKnowledgeGraph}
                    className="rounded-full hover:bg-honey/10 h-8 w-8 header-btn-hover dark-glow-interactive"
                    aria-label="Research knowledge graph"
                  >
                    <Network className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Knowledge Graph</TooltipContent>
              </Tooltip>

              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={toggleAudio}
                    className="rounded-full hover:bg-honey/10 h-8 w-8 header-btn-hover dark-glow-interactive"
                    aria-label={audioEnabled ? 'Mute speech' : 'Enable speech'}
                  >
                    {audioEnabled ? (
                      <Volume2 className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                    ) : (
                      <VolumeX className="w-4 h-4 text-muted-foreground" />
                    )}
                  </Button>
                </TooltipTrigger>
                <TooltipContent>{audioEnabled ? 'Mute speech' : 'Enable speech'}</TooltipContent>
              </Tooltip>

              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={handleReset}
                    className="rounded-full hover:bg-honey/10 h-8 w-8 header-btn-hover dark-glow-interactive"
                    aria-label="Reset conversation"
                  >
                    <RotateCcw className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Reset conversation</TooltipContent>
              </Tooltip>

              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setShowBookmarks(true)}
                    disabled={bookmarks.length === 0}
                    className="rounded-full hover:bg-honey/10 h-8 w-8 disabled:opacity-30"
                    aria-label="View bookmarks"
                  >
                    <Bookmark className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                    {bookmarks.length > 0 && (
                      <span className="absolute -top-0.5 -right-0.5 w-3 h-3 rounded-full bg-honey text-[7px] text-white flex items-center justify-center font-bold">
                        {bookmarks.length}
                      </span>
                    )}
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Bookmarks ({bookmarks.length})</TooltipContent>
              </Tooltip>

              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setShowStats(true)}
                    disabled={messages.length === 0}
                    className="rounded-full hover:bg-honey/10 h-8 w-8 disabled:opacity-30"
                    aria-label="Chat statistics"
                  >
                    <BarChart3 className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Statistics</TooltipContent>
              </Tooltip>

              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setShowTimeline(true)}
                    className="rounded-full hover:bg-honey/10 h-8 w-8 header-btn-hover dark-glow-interactive"
                    aria-label="Research timeline"
                  >
                    <Clock className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Research Timeline</TooltipContent>
              </Tooltip>

              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => { setReduceMotion((prev) => !prev); toast({ title: reduceMotion ? 'Animations enabled' : 'Reduce motion enabled' }); }}
                    className="rounded-full hover:bg-honey/10 h-8 w-8 header-btn-hover dark-glow-interactive"
                    aria-label={reduceMotion ? 'Enable animations' : 'Reduce motion'}
                  >
                    {reduceMotion ? <Eye className="w-4 h-4 text-muted-foreground" /> : <EyeOff className="w-4 h-4 text-amber-600 dark:text-amber-400" />}
                  </Button>
                </TooltipTrigger>
                <TooltipContent>{reduceMotion ? 'Enable animations' : 'Reduce motion'}</TooltipContent>
              </Tooltip>
            </div>
          </TooltipProvider>
        </motion.div>
      </header>

      {/* Main content area - horizontal split layout */}
      <div id="main-content" className="flex-1 flex flex-col md:flex-row overflow-hidden relative z-10" role="main">
        {/* Left Panel - Bee Avatar */}
        <div className="h-[35vh] md:h-auto md:w-[42%] md:flex-shrink-0 relative flex flex-col items-center justify-center px-4 overflow-hidden bg-gradient-to-br from-amber-50/50 via-transparent to-yellow-50/30 dark:from-amber-950/10 dark:via-transparent dark:to-yellow-950/5">
        {/* 3D Bee Scene with animated gradient ring + flight path + vignette */}
        <motion.div
          id="bee-scene-area"
          className={`w-full max-w-lg md:max-w-none md:w-full md:flex-1 mx-auto animated-ring animated-ring-enhanced rounded-3xl relative scene-vignette scene-bottom-fade scene-reflection scene-glow-pulse bee-scene-mobile ${onboardingStep === 1 ? 'onboarding-beacon' : ''}`}
        >
          <BeeFlightPath />
          <BeeScene
            animationState={animationState}
            mouthOpen={mouthOpen}
            mousePosition={mousePosition}
            isDarkMode={mounted ? resolvedTheme === 'dark' : false}
          />
          {/* Sparkle burst when happy - client only */}
          {mounted && <SparkleBurst active={isHappy} />}
          {/* Confetti burst when transitioning to happy - client only */}
          {mounted && <ConfettiEffect triggerKey={confettiKey} />}
          {/* Surface glow below bee */}
          <div className="bee-surface-glow" />
          {/* Welcome wave animation when no messages */}
          {messages.length === 0 && !isTyping && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-20">
              <div className={animationState === 'idle' ? 'bee-wave-anim' : ''} />
            </div>
          )}
        </motion.div>

        {/* Status indicator with pulsing ring */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="flex items-center gap-2 mt-1 mb-1"
        >
          <div className={`w-2 h-2 rounded-full transition-colors duration-300 status-glow-line ${
            isTyping ? 'bg-purple-400 status-pulse-ring-purple' :
            isSpeaking ? 'bg-green-400 status-pulse-ring-green' :
            'bg-honey status-pulse-ring'
          }`} />
          <span className="text-xs text-muted-foreground font-medium status-text-transition">
            {isTyping ? (isStreamingSSE ? 'AIRE-Bee is responding...' : 'AIRE-Bee is thinking...') :
             isSpeaking ? 'AIRE-Bee is speaking...' :
             'AIRE-Bee is ready to chat!'}
          </span>
          {animationState !== 'idle' && (
            <Badge
              variant="outline"
              className={`text-[10px] px-2 py-0 ${EMOTION_COLORS[animationState] || EMOTION_COLORS.idle}`}
            >
              {EMOTION_LABELS[animationState] || '🐝 Idle'}
            </Badge>
          )}
        </motion.div>

        {/* Bee fact ticker */}
        <BeeFactTicker />
        </div>

        {/* Divider line between panels on desktop */}
        <div className="hidden md:block w-[2px] self-stretch flex-shrink-0 relative">
          <div className="absolute inset-0 bg-gradient-to-b from-transparent via-honey/30 to-transparent" />
          <div className="absolute top-1/3 left-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full bg-honey/40" />
          <div className="absolute top-2/3 left-1/2 -translate-x-1/2 w-2 h-2 rounded-full bg-honey/25" />
        </div>

        {/* Right Panel - Chat */}
        <div className="flex-1 flex flex-col overflow-hidden">
          <div className="flex-1 overflow-y-auto custom-scrollbar px-4 md:px-6 py-2 pb-4">

        {/* Full conversation view (when messages exist) */}
        {!sidebarOpen && messages.length > 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="w-full max-w-lg md:max-w-none mb-2 conversation-panel p-3 relative"
          >
            {/* Ambient floating dots inside conversation panel */}
            {mounted && Array.from({ length: 5 }, (_, i) => (
              <div
                key={`ambient-${i}`}
                className="ambient-dot"
                style={{
                  left: `${15 + sr(i * 11 + 99) * 70}%`,
                  top: `${10 + sr(i * 11 + 199) * 80}%`,
                  '--ambient-size': `${3 + sr(i * 11 + 299) * 3}px`,
                  '--ambient-duration': `${6 + sr(i * 11 + 399) * 6}s`,
                  '--ambient-delay': `${sr(i * 11 + 499) * 4}s`,
                } as React.CSSProperties}
                aria-hidden="true"
                suppressHydrationWarning
              />
            ))}
            {/* Conversation Header */}
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
              className="conversation-header px-3 py-1.5 mb-2 flex items-center gap-2"
            >
              <MessageCircle className="w-3.5 h-3.5 text-honey" aria-hidden="true" />
              <span className="text-[10px] font-semibold text-foreground/70 uppercase tracking-wider">Conversation</span>
              <Badge variant="outline" className="text-[9px] px-1.5 py-0 bg-honey/10 text-honey border-honey/20 dark:bg-honey/8 dark:border-honey/15">
                {messages.length} {messages.length === 1 ? 'message' : 'messages'}
              </Badge>
              {messages.length > 0 && (Date.now() - new Date(messages[messages.length - 1].timestamp).getTime()) < 10000 && (
                <Badge className="text-[8px] px-1.5 py-0 bg-green-100 text-green-700 border-green-200 dark:bg-green-900/20 dark:text-green-300 dark:border-green-800 animate-pulse">
                  New
                </Badge>
              )}
              <div className="flex-1" />
              {/* Pinned messages indicator */}
              {pinnedMessages.length > 0 && (
                <Badge className="text-[8px] px-1.5 py-0 bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-900/20 dark:text-amber-300 dark:border-amber-800">
                  <Pin className="w-2 h-2 mr-0.5" />{pinnedMessages.length}
                </Badge>
              )}
              {/* Search button */}
              <Button
                variant="ghost"
                size="icon"
                onClick={() => { setSearchActive(!searchActive); if (searchActive) { setSearchQuery(''); } else { setTimeout(() => searchInputRef.current?.focus(), 50); } }}
                className="rounded-full hover:bg-honey/10 h-6 w-6"
                aria-label="Search in conversation"
              >
                <Search className="w-3 h-3 text-honey/70 dark:text-honey/50" />
              </Button>
              <div className="h-[1px] flex-1 max-w-[60px] bg-gradient-to-r from-honey/30 to-transparent" />
            </motion.div>

            {/* Pinned Messages Section */}
            {pinnedMessages.length > 0 && (
              <div className="pinned-section mb-2">
                <div className="flex items-center gap-1.5 mb-1.5">
                  <Pin className="w-3 h-3 text-honey" />
                  <span className="text-[9px] font-semibold text-foreground/70 uppercase tracking-wider">Pinned</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {pinnedMessages.map((msgId) => {
                    const msg = messages.find((m) => m.id === msgId);
                    if (!msg) return null;
                    return (
                      <button
                        key={msgId}
                        onClick={() => scrollToMessage(msgId)}
                        className="pinned-chip"
                        aria-label={`Jump to pinned message: ${msg.content.substring(0, 30)}`}
                      >
                        <Pin className="w-2.5 h-2.5 flex-shrink-0" />
                        <span className="truncate">{msg.content.substring(0, 40)}{msg.content.length > 40 ? '...' : ''}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Search bar */}
            {searchActive && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="mb-2 px-1"
              >
                <div className="flex items-center gap-2 glass rounded-xl px-3 py-1.5 border border-honey/15 dark:border-honey/10">
                  <Search className="w-3.5 h-3.5 text-honey/60 flex-shrink-0" aria-hidden="true" />
                  <input
                    ref={searchInputRef}
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search messages..."
                    className="flex-1 bg-transparent border-0 outline-none text-xs text-foreground placeholder:text-muted-foreground/50"
                    aria-label="Search messages"
                  />
                  {searchQuery && (
                    <>
                      <span className="text-[10px] text-muted-foreground/60 whitespace-nowrap">
                        {searchMatchCount} match{searchMatchCount !== 1 ? 'es' : ''}
                      </span>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => { setSearchQuery(''); searchInputRef.current?.focus(); }}
                        className="rounded-full hover:bg-honey/10 h-5 w-5 flex-shrink-0"
                        aria-label="Clear search"
                      >
                        <X className="w-3 h-3 text-muted-foreground/50" />
                      </Button>
                    </>
                  )}
                </div>
              </motion.div>
            )}

            <div
              ref={conversationRef}
              onScroll={handleConversationScroll}
              className="max-h-[200px] sm:max-h-[300px] md:max-h-none overflow-y-auto custom-scrollbar space-y-3 px-1 conversation-scroll-overlay relative conversation-dot-pattern"
              role="log"
              aria-label="Chat conversation"
              aria-live="polite"
            >
              {/* Timestamp grouping dividers and messages */}
              {(() => {
                const displayMessages = searchQuery.trim() ? filteredMessages : messages;
                const groups: Array<{ label: string | null; messages: typeof messages }> = [];

                if (!searchQuery.trim()) {
                  // Use time grouping when not searching
                  let currentGroup: typeof messages = [];
                  for (let i = 0; i < messages.length; i++) {
                    const msg = messages[i];
                    const prevMsg = i > 0 ? messages[i - 1] : null;
                    const label = getTimeGroupLabel(new Date(msg.timestamp), prevMsg ? new Date(prevMsg.timestamp) : null);

                    if (label !== null) {
                      if (currentGroup.length > 0) {
                        groups.push({ label: null, messages: currentGroup });
                        currentGroup = [];
                      }
                      groups.push({ label, messages: [msg] });
                    } else {
                      currentGroup.push(msg);
                    }
                  }
                  if (currentGroup.length > 0) {
                    groups.push({ label: null, messages: currentGroup });
                  }
                } else {
                  groups.push({ label: null, messages: displayMessages });
                }

                return groups.map((group, gi) => (
                  <React.Fragment key={gi}>
                    {group.label && (
                      <div className="time-divider" aria-label={`Messages from ${group.label}`}>
                        <span>{group.label}</span>
                      </div>
                    )}
                    {group.messages.map((msg) => {
                const isStreaming = streamingMsgId === msg.id;
                const isSSEStreaming = isStreamingSSE && msg.id === messages[messages.length - 1]?.id && msg.role === 'assistant';
                const displayContent = isStreaming ? streamingText : (isSSEStreaming ? streamingText : msg.content);
                const showCursor = (isStreaming && streamingText.length < msg.content.length) || isSSEStreaming;
                const isLastAssistant = msg.role === 'assistant' && msg.id === messages[messages.length - 1]?.id;
                const isBookmarked = bookmarks.includes(msg.id);
                const contentToRender = searchQuery.trim() ? highlightText(displayContent, searchQuery) : displayContent;

                return (
                  <motion.div
                    key={msg.id}
                    id={`msg-${msg.id}`}
                    tabIndex={0}
                    initial={{ opacity: 0, x: msg.role === 'user' ? 20 : -20, scale: 0.95 }}
                    animate={{ opacity: 1, x: 0, scale: 1 }}
                    transition={{ type: 'spring', damping: 20, stiffness: 200 }}
                    className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-honey/40 focus-visible:ring-offset-1 focus-visible:ring-offset-background rounded-lg`}
                    role="article"
                    aria-label={`${msg.role === 'user' ? 'Your' : 'AIRE-Bee'} message`}
                  >
                    <div className={`max-w-[85%] rounded-2xl p-3 relative group msg-bubble-hover msg-enter-shadow msg-inner-shadow ${
                      msg.role === 'user'
                        ? `msg-depth-user bg-gradient-to-br from-honey/15 to-amber-warm/10 dark:from-honey/10 dark:to-amber-warm/5 ml-8 msg-wave-user msg-border-flash-right`
                        : `msg-depth-assistant glass glass-hover shadow-sm dark:shadow-honey/2 mr-8 msg-wave-assistant ${msg.emotion === 'happy' ? 'msg-emotion-happy msg-glassmorphism-happy' : msg.emotion === 'thinking' ? 'msg-emotion-thinking msg-glassmorphism-thinking' : msg.emotion === 'serious' ? 'msg-emotion-serious msg-glassmorphism-serious' : ''} msg-border-flash-left`
                    } ${pinnedMessages.includes(msg.id) ? 'msg-pinned' : ''}`}>
                      {/* Bee wings decoration for assistant messages */}
                      {msg.role === 'assistant' && (
                        <div className="bee-wings-deco">
                          <svg width="20" height="12" viewBox="0 0 20 12" fill="none">
                            <ellipse cx="6" cy="6" rx="5" ry="4" fill="rgba(255,184,0,0.3)" stroke="rgba(255,184,0,0.4)" strokeWidth="0.5" />
                            <ellipse cx="14" cy="6" rx="5" ry="4" fill="rgba(255,184,0,0.3)" stroke="rgba(255,184,0,0.4)" strokeWidth="0.5" />
                          </svg>
                        </div>
                      )}
                      <div className="flex items-start gap-2">
                        <div className={`w-6 h-6 rounded-full flex-shrink-0 flex items-center justify-center text-[10px] avatar-pulse-new ${
                          msg.role === 'user'
                            ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300'
                            : 'bg-gradient-to-br from-honey to-amber-warm text-white shadow-sm shadow-honey/20'
                        }`}>
                          {msg.role === 'user' ? '👤' : '🐝'}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-xs sm:text-sm leading-relaxed text-foreground/90 msg-text-depth msg-content">
                            {msg.role === 'assistant' && !searchQuery.trim() ? (
                              <>
                                <ReactMarkdown remarkPlugins={[remarkGfm]}>{displayContent}</ReactMarkdown>
                                {showCursor && <span className={isSSEStreaming ? 'streaming-cursor-anim' : 'typing-cursor'} />}
                              </>
                            ) : (
                              <p>{contentToRender}{showCursor && <span className={isSSEStreaming ? 'streaming-cursor-anim' : 'typing-cursor'} />}</p>
                            )}
                          </div>
                          <div className="flex items-center flex-wrap gap-1 mt-1.5">
                            {msg.emotion && (
                              <Badge
                                variant="outline"
                                className={`text-[8px] ${EMOTION_COLORS[msg.emotion] || ''}`}
                              >
                                {EMOTION_LABELS[msg.emotion] || ''}
                              </Badge>
                            )}
                            {msg.sources && msg.sources.length > 0 && (
                              <>
                                <span className="text-[7px] text-muted-foreground/30 mx-0.5">·</span>
                                {msg.sources.slice(0, 2).map((source, si) => (
                                  <a
                                    key={si}
                                    href={source.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-0.5 text-[8px] px-1.5 py-0.5 rounded-full bg-amber-50/80 text-amber-700 hover:bg-amber-100 dark:bg-amber-900/20 dark:text-amber-300 transition-colors border border-amber-100/40 dark:border-amber-800/20"
                                  >
                                    <ExternalLink className="w-2 h-2" />
                                    {source.title ? source.title.substring(0, 18) + (source.title.length > 18 ? '…' : '') : `Source ${si + 1}`}
                                  </a>
                                ))}
                                {msg.sources.length > 2 && (
                                  <span className="text-[8px] text-muted-foreground/40">+{msg.sources.length - 2}</span>
                                )}
                              </>
                            )}
                          </div>
                          <div className="flex items-center justify-between mt-1">
                            <p className="text-[8px] text-muted-foreground/55 flex items-center gap-0.5 timestamp-fade-in">
                              <Clock className="w-2 h-2 inline" aria-hidden="true" />
                              {getRelativeTime(new Date(msg.timestamp))}
                            </p>
                            {/* Enhanced copy with dropdown menu */}
                            <div className="relative">
                              <button
                                onClick={() => copyToClipboard(msg.content, msg.id, msg)}
                                className={`opacity-0 group-hover:opacity-100 transition-opacity p-0.5 rounded hover:bg-honey/10 copy-btn-animate ${copiedId === msg.id ? 'copy-btn-copied' : ''}`}
                                aria-label="Copy message"
                              >
                                {copiedId === msg.id ? (
                                  <Check className="w-2.5 h-2.5 text-green-500" />
                                ) : (
                                  <Copy className="w-2.5 h-2.5 text-muted-foreground/40" />
                                )}
                              </button>
                              <button
                                onClick={() => setShowCopyMenu(showCopyMenu === msg.id ? null : msg.id)}
                                className={`opacity-0 group-hover:opacity-100 transition-opacity p-0.5 rounded hover:bg-honey/10 ml-0.5`}
                                aria-label="Copy options"
                              >
                                <span className="text-[6px] text-muted-foreground/40">&#9662;</span>
                              </button>
                              {showCopyMenu === msg.id && (
                                <div className="absolute right-0 bottom-full mb-1 glass rounded-lg border border-honey/15 dark:border-honey/10 py-1 min-w-[120px] z-20 shadow-lg">
                                  <button
                                    onClick={() => { setCopyMode('plain'); copyToClipboard(msg.content, msg.id, msg); setShowCopyMenu(null); }}
                                    className="w-full text-left px-2.5 py-1 text-[10px] hover:bg-honey/10 flex items-center gap-1.5 text-foreground/80"
                                  >
                                    <Copy className="w-2.5 h-2.5" /> Copy as text
                                  </button>
                                  <button
                                    onClick={() => { setCopyMode('markdown'); copyToClipboard(msg.content, msg.id, msg); setShowCopyMenu(null); }}
                                    className="w-full text-left px-2.5 py-1 text-[10px] hover:bg-honey/10 flex items-center gap-1.5 text-foreground/80"
                                  >
                                    <FileCode className="w-2.5 h-2.5" /> Copy as Markdown
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                          {/* Reaction buttons for assistant messages */}
                          {msg.role === 'assistant' && !isStreaming && !isSSEStreaming && (
                            <div className="flex items-center gap-1 mt-1">
                              <button
                                onClick={() => handleReaction(msg.id, 'up')}
                                className={`reaction-btn inline-flex items-center gap-0.5 text-[10px] px-1.5 py-0.5 rounded-full border border-transparent ${reactions[msg.id] === 'up' ? 'reaction-active border-honey/20 dark:border-honey/15' : ''}`}
                                title="Helpful"
                              >
                                <ThumbsUp className={`w-2.5 h-2.5 ${reactions[msg.id] === 'up' ? 'text-honey' : 'text-muted-foreground/30'}`} />
                              </button>
                              <button
                                onClick={() => handleReaction(msg.id, 'down')}
                                className={`reaction-btn inline-flex items-center gap-0.5 text-[10px] px-1.5 py-0.5 rounded-full border border-transparent ${reactions[msg.id] === 'down' ? 'reaction-active border-honey/20 dark:border-honey/15' : ''}`}
                                title="Not helpful"
                              >
                                <ThumbsDown className={`w-2.5 h-2.5 ${reactions[msg.id] === 'down' ? 'text-honey' : 'text-muted-foreground/30'}`} />
                              </button>
                              <button
                                onClick={() => handleBookmarkToggle(msg.id)}
                                className={`reaction-btn inline-flex items-center gap-0.5 text-[10px] px-1.5 py-0.5 rounded-full border border-transparent ${isBookmarked ? 'border-honey/20 dark:border-honey/15 bg-honey/10' : ''}`}
                                title={isBookmarked ? 'Remove bookmark' : 'Bookmark message'}
                              >
                                <Bookmark className={`w-2.5 h-2.5 ${isBookmarked ? 'text-honey fill-honey' : 'text-muted-foreground/30'}`} />
                              </button>
                              <button
                                onClick={() => handleGenerateImage(msg.content, msg.id)}
                                className="reaction-btn inline-flex items-center gap-0.5 text-[10px] px-1.5 py-0.5 rounded-full border border-transparent hover:border-honey/20 dark:hover:border-honey/15"
                                title="Generate visualization"
                                disabled={generatingImageMsgId === msg.id}
                              >
                                {generatingImageMsgId === msg.id ? (
                                  <span className="w-2.5 h-2.5 border-2 border-honey/30 border-t-honey rounded-full animate-spin inline-block" />
                                ) : (
                                  <ImageIcon className="w-2.5 h-2.5 text-muted-foreground/30 hover:text-honey/60 transition-colors" />
                                )}
                              </button>
                              {/* Pin button */}
                              <button
                                onClick={() => togglePinMessage(msg.id)}
                                className={`pin-btn inline-flex items-center gap-0.5 text-[10px] px-1.5 py-0.5 rounded-full border border-transparent hover:border-honey/20 dark:hover:border-honey/15 ${pinnedMessages.includes(msg.id) ? 'pin-active border-honey/20 dark:border-honey/15 bg-honey/10' : ''}`}
                                title={pinnedMessages.includes(msg.id) ? 'Unpin message' : 'Pin message'}
                              >
                                <Pin className={`w-2.5 h-2.5 ${pinnedMessages.includes(msg.id) ? 'text-honey fill-honey' : 'text-muted-foreground/30'}`} />
                              </button>
                            </div>
                          )}
                          {/* Pin button for user messages */}
                          {msg.role === 'user' && !isStreaming && !isSSEStreaming && (
                            <div className="flex items-center gap-1 mt-1">
                              <button
                                onClick={() => togglePinMessage(msg.id)}
                                className={`pin-btn inline-flex items-center gap-0.5 text-[10px] px-1.5 py-0.5 rounded-full border border-transparent hover:border-honey/20 dark:hover:border-honey/15 ${pinnedMessages.includes(msg.id) ? 'pin-active border-honey/20 dark:border-honey/15 bg-honey/10' : ''}`}
                                title={pinnedMessages.includes(msg.id) ? 'Unpin message' : 'Pin message'}
                              >
                                <Pin className={`w-2.5 h-2.5 ${pinnedMessages.includes(msg.id) ? 'text-honey fill-honey' : 'text-muted-foreground/30'}`} />
                              </button>
                            </div>
                          )}
                          {/* Bookmarked indicator */}
                          {isBookmarked && msg.role === 'assistant' && (isStreaming || isSSEStreaming) && (
                            <div className="mt-1">
                              <Bookmark className="w-2 h-2 text-honey fill-honey" />
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
              </React.Fragment>
            ));
              })()}

              {/* Auto-scroll to bottom button */}
              {isScrolledUp && (
                <motion.button
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                  onClick={scrollToBottom}
                  className="sticky bottom-2 left-1/2 -translate-x-1/2 flex items-center gap-1.5 px-3 py-1.5 rounded-full glass-glow border border-honey/20 dark:border-honey/15 text-honey hover:bg-honey/10 transition-all z-10"
                  aria-label="Scroll to bottom"
                >
                  <ArrowDown className="w-3 h-3" />
                  <span className="text-[10px] font-medium">Back to bottom</span>
                  {newMessagesBelow > 0 && (
                    <span className="ml-0.5 bg-honey text-white text-[8px] font-bold px-1.5 py-0.5 rounded-full min-w-[16px] text-center">
                      {newMessagesBelow}
                    </span>
                  )}
                </motion.button>
              )}

              {/* Quick Reply Suggestions after last assistant message */}
              {!isTyping && !isStreamingSSE && !streamingMsgId && suggestions.length > 0 && messages.length > 0 && messages[messages.length - 1]?.role === 'assistant' && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex flex-wrap gap-1.5 ml-10 mr-8 mt-1"
                >
                  {suggestions.map((suggestion, i) => (
                    <motion.button
                      key={i}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.05 }}
                      onClick={() => handleQuickReplyClick(suggestion)}
                      className="chip-shimmer-hover chip-hover-glow inline-flex items-center gap-1 text-[11px] px-2.5 py-1.5 rounded-full bg-honey/10 hover:bg-honey/18 dark:bg-honey/6 dark:hover:bg-honey/12 text-amber-700 dark:text-amber-300 border border-honey/15 dark:border-honey/10 hover:border-honey/25 dark:hover:border-honey/15 transition-all duration-200 group hover:scale-[1.02]"
                    >
                      <Sparkles className="w-2.5 h-2.5 text-honey/50 group-hover:text-honey/80 transition-colors" />
                      <span className="max-w-[200px] truncate">{suggestion}</span>
                    </motion.button>
                  ))}
                </motion.div>
              )}

              {/* Skeleton suggestions while loading */}
              {suggestionsLoading && !isTyping && messages.length > 0 && messages[messages.length - 1]?.role === 'assistant' && (
                <div className="flex flex-wrap gap-1.5 ml-10 mr-8 mt-1">
                  {[0, 1, 2].map((i) => (
                    <div
                      key={i}
                      className="h-6 w-32 rounded-full bg-honey/5 dark:bg-honey/3 animate-pulse"
                    />
                  ))}
                </div>
              )}

              {/* Typing indicator inside conversation */}
              {isTyping && !isStreamingSSE && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex justify-start"
                >
                  <div className="glass rounded-2xl p-3 shadow-sm mr-8 border border-honey/10 dark:border-honey/8 thinking-glow">
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 rounded-full bg-gradient-to-br from-honey to-amber-warm flex-shrink-0 flex items-center justify-center shadow-sm shadow-honey/20 bee-type-bounce">
                        <span className="text-[10px]">🐝</span>
                      </div>
                      <div className="flex items-center gap-[4px] h-5">
                        <span className="typing-honey-dot" />
                        <span className="typing-honey-dot" />
                        <span className="typing-honey-dot" />
                      </div>
                      <span className="text-[10px] text-muted-foreground ml-1">Thinking...</span>
                      <svg className="hex-spin-slow w-3 h-3 text-honey/40" viewBox="0 0 20 20" fill="currentColor">
                        <polygon points="10,0 20,5 20,15 10,20 0,15 0,5" />
                      </svg>
                    </div>
                  </div>
                </motion.div>
              )}
              {/* SSE streaming indicator (shows responding state during streaming) */}
              {isTyping && isStreamingSSE && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex justify-start"
                >
                  <div className="max-w-[85%] glass rounded-2xl p-3 shadow-sm mr-8 border border-honey/20 dark:border-honey/10 msg-depth-assistant">
                    <div className="flex items-start gap-2">
                      <div className="w-6 h-6 rounded-full bg-gradient-to-br from-honey to-amber-warm flex-shrink-0 flex items-center justify-center shadow-sm shadow-honey/20 bee-type-bounce">
                        <span className="text-[10px]">🐝</span>
                      </div>
                      <div className="flex-1 min-w-0">
                        {streamingText ? (
                          <div className="text-xs sm:text-sm leading-relaxed text-foreground/90 msg-content">
                            <ReactMarkdown remarkPlugins={[remarkGfm]}>{streamingText}</ReactMarkdown>
                            <span className="streaming-cursor-anim" />
                          </div>
                        ) : (
                          <p className="text-xs text-foreground/80 leading-relaxed">
                            <span className="text-honey font-medium">Responding</span>
                            <span className="inline-flex gap-0.5 ml-1">
                              <span className="animate-bounce" style={{ animationDelay: '0ms', animationDuration: '0.6s' }}>.</span>
                              <span className="animate-bounce" style={{ animationDelay: '150ms', animationDuration: '0.6s' }}>.</span>
                              <span className="animate-bounce" style={{ animationDelay: '300ms', animationDuration: '0.6s' }}>.</span>
                            </span>
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
              <div ref={messagesEndRef} />
            </div>
          </motion.div>
        )}

        {/* Suggested questions + topic chips (when no messages) */}
        {messages.length === 0 && !isTyping && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 }}
            className="w-full max-w-lg md:max-w-none mb-2"
          >
            {/* Topic chips */}
            <div id="topic-chips-area" className={`compact-chips flex flex-wrap gap-1.5 justify-center mb-4 ${onboardingStep === 3 ? 'onboarding-beacon' : ''}`}>
              {RESEARCH_TOPICS.map((topic, i) => (
                <motion.button
                  key={i}
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.5 + i * 0.05 }}
                  onClick={() => handleTopicClick(topic.label)}
                  className={`inline-flex items-center gap-1 text-[10px] px-2.5 py-1 rounded-full border ${topic.color} hover:opacity-80 transition-all duration-200`}
                >
                  <topic.icon className="w-2.5 h-2.5" />
                  {topic.label}
                </motion.button>
              ))}
            </div>

            <p className="text-xs text-center text-muted-foreground mb-3 font-medium">
              Try asking AIRE-Bee something!
            </p>
            <div className="grid grid-cols-2 gap-2">
              {SUGGESTED_QUESTIONS.map((q, i) => (
                <motion.button
                  key={i}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.7 + i * 0.1 }}
                  onClick={() => handleSuggestionClick(q.text)}
                  className="glass glass-hover rounded-xl p-3 text-left hover:shadow-md transition-all duration-200 group shadow-sm border border-transparent hover:border-honey/10 dark:hover:border-honey/8 ripple"
                >
                  <div className="flex items-center gap-2">
                    <div className={`w-6 h-6 rounded-lg ${q.bg} flex items-center justify-center flex-shrink-0`}>
                      <q.icon className={`w-3.5 h-3.5 ${q.color}`} />
                    </div>
                    <span className="text-xs text-foreground/80 group-hover:text-foreground transition-colors leading-tight">
                      {q.text}
                    </span>
                    <ArrowRight className="w-3 h-3 text-muted-foreground/30 group-hover:text-honey ml-auto flex-shrink-0 transition-all group-hover:translate-x-0.5" />
                  </div>
                </motion.button>
              ))}
            </div>

            {/* Research Highlights section */}
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 1.0 }}
              className="mt-4"
            >
              <div className="flex items-center gap-2 mb-2.5">
                <Flower2 className="w-3.5 h-3.5 text-honey/60 dark:text-honey/40" />
                <h3 className="text-xs font-semibold text-muted-foreground">Research Highlights</h3>
              </div>
              <div className="scroll-cards-horizontal sm:grid sm:grid-cols-2 sm:gap-2">
                {RESEARCH_HIGHLIGHTS.map((card, i) => (
                  <motion.button
                    key={i}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 1.1 + i * 0.08 }}
                    onClick={() => handleResearchCardClick(card.title)}
                    className={`bg-gradient-to-br ${card.gradient} rounded-xl p-3 text-left border ${card.border} research-card-enhanced research-card-tilt card-grain research-card-3d research-card-gradient-border research-card-shadow-${['rose', 'violet', 'amber', 'emerald'][i] || 'amber'} cursor-pointer relative overflow-hidden`}
                  >
                    <div className="flex items-start gap-2.5">
                      <div className={`w-7 h-7 rounded-lg ${card.iconBg} flex items-center justify-center flex-shrink-0 card-icon-float icon-bounce-target research-card-icon-parallax`} style={{ animationDelay: `${i * 0.5}s` }}>
                        <card.icon className={`w-3.5 h-3.5 ${card.iconColor}`} />
                      </div>
                      <div className="min-w-0">
                        <h4 className="text-[11px] font-semibold text-foreground/90 leading-tight mb-0.5">{card.title}</h4>
                        <p className="text-[10px] text-muted-foreground/70 leading-snug">{card.description}</p>
                      </div>
                    </div>
                    {/* Explore text that slides in on hover */}
                    <div className="research-card-explore absolute bottom-2 right-2 flex items-center gap-0.5 text-[9px] text-honey/70 dark:text-honey/50 font-medium">
                      Explore <ChevronRight className="w-2.5 h-2.5" />
                    </div>
                  </motion.button>
                ))}
              </div>
            </motion.div>

            {/* Recent Research Publications */}
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 1.2 }}
              className="mt-4"
            >
              <div className="flex items-center gap-2 mb-2.5">
                <BookMarked className="w-3.5 h-3.5 text-honey/60 dark:text-honey/40" />
                <h3 className="text-xs font-semibold text-muted-foreground">Recent Publications</h3>
              </div>
              <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1 sm:grid sm:grid-cols-3 sm:overflow-x-visible scroll-snap-container">
                {RESEARCH_PUBLICATIONS.map((pub, i) => (
                  <motion.button
                    key={i}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 1.3 + i * 0.06 }}
                    onClick={() => handlePublicationClick(pub.topic)}
                    className="publication-card publication-card-hover bg-white/50 dark:bg-white/5 rounded-xl p-2.5 text-left border border-border/40 dark:border-border/20 cursor-pointer flex-shrink-0 min-w-[200px] sm:min-w-0 scroll-snap-align-start relative overflow-hidden"
                  >
                    <div className="flex items-center gap-1 mb-1">
                      <FileText className="w-2.5 h-2.5 text-honey/60 dark:text-honey/40" />
                      <span className="text-[9px] font-mono text-honey/60 dark:text-honey/40">{pub.year}</span>
                      <span className="text-[8px] text-muted-foreground/40">·</span>
                      <span className="text-[8px] text-muted-foreground/50 italic">{pub.venue}</span>
                    </div>
                    <h4 className="text-[10px] font-semibold text-foreground/80 leading-snug mb-1">{pub.title}</h4>
                    <span className="text-[9px] text-honey/60 dark:text-honey/40 font-medium inline-flex items-center gap-0.5 hover:text-honey/80 transition-colors">
                      Read more <ChevronRight className="w-2 h-2" />
                    </span>
                  </motion.button>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}
          </div>

          {/* Chat input bar - inside right panel */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5, duration: 0.5 }}
            className="px-4 md:px-6 pb-3 pt-2 bg-gradient-to-t from-background/90 via-background/70 to-transparent backdrop-blur-md safe-area-input safe-area-top"
          >
            <form id="chat-input-area" onSubmit={handleSubmit} className={`max-w-lg md:max-w-none mx-auto ${onboardingStep === 2 ? 'onboarding-beacon' : ''}`}>
              <div className={`input-focused-wrapper ${inputFocused ? 'input-glow-active' : ''}`}>
                <div className={`glass rounded-2xl shadow-xl shadow-honey/10 dark:shadow-honey/5 input-honey-glow-outer input-breathing-glow ${inputFocused ? 'input-glow-active' : ''} flex items-center gap-2 p-2 hover:shadow-2xl hover:shadow-honey/15 dark:hover:shadow-honey/8 transition-shadow duration-300 border-glow-animate ${inputFocused ? 'input-honey-glow' : ''}`}>
                {/* Bee icon decoration - bounces when input focused */}
                <div className="flex-shrink-0 pl-2">
                  <Flower2 className={`w-4 h-4 text-honey/60 dark:text-honey/40 ${inputFocused ? 'bee-input-bounce' : ''}`} />
                </div>
                <Input
                  ref={inputRef}
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value.slice(0, maxChars))}
                  onFocus={() => setInputFocused(true)}
                  onBlur={() => setInputFocused(false)}
                  placeholder={currentPlaceholder}
                  className="flex-1 border-0 bg-transparent focus-visible:ring-0 focus-visible:ring-offset-0 text-sm placeholder:text-muted-foreground/50 input-placeholder-gradient"
                  disabled={isTyping}
                  maxLength={maxChars}
                />
                <div className="flex items-center gap-1 pr-1">
                  {/* Character counter */}
                  {charCount > 0 && (
                    <span className={`text-[8px] font-mono mr-1 ${charCount > maxChars * 0.9 ? 'text-amber-500' : 'text-muted-foreground/30'}`}>
                      {charCount}/{maxChars}
                    </span>
                  )}
                  <kbd className="hidden sm:inline-flex text-[8px] px-1.5 py-0.5 rounded bg-amber-50/60 text-amber-600/50 dark:bg-amber-900/20 dark:text-amber-400/50 font-mono border border-amber-100/40 dark:border-amber-800/30">
                    ⌘K
                  </kbd>
                  {/* Voice input button with honey-colored ring pulse */}
                  <Button
                    type="button"
                    size="icon"
                    onClick={toggleVoiceInput}
                    className={`rounded-xl h-9 w-9 transition-all duration-300 ${
                      isListening
                        ? 'voice-honey-ring-pulse'
                        : 'bg-amber-50 hover:bg-amber-100 dark:bg-amber-900/20 dark:hover:bg-amber-900/40 text-amber-600 dark:text-amber-400 border border-amber-100 dark:border-amber-800/30 voice-honey-glow'
                    }`}
                    title={isListening ? 'Stop listening' : 'Voice input'}
                    aria-label={isListening ? 'Stop voice input' : 'Start voice input'}
                  >
                    {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                  </Button>
                  <Button
                    type="submit"
                    size="icon"
                    disabled={!inputValue.trim() || isTyping}
                    className={`rounded-xl bg-gradient-to-r from-honey to-amber-warm hover:from-honey-dark hover:to-honey text-white shadow-md shadow-honey/30 transition-all duration-200 disabled:opacity-40 disabled:shadow-none h-9 w-9 ripple ${sendPulsing ? 'send-pulse-anim send-btn-active-anim' : ''}`}
                    aria-label="Send message"
                  >
                    <Send className="w-4 h-4" />
                  </Button>
                </div>
                </div>
              </div>
              {/* Voice listening indicator */}
              {isListening && (
                <div className="flex items-center justify-center gap-2 mt-1.5">
                  <div className="flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-honey animate-pulse" />
                    <span className="w-1.5 h-1.5 rounded-full bg-honey animate-pulse" style={{ animationDelay: '0.2s' }} />
                    <span className="w-1.5 h-1.5 rounded-full bg-honey animate-pulse" style={{ animationDelay: '0.4s' }} />
                  </div>
                  <span className="text-[10px] text-honey font-medium">Listening...</span>
                </div>
              )}
              {!isListening && (
                <div className="flex items-center justify-between mt-1.5 px-1">
                  <p className="text-[9px] text-muted-foreground/40">
                    AIRE-Bee knows about Dr. Fatima T. Zahra&apos;s research &amp; AIRELab
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowShortcuts(true)}
                    className="text-[9px] text-muted-foreground/30 hover:text-muted-foreground/60 transition-colors inline-flex items-center gap-0.5"
                  >
                    <Keyboard className="w-2.5 h-2.5" />
                    Shortcuts
                  </button>
                </div>
              )}
            </form>
          </motion.div>
        </div>
      </div>

      {/* Quick Actions FAB */}
      {mounted && messages.length > 0 && !isTyping && !isStreamingSSE && (
        <div className="hidden sm:block">
          <button
            onClick={() => setFabOpen(!fabOpen)}
            className={`fab-button ${fabOpen ? 'fab-open' : ''}`}
            aria-label="Quick actions"
          >
            <PlusCircle className="w-5 h-5" />
          </button>
          <AnimatePresence>
            {fabOpen && (
              <motion.div
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                transition={{ duration: 0.2 }}
                className="fab-menu"
              >
                {[
                  { icon: PlusCircle, label: 'New Chat', action: () => { handleNewChat(); setFabOpen(false); } },
                  { icon: Download, label: 'Export Chat', action: () => { exportConversation(); setFabOpen(false); } },
                  { icon: Share2, label: 'Share Summary', action: () => { shareConversation(); setFabOpen(false); } },
                  { icon: conversationTheme === 'honey' ? Sun : Palette, label: 'Toggle Theme', action: () => { const isDark = resolvedTheme === 'dark'; if (typeof window !== 'undefined') { document.documentElement.classList.toggle('dark', !isDark); } setFabOpen(false); } },
                  { icon: BarChart3, label: 'View Stats', action: () => { setShowStats(true); setFabOpen(false); } },
                ].map((item, i) => (
                  <motion.div
                    key={item.label}
                    initial={{ opacity: 0, x: 20, scale: 0.8 }}
                    animate={{ opacity: 1, x: 0, scale: 1 }}
                    exit={{ opacity: 0, x: 20, scale: 0.8 }}
                    transition={{ delay: i * 0.04 }}
                    className="fab-menu-item"
                  >
                    <span className="fab-menu-item-label">{item.label}</span>
                    <button onClick={item.action} className="fab-menu-item-icon" aria-label={item.label}>
                      <item.icon className="w-4 h-4" />
                    </button>
                  </motion.div>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      {/* AI Conversation Summary Modal */}
      <AnimatePresence>
        {showSummary && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowSummary(false)}
              className="summary-modal"
              style={{ background: 'rgba(0,0,0,0.3)', backdropFilter: 'blur(4px)' }}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="summary-modal"
              style={{ pointerEvents: 'auto' }}
            >
              <div className="summary-modal-content custom-scrollbar" onClick={(e) => e.stopPropagation()}>
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <FileText className="w-4 h-4 text-honey" />
                    <h2 className="text-sm font-semibold text-foreground">Conversation Summary</h2>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setShowSummary(false)}
                    className="rounded-full hover:bg-honey/10 h-7 w-7"
                    aria-label="Close summary"
                  >
                    <X className="w-3 h-3" />
                  </Button>
                </div>

                {summaryLoading ? (
                  <div className="flex flex-col items-center justify-center py-8 gap-3">
                    <div className="hex-spinner">
                      <svg width="36" height="31" viewBox="0 0 60 52" fill="none">
                        <polygon points="30,0 60,15 60,37 30,52 0,37 0,15" stroke="#FFB800" strokeWidth="2" fill="rgba(255,184,0,0.08)" />
                      </svg>
                    </div>
                    <p className="text-xs text-muted-foreground">Generating summary...</p>
                  </div>
                ) : (
                  <>
                    <div className="glass rounded-xl p-4 mb-4 border border-honey/10 dark:border-honey/8">
                      <div className="text-xs text-foreground/80 leading-relaxed whitespace-pre-line">
                        {summaryText}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={copySummary}
                        className="text-xs rounded-full border-honey/20 dark:border-honey/15 hover:bg-honey/10"
                        aria-label="Copy summary"
                      >
                        <Copy className="w-3 h-3 mr-1" /> Copy Summary
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={generateSummary}
                        className="text-xs rounded-full border-honey/20 dark:border-honey/15 hover:bg-honey/10"
                        aria-label="Generate again"
                      >
                        <RefreshCw className="w-3 h-3 mr-1" /> Generate Again
                      </Button>
                    </div>
                  </>
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Bookmarks Panel */}
      <AnimatePresence>
        {showBookmarks && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowBookmarks(false)}
              className="fixed inset-0 bg-black/20 dark:bg-black/50 backdrop-blur-sm z-40"
            />
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed right-0 top-0 bottom-0 w-[320px] max-w-[85vw] glass z-50 shadow-2xl flex flex-col sidebar-slide-in"
            >
              <div className="flex items-center justify-between p-4 border-b border-honey/10 dark:border-honey/8">
                <div className="flex items-center gap-2">
                  <Bookmark className="w-4 h-4 text-honey" />
                  <h2 className="text-sm font-semibold text-foreground">Bookmarks</h2>
                  <Badge variant="outline" className="text-[9px] bg-amber-50 text-amber-700 border-amber-100 dark:bg-amber-900/20 dark:text-amber-300 dark:border-amber-800">
                    {bookmarks.length}
                  </Badge>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setShowBookmarks(false)}
                  className="rounded-full hover:bg-honey/10 h-8 w-8 header-btn-hover dark-glow-interactive"
                  aria-label="Close bookmarks"
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>

              <ScrollArea className="flex-1 p-4 custom-scrollbar">
                {bookmarks.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-12 text-center">
                    <div className="w-12 h-12 rounded-full bg-honey/10 flex items-center justify-center mb-3">
                      <Bookmark className="w-5 h-5 text-honey/60" />
                    </div>
                    <p className="text-sm text-muted-foreground">No bookmarks yet</p>
                    <p className="text-xs text-muted-foreground/60 mt-1">
                      Bookmark important messages to find them later
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {bookmarks.map((bId) => {
                      const msg = messages.find((m) => m.id === bId);
                      if (!msg) return null;
                      return (
                        <button
                          key={bId}
                          onClick={() => scrollToMessage(bId)}
                          className="w-full text-left rounded-xl p-3 bg-white/60 dark:bg-slate-800/60 border border-honey/10 dark:border-honey/8 hover:border-honey/20 dark:hover:border-honey/15 transition-colors"
                        >
                          <div className="flex items-start gap-2">
                            <Bookmark className="w-3.5 h-3.5 text-honey flex-shrink-0 mt-0.5" />
                            <div className="flex-1 min-w-0">
                              <p className="text-xs leading-relaxed text-foreground/80 line-clamp-2">
                                {msg.content.substring(0, 120)}{msg.content.length > 120 ? '...' : ''}
                              </p>
                              <div className="flex items-center gap-2 mt-1.5">
                                <span className="text-[9px] text-muted-foreground/50">
                                  {getRelativeTime(new Date(msg.timestamp))}
                                </span>
                                {msg.emotion && (
                                  <Badge
                                    variant="outline"
                                    className={`text-[8px] ${EMOTION_COLORS[msg.emotion] || ''}`}
                                  >
                                    {EMOTION_LABELS[msg.emotion] || ''}
                                  </Badge>
                                )}
                              </div>
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </ScrollArea>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Chat History Sidebar */}
      <AnimatePresence>
        {sidebarOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSidebarOpen(false)}
              className="fixed inset-0 bg-black/20 dark:bg-black/50 backdrop-blur-sm z-40"
            />
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed right-0 top-0 bottom-0 w-[320px] max-w-[85vw] glass z-50 shadow-2xl flex flex-col sidebar-slide-in"
            >
              <div className="flex items-center justify-between p-4 border-b border-honey/10 dark:border-honey/8">
                <div className="flex items-center gap-2">
                  <History className="w-4 h-4 text-honey" />
                  <h2 className="text-sm font-semibold text-foreground">Chat History</h2>
                </div>
                <div className="flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={handleNewChat}
                    className="rounded-full hover:bg-honey/10 h-8 w-8 header-btn-hover dark-glow-interactive"
                    title="New chat"
                    aria-label="New chat"
                  >
                    <Plus className="w-4 h-4 text-honey" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setSidebarOpen(false)}
                    className="rounded-full hover:bg-honey/10 h-8 w-8 header-btn-hover dark-glow-interactive"
                    aria-label="Close sidebar"
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>
              </div>

              <ScrollArea className="flex-1 p-4 custom-scrollbar">
                {/* Past sessions from database */}
                {sessions.length > 0 && (
                  <div className="mb-4">
                    <div className="flex items-center gap-1.5 mb-2">
                      <BookMarked className="w-3 h-3 text-honey/60 dark:text-honey/40" />
                      <h3 className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Past Sessions</h3>
                    </div>
                    <div className="space-y-1.5">
                      {sessions.map((session) => (
                        <div
                          key={session.sessionId}
                          className="session-item sidebar-glass-item sidebar-item-hover-preview relative rounded-lg border border-border/30 dark:border-border/15 p-2.5 cursor-pointer"
                          onClick={() => loadSession(session.sessionId)}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex-1 min-w-0">
                              <p className="text-[10px] text-foreground/80 font-medium truncate">
                                {session.preview}
                              </p>
                              <div className="flex items-center gap-2 mt-1">
                                <span className="text-[8px] text-muted-foreground/50">
                                  {getRelativeTime(new Date(session.updatedAt))}
                                </span>
                                <span className="text-[8px] text-muted-foreground/30">&middot;</span>
                                <span className="text-[8px] text-muted-foreground/50">
                                  {session.messageCount} msg{session.messageCount !== 1 ? 's' : ''}
                                </span>
                              </div>
                            </div>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setConfirmDeleteId(session.sessionId);
                              }}
                              className="p-1 rounded hover:bg-honey/10 transition-colors flex-shrink-0"
                              aria-label="Delete session"
                            >
                              <Trash2 className="w-3 h-3 text-muted-foreground/30 hover:text-red-500 dark:text-muted-foreground/20" />
                            </button>
                          </div>
                          {/* Delete confirmation overlay */}
                          {confirmDeleteId === session.sessionId && (
                            <div className="delete-confirm-overlay delete-confirm-shake slide-in-right">
                              <p className="text-[10px] text-foreground font-medium">Delete this session?</p>
                              <div className="flex items-center gap-2">
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    deleteSession(session.sessionId);
                                  }}
                                  className="text-[9px] px-2 py-0.5 rounded bg-red-500 text-white hover:bg-red-600 transition-colors"
                                >
                                  Delete
                                </button>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setConfirmDeleteId(null);
                                  }}
                                  className="text-[9px] px-2 py-0.5 rounded bg-muted text-muted-foreground hover:bg-muted/80 transition-colors"
                                >
                                  Cancel
                                </button>
                              </div>
                            </div>
                          )}
                          {/* Loading indicator when deleting */}
                          {deletingSessionId === session.sessionId && (
                            <div className="absolute inset-0 flex items-center justify-center bg-background/50 rounded-lg">
                              <div className="w-4 h-4 border-2 border-honey/30 border-t-honey rounded-full animate-spin" />
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Sessions loading indicator */}
                {sessionsLoading && (
                  <div className="flex items-center justify-center py-4">
                    <div className="w-5 h-5 border-2 border-honey/30 border-t-honey rounded-full animate-spin" />
                  </div>
                )}

                {/* Current conversation messages */}
                {messages.length > 0 && (
                  <div>
                    <div className="flex items-center gap-1.5 mb-2">
                      <MessageCircle className="w-3 h-3 text-honey/60 dark:text-honey/40" />
                      <h3 className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Current Chat</h3>
                      <Badge variant="outline" className="text-[9px] bg-amber-50 text-amber-700 border-amber-100 dark:bg-amber-900/20 dark:text-amber-300 dark:border-amber-800 ml-auto">
                        {messages.length}
                      </Badge>
                    </div>
                    <div className="space-y-2">
                      {messages.map((msg) => (
                        <div
                          key={msg.id}
                          className={`message-animate rounded-xl p-3 ${
                            msg.role === 'user'
                              ? 'bg-honey/10 dark:bg-honey/8 ml-4'
                              : 'bg-white/60 dark:bg-slate-800/60 mr-4'
                          }`}
                        >
                          <div className="flex items-start gap-2">
                            <div className={`w-5 h-5 rounded-full flex-shrink-0 flex items-center justify-center text-[10px] ${
                              msg.role === 'user'
                                ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300'
                                : 'bg-gradient-to-br from-honey to-amber-warm text-white'
                            }`}>
                              {msg.role === 'user' ? '👤' : '🐝'}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="text-xs leading-relaxed text-foreground/80 msg-content">
                                {formatMessageContent(msg.content)}
                              </div>
                              <div className="flex items-center flex-wrap gap-1 mt-1">
                                {msg.emotion && (
                                  <Badge
                                    variant="outline"
                                    className={`text-[9px] ${EMOTION_COLORS[msg.emotion] || ''}`}
                                  >
                                    {EMOTION_LABELS[msg.emotion] || ''}
                                  </Badge>
                                )}
                                {msg.sources && msg.sources.length > 0 && (
                                  msg.sources.slice(0, 2).map((source, si) => (
                                    <a
                                      key={si}
                                      href={source.url}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center gap-0.5 text-[8px] px-1.5 py-0.5 rounded-full bg-amber-50/80 text-amber-700 hover:bg-amber-100 dark:bg-amber-900/20 dark:text-amber-300 dark:hover:bg-amber-900/40 transition-colors"
                                    >
                                      <ExternalLink className="w-2 h-2" />
                                      {source.title ? source.title.substring(0, 20) + (source.title.length > 20 ? '…' : '') : `Source ${si + 1}`}
                                    </a>
                                  ))
                                )}
                              </div>
                              <p className="text-[9px] text-muted-foreground/50 mt-1">
                                {getRelativeTime(new Date(msg.timestamp))}
                              </p>
                            </div>
                          </div>
                        </div>
                      ))}
                      <div ref={messagesEndRef} />
                    </div>
                  </div>
                )}

                {/* Empty state */}
                {messages.length === 0 && sessions.length === 0 && !sessionsLoading && (
                  <div className="flex flex-col items-center justify-center py-12 text-center">
                    <div className="w-12 h-12 rounded-full bg-honey/10 flex items-center justify-center mb-3">
                      <Sparkles className="w-5 h-5 text-honey/60" />
                    </div>
                    <p className="text-sm text-muted-foreground">
                      No messages yet
                    </p>
                    <p className="text-xs text-muted-foreground/60 mt-1">
                      Start chatting with AIRE-Bee!
                    </p>
                  </div>
                )}
              </ScrollArea>

              {messages.length > 0 && (
                <div className="p-4 border-t border-honey/10 dark:border-honey/8">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleReset}
                    className="w-full text-xs hover:bg-honey/10 hover:border-honey/30 dark:hover:bg-honey/8 dark:hover:border-honey/20"
                  >
                    <RotateCcw className="w-3 h-3 mr-1" />
                    Clear conversation
                  </Button>
                </div>
              )}
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Image Generation Dialog */}
      <Dialog open={showImageDialog} onOpenChange={setShowImageDialog}>
        <DialogContent className="glass border-honey/20 dark:border-honey/15 max-w-2xl p-0 overflow-hidden">
          <DialogTitle className="sr-only">Generated Visualization</DialogTitle>
          <DialogDescription className="sr-only">AI-generated research visualization image</DialogDescription>
          <div className="p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
                <ImageIcon className="w-4 h-4 text-honey" />
                Research Visualization
              </h3>
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="text-[8px] border-honey/20 text-honey/70">
                  <Sparkles className="w-2.5 h-2.5 mr-1" />
                  AI Generated
                </Badge>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setShowImageDialog(false)}
                  className="rounded-full hover:bg-honey/10 h-8 w-8 header-btn-hover dark-glow-interactive"
                  aria-label="Close image dialog"
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            </div>
            {generatingImageMsgId && !generatedImage ? (
              <div className="img-gen-shimmer rounded-xl h-48 flex items-center justify-center border border-honey/10 dark:border-honey/8">
                <div className="flex flex-col items-center gap-2">
                  <div className="w-8 h-8 border-2 border-honey/20 border-t-honey rounded-full animate-spin" />
                  <p className="text-[10px] text-muted-foreground">Generating visualization...</p>
                </div>
              </div>
            ) : generatedImage ? (
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: 'spring', damping: 20, stiffness: 200 }}
                className="rounded-xl overflow-hidden border border-honey/10 dark:border-honey/8"
              >
                <img
                  src={`data:image/png;base64,${generatedImage}`}
                  alt="AI-generated research visualization"
                  className="w-full h-auto"
                />
              </motion.div>
            ) : null}
            <div className="flex items-center justify-end gap-2 mt-3">
              {generatedImage && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleDownloadImage}
                  className="text-xs hover:bg-honey/10 hover:border-honey/30 dark:hover:bg-honey/8 dark:hover:border-honey/20"
                >
                  <Download className="w-3 h-3 mr-1" />
                  Download
                </Button>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Knowledge Graph Panel */}
      <AnimatePresence>
        {showKnowledgeGraph && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowKnowledgeGraph(false)}
              className="fixed inset-0 bg-black/30 dark:bg-black/60 backdrop-blur-sm z-40"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed inset-4 sm:inset-8 md:inset-12 z-50 glass kg-overlay-gradient rounded-2xl border border-honey/20 dark:border-honey/15 shadow-2xl flex flex-col overflow-hidden"
            >
              {/* Header */}
              <div className="flex items-center justify-between p-4 border-b border-honey/10 dark:border-honey/8">
                <div className="flex items-center gap-2">
                  <Network className="w-5 h-5 text-honey" aria-hidden="true" />
                  <h2 className="text-sm font-semibold text-foreground">Research Knowledge Map</h2>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => fetchKnowledgeGraph()}
                    disabled={knowledgeGraphLoading}
                    className="text-xs hover:bg-honey/10 hover:border-honey/30 dark:hover:bg-honey/8"
                  >
                    <RefreshCw className={`w-3 h-3 mr-1 ${knowledgeGraphLoading ? 'animate-spin' : ''}`} />
                    Regenerate
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setShowKnowledgeGraph(false)}
                    className="rounded-full hover:bg-honey/10 h-8 w-8 header-btn-hover dark-glow-interactive"
                    aria-label="Close knowledge graph"
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>
              </div>

              {/* Graph Area */}
              <div className="flex-1 overflow-hidden relative p-4">
                {knowledgeGraphLoading && !knowledgeGraphData ? (
                  <div className="flex flex-col items-center justify-center h-full gap-3">
                    <div className="w-8 h-8 border-2 border-honey/30 border-t-honey rounded-full animate-spin" />
                    <p className="text-xs text-muted-foreground">Loading knowledge map...</p>
                  </div>
                ) : knowledgeGraphData ? (
                  <KnowledgeGraphSVG
                    data={knowledgeGraphData}
                    onNodeClick={handleGraphNodeClick}
                  />
                ) : (
                  <div className="flex flex-col items-center justify-center h-full gap-2">
                    <Network className="w-8 h-8 text-honey/30" aria-hidden="true" />
                    <p className="text-xs text-muted-foreground">No graph data available</p>
                  </div>
                )}
              </div>

              {/* Legend */}
              <div className="flex items-center justify-center gap-3 p-3 border-t border-honey/10 dark:border-honey/8 bg-background/50 flex-wrap">
                <span className="text-[10px] font-medium text-muted-foreground mr-1">Legend:</span>
                <div className="kg-legend-item">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                  <span className="text-[10px] text-muted-foreground">Topic</span>
                </div>
                <div className="kg-legend-item">
                  <span className="w-2.5 h-2.5 rounded-full bg-violet-500" />
                  <span className="text-[10px] text-muted-foreground">Method</span>
                </div>
                <div className="kg-legend-item">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                  <span className="text-[10px] text-muted-foreground">Outcome</span>
                </div>
                <div className="kg-legend-item">
                  <span className="w-2.5 h-2.5 rounded-full bg-sky-500" />
                  <span className="text-[10px] text-muted-foreground">Context</span>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Research Timeline Dialog */}
      <AnimatePresence>
        {showTimeline && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowTimeline(false)}
              className="fixed inset-0 bg-black/20 dark:bg-black/50 backdrop-blur-sm z-40"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 glass z-50 shadow-2xl rounded-2xl p-5 w-[420px] max-w-[92vw] max-h-[80vh] overflow-y-auto custom-scrollbar"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-honey" aria-hidden="true" />
                  <h2 className="text-sm font-semibold text-foreground">Research Timeline</h2>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setShowTimeline(false)}
                  className="rounded-full hover:bg-honey/10 h-7 w-7"
                  aria-label="Close timeline"
                >
                  <X className="w-3 h-3" />
                </Button>
              </div>
              <p className="text-[10px] text-muted-foreground mb-4">Dr. Fatima T. Zahra&apos;s research journey. Click any milestone to explore.</p>
              <ResearchTimeline
                onMilestoneClick={(question) => {
                  setShowTimeline(false);
                  sendMessage(question);
                }}
              />
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Chat Statistics Panel */}
      <AnimatePresence>
        {showStats && chatStats && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowStats(false)}
              className="fixed inset-0 bg-black/20 dark:bg-black/50 backdrop-blur-sm z-40"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 glass z-50 shadow-2xl rounded-2xl p-5 w-[340px] max-w-[90vw] max-h-[80vh] overflow-y-auto custom-scrollbar"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-honey" aria-hidden="true" />
                  <h2 className="text-sm font-semibold text-foreground">Chat Statistics</h2>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setShowStats(false)}
                  className="rounded-full hover:bg-honey/10 h-7 w-7"
                  aria-label="Close statistics"
                >
                  <X className="w-3 h-3" />
                </Button>
              </div>

              <div className="grid grid-cols-2 gap-3 mb-4">
                {/* Total Messages */}
                <div className="stat-card rounded-xl p-3 bg-amber-50/50 dark:bg-amber-900/10 border border-amber-100/50 dark:border-amber-800/20">
                  <div className="flex items-center gap-1.5 mb-1">
                    <MessageCircle className="w-3 h-3 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                    <span className="text-[9px] text-muted-foreground font-medium uppercase tracking-wider">Total</span>
                  </div>
                  <p className="text-xl font-bold text-amber-700 dark:text-amber-300">{chatStats.totalMessages}</p>
                </div>

                {/* User vs Assistant */}
                <div className="stat-card rounded-xl p-3 bg-violet-50/50 dark:bg-violet-900/10 border border-violet-100/50 dark:border-violet-800/20">
                  <div className="flex items-center gap-1.5 mb-1">
                    <Users className="w-3 h-3 text-violet-600 dark:text-violet-400" aria-hidden="true" />
                    <span className="text-[9px] text-muted-foreground font-medium uppercase tracking-wider">You / Bee</span>
                  </div>
                  <p className="text-xl font-bold text-violet-700 dark:text-violet-300">{chatStats.userCount}/{chatStats.assistantCount}</p>
                </div>

                {/* Most Common Emotion */}
                <div className="stat-card rounded-xl p-3 bg-rose-50/50 dark:bg-rose-900/10 border border-rose-100/50 dark:border-rose-800/20">
                  <div className="flex items-center gap-1.5 mb-1">
                    <Heart className="w-3 h-3 text-rose-600 dark:text-rose-400" aria-hidden="true" />
                    <span className="text-[9px] text-muted-foreground font-medium uppercase tracking-wider">Top Emotion</span>
                  </div>
                  <p className="text-sm font-bold text-rose-700 dark:text-rose-300 capitalize">{chatStats.mostCommonEmotion}</p>
                </div>

                {/* Avg Response Length */}
                <div className="stat-card rounded-xl p-3 bg-emerald-50/50 dark:bg-emerald-900/10 border border-emerald-100/50 dark:border-emerald-800/20">
                  <div className="flex items-center gap-1.5 mb-1">
                    <Brain className="w-3 h-3 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                    <span className="text-[9px] text-muted-foreground font-medium uppercase tracking-wider">Avg Length</span>
                  </div>
                  <p className="text-xl font-bold text-emerald-700 dark:text-emerald-300">{chatStats.avgAssistantLength}<span className="text-[10px] font-normal text-muted-foreground"> chars</span></p>
                </div>

                {/* Duration */}
                <div className="stat-card rounded-xl p-3 col-span-2 bg-sky-50/50 dark:bg-sky-900/10 border border-sky-100/50 dark:border-sky-800/20">
                  <div className="flex items-center gap-1.5 mb-1">
                    <Clock className="w-3 h-3 text-sky-600 dark:text-sky-400" aria-hidden="true" />
                    <span className="text-[9px] text-muted-foreground font-medium uppercase tracking-wider">Conversation Duration</span>
                  </div>
                  <p className="text-xl font-bold text-sky-700 dark:text-sky-300">{chatStats.durationStr}</p>
                </div>
              </div>

              {/* Message ratio bar chart */}
              <div className="mb-4">
                <p className="text-[9px] text-muted-foreground font-medium uppercase tracking-wider mb-2">Message Ratio</p>
                <div className="flex items-center gap-2 h-6">
                  <div
                    className="h-full rounded-l-lg bg-gradient-to-r from-amber-400 to-amber-500 transition-all duration-500"
                    style={{ width: `${chatStats.totalMessages > 0 ? (chatStats.userCount / chatStats.totalMessages) * 100 : 0}%`, minWidth: chatStats.userCount > 0 ? '12px' : '0' }}
                    title={`You: ${chatStats.userCount}`}
                  />
                  <div
                    className="h-full rounded-r-lg bg-gradient-to-r from-honey to-amber-warm transition-all duration-500"
                    style={{ width: `${chatStats.totalMessages > 0 ? (chatStats.assistantCount / chatStats.totalMessages) * 100 : 0}%`, minWidth: chatStats.assistantCount > 0 ? '12px' : '0' }}
                    title={`AIRE-Bee: ${chatStats.assistantCount}`}
                  />
                </div>
                <div className="flex items-center justify-between mt-1">
                  <span className="text-[8px] text-amber-600 dark:text-amber-400">You ({chatStats.ratio}x)</span>
                  <span className="text-[8px] text-honey/70 dark:text-honey/50">AIRE-Bee</span>
                </div>
              </div>

              {/* Top Words */}
              {chatStats.topWords.length > 0 && (
                <div className="mb-4">
                  <p className="text-[9px] text-muted-foreground font-medium uppercase tracking-wider mb-2">Most Used Words</p>
                  <div className="space-y-1.5">
                    {chatStats.topWords.map(([word, count]) => (
                      <div key={word} className="flex items-center gap-2">
                        <span className="text-[10px] text-foreground/80 w-16 truncate font-medium">{word}</span>
                        <div className="flex-1 h-3 bg-honey/5 dark:bg-honey/3 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-honey/60 to-honey/40 rounded-full transition-all duration-500"
                            style={{ width: `${(count / chatStats.maxWordFreq) * 100}%` }}
                          />
                        </div>
                        <span className="text-[9px] text-muted-foreground/60 w-5 text-right">{count}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Emotion Distribution - CSS-only donut chart */}
              {chatStats.emotionDist.length > 0 && (
                <div className="mb-4">
                  <p className="text-[9px] text-muted-foreground font-medium uppercase tracking-wider mb-2">Emotion Distribution</p>
                  <div className="flex items-center gap-4">
                    {/* CSS-only donut chart */}
                    <div
                      className="stats-donut flex-shrink-0"
                      style={{
                        background: chatStats.emotionDist.length > 0
                          ? `conic-gradient(${chatStats.emotionDist
                              .map(([emotion, count], i) => {
                                const startPct = chatStats.emotionDist
                                  .slice(0, i)
                                  .reduce((sum, [, c]) => sum + (c / chatStats.totalEmotions) * 100, 0);
                                const endPct = startPct + (count / chatStats.totalEmotions) * 100;
                                return `${chatStats.emotionColors[emotion] || '#999'} ${startPct}% ${endPct}%`;
                              })
                              .join(', ')})`
                          : 'conic-gradient(#e5e7eb 0% 100%)',
                      }}
                    >
                      <div className="stats-donut-hole">
                        <span className="text-[10px] font-bold text-foreground">{chatStats.totalEmotions}</span>
                        <span className="text-[7px] text-muted-foreground">total</span>
                      </div>
                    </div>
                    {/* Legend */}
                    <div className="flex-1 space-y-1">
                      {chatStats.emotionDist.map(([emotion, count]) => (
                        <div key={emotion} className="flex items-center gap-1.5">
                          <span
                            className="w-2 h-2 rounded-full flex-shrink-0"
                            style={{ backgroundColor: chatStats.emotionColors[emotion] || '#999' }}
                          />
                          <span className="text-[9px] text-foreground/70 capitalize flex-1">{emotion}</span>
                          <span className="text-[9px] text-muted-foreground">{count}</span>
                          <span className="text-[8px] text-muted-foreground/50">{Math.round((count / chatStats.totalEmotions) * 100)}%</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Research Areas Discussed */}
              {chatStats.topResearchAreas.length > 0 && (
                <div className="mb-4">
                  <p className="text-[9px] text-muted-foreground font-medium uppercase tracking-wider mb-2">Research Areas Discussed</p>
                  <div className="space-y-1.5">
                    {chatStats.topResearchAreas.map(([area, count]) => (
                      <div key={area} className="flex items-center gap-2">
                        <span className="text-[9px] text-foreground/70 w-24 truncate font-medium">{area}</span>
                        <div className="flex-1 h-2.5 bg-honey/5 dark:bg-honey/3 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-violet-400/60 to-violet-500/40 rounded-full transition-all duration-500"
                            style={{ width: `${(count / chatStats.maxAreaCount) * 100}%` }}
                          />
                        </div>
                        <span className="text-[8px] text-muted-foreground/60 w-4 text-right">{count}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Summary stats row */}
              <div className="pt-3 border-t border-honey/10 dark:border-honey/8">
                <div className="flex items-center justify-between text-[9px] text-muted-foreground">
                  <span>Session: {sessionId.slice(0, 8)}...</span>
                  <span>{messages.length} messages in {chatStats.durationStr}</span>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Word Cloud - shown when there are 4+ messages */}
      {mounted && messages.length >= 4 && (
        <WordCloud messages={messages} onWordClick={(word) => sendMessage(`Tell me more about ${word}`)} />
      )}

      {/* Footer with enhanced content */}
      <footer className="relative z-10 text-center py-1.5 flex flex-col items-center gap-1 footer-gradient-border">
        <PoweredByAIBadge />
        {/* Welcome state pulsing text */}
        {messages.length === 0 && !isTyping && (
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 2 }}
            className="welcome-pulse-text text-[10px] text-honey/60 dark:text-honey/40 font-medium"
          >
            Start a conversation with AIRE-Bee 🐝
          </motion.p>
        )}
        <p className="text-[10px] text-muted-foreground/40">
          Made with <span className="footer-icon-anim">🐝</span> for <span className="font-medium text-honey/50">AIRELab</span>
        </p>
        <div className="flex items-center gap-3">
          <a
            href="https://fatimazahra.org"
            target="_blank"
            rel="noopener noreferrer"
            className="footer-link-icon text-muted-foreground/30 hover:text-honey/60"
            title="fatimazahra.org"
          >
            <Globe className="w-3 h-3" />
          </a>
          <a
            href="https://airelab.online"
            target="_blank"
            rel="noopener noreferrer"
            className="footer-link-icon text-muted-foreground/30 hover:text-honey/60"
            title="airelab.online"
          >
            <Flower2 className="w-3 h-3" />
          </a>
        </div>
      </footer>
    </div>
  );
}
