import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Compass,
  FileCheck2,
  FileText,
  GitCompareArrows,
  GraduationCap,
  Link2,
  Network,
  NotebookPen,
  Quote,
  ShieldCheck,
  Sparkles,
  Upload,
} from "lucide-react";

import { RaiseLogo } from "@/components/raise-logo";
import { ThemeToggle } from "@/components/theme-toggle";

export default function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col bg-surface text-on-surface">
      {/* Top Navigation */}
      <header className="sticky top-0 z-30 border-b border-outline-variant bg-surface-container-lowest">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-gutter-md px-gutter-lg">
          <Link href="/" className="flex items-center gap-2.5">
            <RaiseLogo className="h-9 w-9 shrink-0 shadow-sm" />
            <div className="flex flex-col">
              <span className="font-headline text-title-md leading-none text-on-surface">
                RAISE
              </span>
              <span className="hidden text-label-md text-on-surface-variant sm:inline">
                Evidence-First Discovery.
              </span>
            </div>
          </Link>

          <nav className="hidden items-center gap-gutter-xl md:flex" aria-label="Primary">
            <a
              href="#features"
              className="font-label text-label-lg text-on-surface-variant transition-colors duration-state-change hover:text-on-surface"
            >
              Features
            </a>
            <a
              href="#how-it-works"
              className="font-label text-label-lg text-on-surface-variant transition-colors duration-state-change hover:text-on-surface"
            >
              How It Works
            </a>
            <a
              href="#benefits"
              className="font-label text-label-lg text-on-surface-variant transition-colors duration-state-change hover:text-on-surface"
            >
              For Researchers
            </a>
            <a
              href="#sources"
              className="font-label text-label-lg text-on-surface-variant transition-colors duration-state-change hover:text-on-surface"
            >
              Sources
            </a>
          </nav>

          <div className="flex shrink-0 items-center gap-gutter-sm">
            <ThemeToggle compactLabel />
            <Link
              href="/auth"
              className="shrink-0 rounded px-2.5 py-2 font-label text-label-lg text-on-surface transition-colors duration-state-change hover:bg-surface-container-low sm:px-gutter-md"
            >
              Sign In
            </Link>
            <Link
              href="/dashboard"
              className="inline-flex shrink-0 items-center justify-center gap-gutter-sm rounded bg-primary px-3 py-2 font-label text-label-lg text-on-primary shadow-sm transition-colors duration-state-change hover:bg-secondary sm:px-gutter-md"
            >
              Start Exploring
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="mx-auto max-w-7xl px-gutter-lg py-section">
          <div className="mx-auto flex max-w-3xl flex-col items-center gap-gutter-lg text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-soft-violet/30 bg-tertiary-container px-3.5 py-1 font-label text-label-md text-on-tertiary-container">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              <span>Evidence-Grounded Academic RAG Platform</span>
            </span>

            <h1 className="text-balance font-headline text-display-lg-mobile text-on-surface md:text-display-lg">
              Research Smarter. Discover Deeper. Innovate Faster.
            </h1>

            <p className="max-w-2xl text-pretty text-body-lg text-on-surface-variant">
              Your intelligent research companion to discover, understand,
              compare, and explore academic research papers with AI.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-gutter-md pt-gutter-xs">
              <Link
                href="/dashboard"
                className="inline-flex items-center justify-center gap-gutter-sm rounded bg-primary px-gutter-lg py-3 font-label text-label-lg text-on-primary shadow-sm transition-colors duration-state-change hover:bg-secondary"
              >
                <span>Start Exploring</span>
                <ArrowRight className="h-[18px] w-[18px]" aria-hidden="true" />
              </Link>
              <a
                href="#features"
                className="inline-flex items-center justify-center gap-gutter-sm rounded border border-outline bg-surface-container-lowest px-gutter-lg py-3 font-label text-label-lg text-on-surface transition-colors duration-state-change hover:bg-surface-container-low"
              >
                Explore Features
              </a>
              <Link
                href="/auth?tab=signup"
                className="inline-flex items-center justify-center gap-1.5 rounded px-gutter-md py-3 font-label text-label-lg text-secondary hover:underline"
              >
                Create Free Account
              </Link>
            </div>

            {/* Key Platform Metrics */}
            <div className="grid w-full max-w-xl grid-cols-3 gap-gutter-md border-t border-outline-variant pt-gutter-md sm:gap-gutter-xl">
              <div className="flex flex-col items-center">
                <span className="font-headline text-headline-md tabular-nums text-on-surface">
                  250M+
                </span>
                <span className="text-label-sm text-on-surface-variant">
                  Indexed Papers
                </span>
              </div>
              <div className="flex flex-col items-center">
                <span className="font-headline text-headline-md tabular-nums text-success">
                  99.2%
                </span>
                <span className="text-label-sm text-on-surface-variant">
                  Page-Cited Accuracy
                </span>
              </div>
              <div className="flex flex-col items-center">
                <span className="font-headline text-headline-md tabular-nums text-tertiary">
                  48k+
                </span>
                <span className="text-label-sm text-on-surface-variant">
                  Active Researchers
                </span>
              </div>
            </div>
          </div>

          {/* Product Dashboard Preview */}
          <div className="mt-section overflow-hidden rounded-lg border border-outline-variant bg-surface-container-lowest shadow-md">
            <div className="flex items-center justify-between gap-2 border-b border-outline-variant bg-surface-container-low px-gutter-md py-2.5">
              <div className="flex items-center gap-2">
                <span className="h-3 w-3 rounded-full bg-vibrant-rose/80" />
                <span className="h-3 w-3 rounded-full bg-vibrant-amber/80" />
                <span className="h-3 w-3 rounded-full bg-vibrant-emerald/80" />
              </div>
              <span className="font-mono text-mono-sm text-on-surface">
                app.raise.research/assistant
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-container px-2.5 py-0.5 text-label-md text-on-emerald-container">
                <span className="h-1.5 w-1.5 rounded-full bg-vibrant-emerald" />
                <span>4 Sources Connected</span>
              </span>
            </div>

            <div className="grid grid-cols-1 divide-y divide-outline-variant lg:grid-cols-12 lg:divide-x lg:divide-y-0">
              {/* Left Mini Sidebar */}
              <div className="flex flex-col gap-gutter-md bg-surface p-gutter-lg lg:col-span-3">
                <div className="flex items-center justify-between">
                  <p className="font-label text-label-md uppercase tracking-wider text-on-surface-variant">
                    Active Context
                  </p>
                  <span className="rounded-full bg-cyan-container px-2 py-0.5 font-mono text-mono-sm text-on-cyan-container">
                    2 Papers
                  </span>
                </div>
                <div className="flex flex-col gap-1 rounded border border-outline-variant bg-surface-container-lowest p-3">
                  <span className="font-label text-label-md text-on-surface">
                    Retrieval-Augmented Generation for Knowledge-Intensive NLP
                  </span>
                  <span className="font-mono text-mono-sm text-on-surface-variant">
                    Lewis et al., 2020 · NeurIPS
                  </span>
                </div>
                <div className="flex flex-col gap-1 rounded border border-outline-variant border-l-2 border-l-tertiary bg-surface-container-lowest p-3">
                  <span className="font-label text-label-md text-on-surface">
                    Self-RAG: Learning to Retrieve, Generate, and Critique
                  </span>
                  <span className="font-mono text-mono-sm text-on-surface-variant">
                    Asai et al., 2023 · ICLR
                  </span>
                </div>
              </div>

              {/* Center Evidence-Grounded Answer */}
              <div className="flex flex-col gap-gutter-md p-gutter-lg lg:col-span-5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-label-md font-semibold text-tertiary">
                    <Sparkles className="h-[18px] w-[18px]" aria-hidden="true" />
                    <span>Evidence-Grounded Synthesis</span>
                  </span>
                  <span className="inline-flex items-center gap-1 rounded bg-tertiary-container px-2 py-0.5 font-label text-label-sm text-on-tertiary-container">
                    <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Summary Ready</span>
                  </span>
                </div>
                <p className="text-body-md leading-relaxed text-on-surface">
                  Unlike standard RAG which retrieves a fixed number of passages
                  once before generation, Self-RAG introduces adaptive reflection
                  tokens to decide when retrieval is necessary and critiques its
                  own output for factual support
                  <span className="ml-1 inline-flex items-center rounded bg-tertiary-container px-2 py-0.5 font-mono text-mono-sm text-on-tertiary-container">
                    [Paper 2, Page 3]
                  </span>
                  .
                </p>
                <div className="flex items-start gap-2.5 rounded border border-outline-variant bg-surface p-3">
                  <Quote
                    className="mt-0.5 h-[18px] w-[18px] shrink-0 text-secondary"
                    aria-hidden="true"
                  />
                  <div className="flex flex-col gap-1">
                    <span className="font-label text-label-md text-on-surface">
                      Retrieved Evidence · Page 3, Section 2.1
                    </span>
                    <span className="text-body-sm text-on-surface-variant">
                      &ldquo;Reflection tokens allow the LM to adaptively
                      retrieve passages on-demand and verify whether the
                      generated segment is fully supported.&rdquo;
                    </span>
                  </div>
                </div>
              </div>

              {/* Right Quick Comparison & Notebook Snapshot */}
              <div className="flex flex-col gap-gutter-md bg-surface p-gutter-lg lg:col-span-4">
                <p className="font-label text-label-md uppercase tracking-wider text-on-surface-variant">
                  Comparison &amp; Notebook
                </p>
                <div className="flex flex-col gap-2 rounded border border-outline-variant bg-surface-container-lowest p-3">
                  <div className="flex items-center justify-between border-b border-outline-variant pb-2">
                    <span className="font-label text-label-md text-on-surface-variant">
                      Retriever Architecture
                    </span>
                    <span className="font-mono text-mono-sm text-secondary">
                      DPR vs. Contriever
                    </span>
                  </div>
                  <div className="flex items-center justify-between border-b border-outline-variant pb-2">
                    <span className="font-label text-label-md text-on-surface-variant">
                      Hallucination Control
                    </span>
                    <span className="font-label text-label-md text-success">
                      Self-Critique Tokens
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="font-label text-label-md text-on-surface-variant">
                      Benchmarks Evaluated
                    </span>
                    <span className="font-mono text-mono-sm text-on-surface">
                      NQ, TriviaQA, PopQA
                    </span>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-2 rounded border border-vibrant-amber/30 bg-amber-container/50 p-3">
                  <div className="flex items-center gap-2">
                    <NotebookPen
                      className="h-[18px] w-[18px] text-vibrant-amber"
                      aria-hidden="true"
                    />
                    <span className="font-label text-label-md text-on-surface">
                      Saved to My Notebook
                    </span>
                  </div>
                  <span className="font-mono text-mono-sm text-on-amber-container">
                    64 words
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Trust and Credibility Section */}
        <section
          id="sources"
          className="border-y border-outline-variant bg-surface-container-lowest px-gutter-lg py-gutter-xl"
        >
          <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-gutter-lg md:flex-row">
            <div className="text-center md:text-left">
              <p className="font-label text-label-md uppercase tracking-wider text-on-surface-variant">
                Indexed Academic Databases
              </p>
              <p className="text-body-md font-medium text-on-surface">
                Grounded in 250M+ peer-reviewed papers and preprints
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-gutter-xl">
              <div className="flex items-center gap-2 font-headline text-title-md text-on-surface">
                <GraduationCap className="h-5 w-5 text-secondary" aria-hidden="true" />
                <span>Semantic Scholar</span>
              </div>
              <div className="flex items-center gap-2 font-headline text-title-md text-on-surface">
                <Network className="h-5 w-5 text-secondary" aria-hidden="true" />
                <span>OpenAlex</span>
              </div>
              <div className="flex items-center gap-2 font-headline text-title-md text-on-surface">
                <FileText className="h-5 w-5 text-secondary" aria-hidden="true" />
                <span>arXiv</span>
              </div>
              <div className="flex items-center gap-2 font-headline text-title-md text-on-surface">
                <Link2 className="h-5 w-5 text-secondary" aria-hidden="true" />
                <span>Crossref</span>
              </div>
            </div>
          </div>
        </section>

        {/* Feature Highlights */}
        <section id="features" className="mx-auto max-w-7xl px-gutter-lg py-section">
          <div className="mb-gutter-xl max-w-2xl">
            <h2 className="mb-gutter-sm font-headline text-headline-lg text-on-surface">
              Built for Rigorous Literature Review
            </h2>
            <p className="text-body-md text-on-surface-variant">
              Every workflow is engineered to verify claims against primary
              sources, never invent citations.
            </p>
          </div>

          <div className="grid grid-cols-1 items-stretch gap-gutter-lg md:grid-cols-2 lg:grid-cols-4">
            <article className="flex flex-col justify-between gap-gutter-sm rounded-md border border-outline-variant border-t-2 border-t-secondary bg-surface-container-lowest p-gutter-lg shadow-sm">
              <div className="flex flex-col gap-gutter-sm">
                <div className="flex h-10 w-10 items-center justify-center rounded bg-cyan-container text-on-cyan-container">
                  <Compass className="h-[22px] w-[22px]" aria-hidden="true" />
                </div>
                <h3 className="font-title text-title-md text-on-surface">
                  Multi-Source Discovery
                </h3>
                <p className="text-body-sm text-on-surface-variant">
                  Search across Semantic Scholar, OpenAlex, arXiv, and Crossref
                  with DOI, open-access, and citation filters.
                </p>
              </div>
              <Link
                href="/discover"
                className="inline-flex items-center gap-1 pt-2 font-label text-label-md text-secondary hover:underline"
              >
                <span>Explore Discovery</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </article>

            <article className="flex flex-col justify-between gap-gutter-sm rounded-md border border-outline-variant border-t-2 border-t-tertiary bg-surface-container-lowest p-gutter-lg shadow-sm">
              <div className="flex flex-col gap-gutter-sm">
                <div className="flex h-10 w-10 items-center justify-center rounded bg-tertiary-container text-on-tertiary-container">
                  <Sparkles className="h-[22px] w-[22px]" aria-hidden="true" />
                </div>
                <h3 className="font-title text-title-md text-on-surface">
                  Citation-Grounded RAG
                </h3>
                <p className="text-body-sm text-on-surface-variant">
                  Ask complex questions across PDFs and receive answers linked
                  directly to page numbers and retrieved passages.
                </p>
              </div>
              <Link
                href="/assistant"
                className="inline-flex items-center gap-1 pt-2 font-label text-label-md text-tertiary hover:underline"
              >
                <span>Try AI Assistant</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </article>

            <article className="flex flex-col justify-between gap-gutter-sm rounded-md border border-outline-variant border-t-2 border-t-vibrant-emerald bg-surface-container-lowest p-gutter-lg shadow-sm">
              <div className="flex flex-col gap-gutter-sm">
                <div className="flex h-10 w-10 items-center justify-center rounded bg-emerald-container text-on-emerald-container">
                  <GitCompareArrows className="h-[22px] w-[22px]" aria-hidden="true" />
                </div>
                <h3 className="font-title text-title-md text-on-surface">
                  Multi-Paper Comparison
                </h3>
                <p className="text-body-sm text-on-surface-variant">
                  Compare 2–4 papers side by side across methodologies,
                  datasets, models, findings, and contradictions.
                </p>
              </div>
              <Link
                href="/compare"
                className="inline-flex items-center gap-1 pt-2 font-label text-label-md text-on-emerald-container hover:underline"
              >
                <span>Compare Papers</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </article>

            <article className="flex flex-col justify-between gap-gutter-sm rounded-md border border-outline-variant border-t-2 border-t-vibrant-amber bg-surface-container-lowest p-gutter-lg shadow-sm">
              <div className="flex flex-col gap-gutter-sm">
                <div className="flex h-10 w-10 items-center justify-center rounded bg-amber-container text-on-amber-container">
                  <NotebookPen className="h-[22px] w-[22px]" aria-hidden="true" />
                </div>
                <h3 className="font-title text-title-md text-on-surface">
                  Notebook &amp; Gap Insights
                </h3>
                <p className="text-body-sm text-on-surface-variant">
                  Capture citation-linked notes and track emerging
                  methodologies, trends, and research gaps across collections.
                </p>
              </div>
              <Link
                href="/notebook"
                className="inline-flex items-center gap-1 pt-2 font-label text-label-md text-on-amber-container hover:underline"
              >
                <span>Open My Notebook</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </article>
          </div>
        </section>

        {/* How RAISE Works */}
        <section
          id="how-it-works"
          className="border-y border-outline-variant bg-surface-container-lowest px-gutter-lg py-section"
        >
          <div className="mx-auto max-w-7xl">
            <div className="mb-gutter-xl max-w-2xl">
              <h2 className="mb-gutter-sm font-headline text-headline-lg text-on-surface">
                How RAISE Works
              </h2>
              <p className="text-body-md text-on-surface-variant">
                From raw PDFs and academic queries to structured synthesis in
                three steps.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-gutter-lg md:grid-cols-3">
              <div className="flex flex-col gap-gutter-sm rounded-md border border-outline-variant bg-surface p-gutter-lg">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-mono-sm font-semibold text-secondary">
                    STEP 01 · DISCOVER &amp; INGEST
                  </span>
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-secondary-container text-on-secondary-container">
                    <Upload className="h-[18px] w-[18px]" aria-hidden="true" />
                  </span>
                </div>
                <h3 className="font-title text-title-md text-on-surface">
                  Search or Upload PDFs
                </h3>
                <p className="text-body-sm text-on-surface-variant">
                  Query four scholarly indexes simultaneously or upload local
                  PDFs into organized research collections.
                </p>
              </div>

              <div className="flex flex-col gap-gutter-sm rounded-md border border-outline-variant bg-surface p-gutter-lg">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-mono-sm font-semibold text-tertiary">
                    STEP 02 · RETRIEVE &amp; VERIFY
                  </span>
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-tertiary-container text-on-tertiary-container">
                    <FileCheck2 className="h-[18px] w-[18px]" aria-hidden="true" />
                  </span>
                </div>
                <h3 className="font-title text-title-md text-on-surface">
                  Inspect Grounded Evidence
                </h3>
                <p className="text-body-sm text-on-surface-variant">
                  RAISE indexes sections, tables, and page numbers so every AI
                  summary cites the exact passage it used.
                </p>
              </div>

              <div className="flex flex-col gap-gutter-sm rounded-md border border-outline-variant bg-surface p-gutter-lg">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-mono-sm font-semibold text-success">
                    STEP 03 · COMPARE &amp; SYNTHESIZE
                  </span>
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-container text-on-emerald-container">
                    <BookOpen className="h-[18px] w-[18px]" aria-hidden="true" />
                  </span>
                </div>
                <h3 className="font-title text-title-md text-on-surface">
                  Build Your Literature Review
                </h3>
                <p className="text-body-sm text-on-surface-variant">
                  Generate structured comparison matrices, save notes in My
                  Notebook, and export verified findings.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Benefits for Students & Researchers */}
        <section
          id="benefits"
          className="mx-auto flex max-w-7xl flex-col gap-gutter-xl px-gutter-lg py-section"
        >
          <div className="grid grid-cols-1 gap-gutter-xl lg:grid-cols-2">
            <div className="flex flex-col gap-gutter-md rounded-md border border-outline-variant bg-surface-container-lowest p-gutter-xl shadow-sm">
              <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-secondary-container px-2.5 py-1 font-label text-label-md text-on-secondary-container">
                For Graduate Students
              </span>
              <h3 className="font-headline text-headline-md text-on-surface">
                Master Complex Papers in Half the Time
              </h3>
              <ul className="flex flex-col gap-gutter-sm text-body-md text-on-surface-variant">
                <li className="flex items-start gap-2">
                  <CheckCircle2
                    className="mt-0.5 h-[18px] w-[18px] shrink-0 text-success"
                    aria-hidden="true"
                  />
                  <span>
                    Break down dense mathematical methodologies into
                    plain-language explanations.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2
                    className="mt-0.5 h-[18px] w-[18px] shrink-0 text-success"
                    aria-hidden="true"
                  />
                  <span>
                    Organize thesis reading lists into topic collections with
                    instant DOI citations.
                  </span>
                </li>
              </ul>
            </div>

            <div className="flex flex-col gap-gutter-md rounded-md border border-outline-variant bg-surface-container-lowest p-gutter-xl shadow-sm">
              <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-tertiary-container px-2.5 py-1 font-label text-label-md text-on-tertiary-container">
                For Principal Investigators &amp; Faculty
              </span>
              <h3 className="font-headline text-headline-md text-on-surface">
                Accelerate Grant &amp; Literature Synthesis
              </h3>
              <ul className="flex flex-col gap-gutter-sm text-body-md text-on-surface-variant">
                <li className="flex items-start gap-2">
                  <CheckCircle2
                    className="mt-0.5 h-[18px] w-[18px] shrink-0 text-success"
                    aria-hidden="true"
                  />
                  <span>
                    Compare up to four competing approaches side by side to
                    surface empirical contradictions.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2
                    className="mt-0.5 h-[18px] w-[18px] shrink-0 text-success"
                    aria-hidden="true"
                  />
                  <span>
                    Identify emerging research gaps and under-explored datasets
                    across your lab&apos;s domain.
                  </span>
                </li>
              </ul>
            </div>
          </div>

          {/* Final CTA Banner */}
          <div className="flex flex-col items-center justify-between gap-gutter-lg rounded-lg bg-primary p-gutter-xl text-on-primary shadow-md md:flex-row">
            <div className="flex flex-col gap-2 text-center md:text-left">
              <h2 className="font-headline text-headline-lg text-on-primary">
                Ready to transform your literature workflow?
              </h2>
              <p className="text-body-md text-primary-container">
                Join 48,000+ researchers using RAISE for citation-grounded
                discovery and synthesis.
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap items-center justify-center gap-gutter-sm">
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 rounded bg-surface-container-lowest px-gutter-lg py-2.5 font-label text-label-lg text-primary transition-colors duration-state-change hover:bg-primary-container"
              >
                <span>Launch Workspace</span>
                <ArrowRight className="h-[18px] w-[18px]" aria-hidden="true" />
              </Link>
              <Link
                href="/auth"
                className="inline-flex items-center gap-2 rounded border border-primary-container/40 px-gutter-lg py-2.5 font-label text-label-lg text-on-primary transition-colors duration-state-change hover:bg-surface-container-lowest/10"
              >
                <span>Sign In / Register</span>
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-outline-variant bg-surface-container-lowest px-gutter-lg py-gutter-xl">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-gutter-md md:flex-row">
          <div className="flex items-center gap-2">
            <RaiseLogo className="h-7 w-7 shrink-0 shadow-sm" />
            <span className="font-headline text-label-lg text-on-surface">
              RAISE
            </span>
            <span className="text-body-sm text-on-surface-variant">
              — Evidence-First Discovery.
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-gutter-lg text-body-sm text-on-surface-variant">
            <Link href="/discover" className="hover:text-on-surface">
              Discover Papers
            </Link>
            <Link href="/assistant" className="hover:text-on-surface">
              AI Assistant
            </Link>
            <Link href="/compare" className="hover:text-on-surface">
              Compare
            </Link>
            <Link href="/auth" className="hover:text-on-surface">
              Sign In
            </Link>
          </div>
          <p className="text-body-sm text-on-surface-variant">
            © 2026 RAISE Academic Systems
          </p>
        </div>
      </footer>
    </div>
  );
}
