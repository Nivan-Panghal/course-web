'use client'
import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Bricolage_Grotesque } from 'next/font/google'
import {
  MessageCircle, Send, ListChecks, LayoutDashboard, Award, Lock, Wallet,
  Video, ArrowRight, Play, ChevronDown, Smartphone, Settings2, Globe, Check,
} from 'lucide-react'
import Navbar from '@/components/Navbar'
import Logo from '@/components/Logo'
import { supabase, getSessionOrRefresh } from '@/lib/supabase'
import { resolveAccountType } from '@/lib/account'

// Headline typeface. Remove this import + the `display` const (and replace
// `display.className` with '') if you ever want to go back to the site font only.
const display = Bricolage_Grotesque({ subsets: ['latin'], display: 'swap' })

// Leave empty to show the "coming soon" placeholder.
const DEMO_VIDEO_URL: string = 'https://pub-8b17a7f714244d57bcdc9f5ce179caa5.r2.dev/demo/homepage-walkthrough.mp4'

const PAYE_BASE_RATE = 5
const PAYE_OVERFLOW_RATE = 6.5
const PAYE_STUDENT_THRESHOLD = 300

// ─── DATA ───
const trustPoints = [
  { icon: Smartphone, title: 'No app to install', desc: 'Lessons open straight from the chat.' },
  { icon: Settings2, title: 'No Meta setup', desc: 'We run the WhatsApp and Telegram bots.' },
  { icon: Wallet, title: 'Paid directly to you', desc: 'Through your own Razorpay, Stripe or Cashfree.' },
  { icon: Lock, title: 'Protected content', desc: 'Watermarked video and expiring links.' },
]

const steps = [
  { title: 'Upload your course', desc: 'Add videos, notes, quizzes and assignments from your dashboard.' },
  { title: 'Set your price', desc: 'Connect your payment account. Students pay you directly.' },
  { title: 'Share your link', desc: 'Students pay on your course page and are enrolled the moment it clears.' },
  { title: 'Lessons arrive in chat', desc: 'Each lesson lands in WhatsApp or Telegram. Mark it done to unlock the quiz, notes and next lesson.' },
]

const studentView = [
  { src: '/showcase/whatsappChat.png', alt: 'WhatsApp chat in the Kurso bot', caption: 'WhatsApp' },
  { src: '/showcase/telegramChat.png', alt: 'Telegram chat in the Kurso bot', caption: 'Telegram' },
  { src: '/showcase/videoLesson.png', alt: 'Video lesson preview and AI chatbot', caption: 'Video lesson' },
  { src: '/showcase/webLesson.png', alt: 'Lesson delivered via web player', caption: 'Web player' },
]

const embedShowcaseImages = [
  { src: '/showcase/createCourse.png', alt: 'Create a course' },
  { src: '/showcase/createLesson.png', alt: 'How to create a lesson' },
  { src: '/showcase/addLesson.png', alt: 'Course details and lesson upload screen' },
  { src: '/showcase/embedCode.png', alt: 'Checkout popup on a creator-branded landing page' },
]

const embedSteps = [
  { title: 'Swap in the checkout code', desc: 'Replace your enrollment button with our snippet. A few lines, no rebuild.' },
  { title: 'Upload lessons and pricing', desc: 'Add your videos, notes and assignments on your Kurso dashboard.' },
  { title: 'Pick WhatsApp, Telegram or both', desc: 'Your landing page stays exactly as you built it.' },
]

const builderSteps = [
  { title: 'Pick your sections', desc: 'Curriculum, testimonials, FAQs, pricing. Turn on only what you need.' },
  { title: 'Add your content', desc: 'Fill in the description, outcomes, testimonials and FAQs you already have.' },
  { title: 'Watch it take shape', desc: 'The page updates as you type. No separate preview step.' },
]

const faqs = [
  {
    q: 'Do my students need to download an app?',
    a: 'No. Lessons arrive in WhatsApp or Telegram. Tapping a lesson link opens a secure web page for that lesson, with nothing to install or log into.',
  },
  {
    q: 'Do I need a WhatsApp Business account?',
    a: "No. Kurso runs the WhatsApp and Telegram bots for you. You don't need a Meta developer account or any messaging API keys. Pick a platform in your course settings and delivery is live.",
  },
  {
    q: 'Do you hold my money?',
    a: 'No. You connect your own Razorpay, Stripe or Cashfree account with your API keys. Payments go straight to you. We only verify each transaction and unlock the course once it clears.',
  },
  {
    q: 'Do I need to pay anything to get started?',
    a: 'No. There is no monthly plan and no setup fee. Build your course, upload lessons and test the full experience for free. Kurso only takes a share of what students pay you once you start earning.',
  },
  {
    q: 'How does Pay As You Earn work?',
    a: `Each month we add up what students paid you for courses and workshops and invoice ${PAYE_BASE_RATE}% of it (${PAYE_OVERFLOW_RATE}% beyond ${PAYE_STUDENT_THRESHOLD} paid students, counted separately for courses and workshops). Ebooks are 4% in months you collect ₹500 or more. You pay with a single one-time payment, not an auto-debit. If you earned nothing there is no commission, and after a slow month you can ask to waive it from your dashboard.`,
  },
  {
    q: 'I already have a landing page or domain. Do I need to switch?',
    a: "No. Keep both. Swap your checkout button for our code block and upload your lessons on the Kurso dashboard. If you'd rather host on Kurso, your page is live on a Kurso link with no domain to buy.",
  },
  {
    q: 'How is my content protected from piracy?',
    a: "Every video and PDF is watermarked, and lesson links expire after a short window. Even if a link is shared once, it won't stay usable.",
  },
  {
    q: 'How are WhatsApp messages charged?',
    a: "Meta charges a small fee for each WhatsApp message it delivers. We pass on that exact cost on your monthly invoice, at Meta's rate with no markup, separate from commission. Telegram and email are free. Your billing page shows every rate and what you have used.",
  },
  {
    q: "What if a student doesn't have Telegram?",
    a: "They'd need to install it to get lessons there. That's why most creators also turn on WhatsApp, which almost every student already has. Email always works for confirmations and updates.",
  },
]

// Scoped styles (no globals.css changes needed).
const css = `
.kh{--o:var(--kurso-primary,#f79514);--o-l:var(--kurso-primary-light,#fbb040)}
.kh-o-text{color:var(--o)}
.kh-o-bg{background:var(--o)}
.kh-o-border{border-color:var(--o)}
.kh a:focus-visible,.kh button:focus-visible{outline:2px solid var(--o-l);outline-offset:3px;border-radius:8px}
.kh-pop{opacity:0;animation:khPop .55s cubic-bezier(.2,.8,.2,1) forwards}
@keyframes khPop{from{opacity:0;transform:translateY(10px) scale(.98)}to{opacity:1;transform:none}}
.kh-scroll{scrollbar-width:none}
.kh-scroll::-webkit-scrollbar{display:none}
@media (prefers-reduced-motion:reduce){.kh-pop{animation:none;opacity:1}}
`

// ─── SMALL COMPONENTS ───
function Heading({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <h2 className={`${display.className} font-semibold tracking-tight leading-[1.08] text-3xl sm:text-4xl lg:text-5xl ${className}`}>
      {children}
    </h2>
  )
}

function Screenshot({ src, alt, naturalOnMobile = false }: { src: string; alt: string; naturalOnMobile?: boolean }) {
  return (
    <div className={`aspect-[4/3] overflow-hidden rounded-xl border border-white/10 bg-zinc-900 flex items-center justify-center ${naturalOnMobile ? 'max-md:aspect-auto max-md:border-0 max-md:bg-transparent' : ''}`}>
      {src ? (
        <img src={src} alt={alt} loading="lazy" className={`w-full h-full object-cover ${naturalOnMobile ? 'max-md:h-auto max-md:object-contain' : ''}`} />
      ) : (
        <span className="text-zinc-500 text-xs px-3 text-center">{alt}</span>
      )}
    </div>
  )
}

function Dot() {
  return <span className="kh-o-bg inline-block w-2 h-2 rounded-full" />
}

function PhoneChat() {
  return (
    <div className="relative mx-auto w-[min(300px,82vw)]">
      {/* single warm glow behind the phone */}
      <div
        className="absolute -inset-10 -z-10 pointer-events-none"
        style={{ background: 'radial-gradient(closest-side, rgba(247,149,20,0.22), transparent)' }}
      />
      <div className="rounded-[2.6rem] border border-white/15 bg-gradient-to-b from-zinc-700/50 to-zinc-900 p-[9px] shadow-[0_40px_100px_-30px_rgba(0,0,0,0.9)]">
        <div className="flex h-[500px] flex-col overflow-hidden rounded-[2.1rem] bg-[#0b141a]">
          {/* header */}
          <div className="flex items-center gap-3 bg-[#1f2c34] px-4 pb-3 pt-6">
            <div className="kh-o-bg flex h-9 w-9 items-center justify-center rounded-full text-sm font-bold text-black">K</div>
            <div className="leading-tight">
              <div className="text-[13px] font-medium text-white">Photography Basics</div>
              <div className="text-[11px] text-zinc-400">Kurso bot</div>
            </div>
          </div>

          {/* messages */}
          <div className="flex flex-1 flex-col gap-3 p-3">
            <div className="kh-pop max-w-[88%] self-start rounded-xl rounded-tl-sm bg-[#202c33] p-1.5" style={{ animationDelay: '0.6s' }}>
              <div className="relative aspect-video overflow-hidden rounded-lg bg-gradient-to-br from-zinc-700 to-zinc-950">
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="kh-o-bg flex h-10 w-10 items-center justify-center rounded-full">
                    <Play className="h-4 w-4 fill-black text-black" />
                  </span>
                </div>
                <span className="absolute bottom-1.5 right-2 -rotate-3 text-[9px] text-white/50">student@email.com</span>
              </div>
              <div className="px-2 pt-2">
                <p className="text-[13px] font-medium text-white">Lesson 4 is ready</p>
                <p className="text-[12px] text-zinc-400">Colour grading basics</p>
              </div>
              <div className="mt-2 border-t border-white/10 py-2 text-center text-[13px] font-medium text-sky-400">Open lesson</div>
            </div>

            <div className="kh-pop flex items-center gap-1 self-end rounded-xl rounded-tr-sm bg-[#0f4d41] px-3 py-2 text-[13px] text-white" style={{ animationDelay: '1.9s' }}>
              Done <Check className="h-3.5 w-3.5 text-sky-300" />
            </div>

            <div className="kh-pop max-w-[88%] self-start rounded-xl rounded-tl-sm bg-[#202c33] px-3 py-2 text-[13px] leading-snug text-white" style={{ animationDelay: '3s' }}>
              Quiz and notes are unlocked. Lesson 5 comes next.
            </div>
          </div>

          <div className="m-3 mt-0 rounded-full bg-[#1f2c34] px-4 py-2 text-[12px] text-zinc-500">Message</div>
        </div>
      </div>

      {/* floating proof chips */}
      <div
        className="kh-pop absolute -left-8 top-28 hidden items-center gap-2 rounded-xl border border-white/10 bg-zinc-900/90 px-3 py-2 text-xs text-white shadow-xl backdrop-blur sm:flex"
        style={{ animationDelay: '3.8s' }}
      >
        <span className="kh-o-bg flex h-5 w-5 items-center justify-center rounded-full"><Check className="h-3 w-3 text-black" /></span>
        Payment verified
      </div>
      <div
        className="kh-pop absolute -right-8 bottom-24 hidden items-center gap-2 rounded-xl border border-white/10 bg-zinc-900/90 px-3 py-2 text-xs text-white shadow-xl backdrop-blur sm:flex"
        style={{ animationDelay: '4.4s' }}
      >
        <Award className="kh-o-text h-4 w-4" />
        Certificate sent
      </div>
    </div>
  )
}

function FAQItem({ q, a, isOpen, onToggle }: { q: string; a: string; isOpen: boolean; onToggle: () => void }) {
  return (
    <div className="border-b border-white/10">
      <button
        onClick={onToggle}
        aria-expanded={isOpen}
        className="flex w-full items-center justify-between gap-4 py-5 text-left"
      >
        <span className="font-medium text-white">{q}</span>
        <ChevronDown className={`kh-o-text h-5 w-5 flex-shrink-0 transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`} />
      </button>
      <div className={`grid transition-[grid-template-rows] duration-300 ${isOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}>
        <div className="overflow-hidden">
          <p className="pb-5 pr-8 text-sm leading-relaxed text-zinc-400">{a}</p>
        </div>
      </div>
    </div>
  )
}

function NumberedSteps({ items }: { items: { title: string; desc: string }[] }) {
  return (
    <ol className="flex flex-col gap-6">
      {items.map((s, i) => (
        <li key={i} className="flex gap-4">
          <span className="kh-o-border flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full border text-sm font-semibold text-white">
            {i + 1}
          </span>
          <div className="pt-0.5">
            <h4 className="font-medium text-white">{s.title}</h4>
            <p className="mt-1 text-sm leading-relaxed text-zinc-400">{s.desc}</p>
          </div>
        </li>
      ))}
    </ol>
  )
}

// ─── PAGE ───
export default function HomePage() {
  const router = useRouter()
  const [user, setUser] = useState<any>(null)
  const [openFaq, setOpenFaq] = useState<number | null>(0)
  const [tab, setTab] = useState<'embed' | 'builder'>('embed')

  useEffect(() => {
    async function checkUser(sessionUser: any | null) {
      setUser(sessionUser ?? null)
      if (sessionUser) {
        const accountType = await resolveAccountType(sessionUser)
        if (accountType === 'student') {
          router.replace('/my-courses')
        }
      }
    }

    getSessionOrRefresh().then(({ session }) => {
      checkUser(session?.user ?? null)
    })
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, session) => {
      checkUser(session?.user ?? null)
    })
    return () => subscription.unsubscribe()
  }, [router])

  const ctaHref = user ? '/dashboard' : '/login?role=creator'
  const ctaLabel = user ? 'Go to Dashboard' : 'Start Free'

  return (
    <div className="kh min-h-screen overflow-x-hidden bg-black text-white">
      <style>{css}</style>
      <Navbar />

      {/* ── HERO ── */}
      <section className="relative px-5 pb-20 pt-28 sm:px-6 sm:pb-28 sm:pt-36">
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage: 'radial-gradient(rgba(255,255,255,0.09) 1px, transparent 1px)',
            backgroundSize: '26px 26px',
            WebkitMaskImage: 'radial-gradient(ellipse at 75% 40%, #000 10%, transparent 65%)',
            maskImage: 'radial-gradient(ellipse at 75% 40%, #000 10%, transparent 65%)',
          }}
        />
        <div className="relative mx-auto grid max-w-6xl items-center gap-16 lg:grid-cols-[1.1fr_0.9fr] lg:gap-10">
          <div className="text-center lg:text-left">
            <h1 className={`${display.className} text-[2.4rem] font-semibold leading-[1.05] tracking-tight sm:text-5xl lg:text-[3.7rem]`}>
              Deliver your course on WhatsApp and Telegram.
              <span className="mt-2 block text-zinc-500">Protected from piracy.</span>
            </h1>

            <p className="mx-auto mt-6 max-w-xl text-lg leading-relaxed text-zinc-300 lg:mx-0">
              Every lesson, quiz, assignment and certificate arrives in the chat your students already check. No app to install.
            </p>

            <div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row lg:justify-start">
              <Link
                href={ctaHref}
                className="kh-o-bg group inline-flex items-center justify-center gap-2 rounded-xl px-8 py-4 text-base font-semibold text-black transition-opacity hover:opacity-90"
              >
                {ctaLabel}
                <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
              </Link>
              <a
                href="#demo"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 px-8 py-4 text-base font-semibold text-white transition-colors hover:bg-white/5"
              >
                <Play className="kh-o-text h-4 w-4" />
                Watch demo
              </a>
            </div>

            <ul className="mt-8 flex flex-col items-center gap-x-6 gap-y-2 text-sm text-zinc-400 sm:flex-row sm:flex-wrap sm:justify-center lg:justify-start">
              {['Free to build and test', 'No card required', 'Payments go straight to you'].map((t) => (
                <li key={t} className="flex items-center gap-2">
                  <Check className="kh-o-text h-4 w-4" />
                  {t}
                </li>
              ))}
            </ul>
          </div>

          <PhoneChat />
        </div>
      </section>

      {/* ── TRUST STRIP ── */}
      <section className="border-y border-white/10 bg-white/[0.02] px-5 sm:px-6">
        <div className="mx-auto grid max-w-6xl grid-cols-1 divide-y divide-white/10 sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
          {trustPoints.map((p, i) => (
            <div key={i} className={`flex items-start gap-4 py-6 sm:pr-6 lg:px-6 ${i === 0 ? 'lg:pl-0' : ''}`}>
              <p.icon className="kh-o-text mt-0.5 h-5 w-5 flex-shrink-0" />
              <div>
                <div className="font-medium text-white">{p.title}</div>
                <div className="mt-0.5 text-sm text-zinc-400">{p.desc}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ── DEMO ── */}
      <section id="demo" className="px-5 py-20 sm:px-6 sm:py-28">
        <div className="mx-auto max-w-5xl">
          <div className="mb-10 text-center">
            <Heading>See a lesson go from your dashboard to a student&apos;s chat</Heading>
          </div>
          <div className="rounded-2xl border border-white/10 bg-zinc-950 p-1.5 shadow-[0_30px_120px_-40px_rgba(247,149,20,0.4)] sm:p-2">
            <div className="overflow-hidden rounded-xl">
              {DEMO_VIDEO_URL ? (
                DEMO_VIDEO_URL.endsWith('.mp4') ? (
                  <video
                    src={DEMO_VIDEO_URL}
                    poster="/demo-poster.png"
                    controls
                    playsInline
                    preload="metadata"
                    className="aspect-video w-full bg-black"
                  />
                ) : (
                  <div className="relative w-full" style={{ paddingTop: '56.25%' }}>
                    <iframe
                      src={DEMO_VIDEO_URL}
                      className="absolute inset-0 h-full w-full"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  </div>
                )
              ) : (
                <div className="flex aspect-video flex-col items-center justify-center gap-4 bg-white/[0.02]">
                  <span className="kh-o-bg flex h-14 w-14 items-center justify-center rounded-full">
                    <Play className="h-6 w-6 fill-black text-black" />
                  </span>
                  <p className="text-sm text-zinc-400">Demo video coming soon</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ── FEATURES (bento) ── */}
      <section id="features" className="px-5 py-20 sm:px-6 sm:py-28">
        <div className="mx-auto max-w-6xl">
          <div className="mb-12 max-w-2xl">
            <Heading>Everything a course needs, built for the phone in your student&apos;s hand.</Heading>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {/* A — delivery */}
            <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-[rgba(247,149,20,0.14)] to-white/[0.02] p-7 sm:col-span-2">
              <div className="mb-5 flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/40 px-3 py-1.5 text-sm text-white">
                  <MessageCircle className="kh-o-text h-4 w-4" /> WhatsApp
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/40 px-3 py-1.5 text-sm text-white">
                  <Send className="kh-o-text h-4 w-4" /> Telegram
                </span>
              </div>
              <h3 className={`${display.className} text-2xl font-semibold sm:text-3xl`}>Lessons delivered in chat</h3>
              <p className="mt-3 max-w-lg leading-relaxed text-zinc-300">
                Students enroll from a link and get each lesson in WhatsApp or Telegram. Use one platform or both. Telegram and email delivery are free.
              </p>
            </div>

            {/* B */}
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
              <ListChecks className="kh-o-text mb-4 h-6 w-6" />
              <h3 className="text-lg font-semibold">Quizzes, notes and assignments</h3>
              <p className="mt-2 text-sm leading-relaxed text-zinc-400">They unlock automatically when a student marks a lesson done.</p>
            </div>

            {/* C */}
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
              <Award className="kh-o-text mb-4 h-6 w-6" />
              <h3 className="text-lg font-semibold">Automatic certificates</h3>
              <p className="mt-2 text-sm leading-relaxed text-zinc-400">Generated and sent the moment a student finishes your course.</p>
            </div>

            {/* D */}
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
              <Video className="kh-o-text mb-4 h-6 w-6" />
              <h3 className="text-lg font-semibold">Live classes, shared for you</h3>
              <p className="mt-2 text-sm leading-relaxed text-zinc-400">Paste a Zoom or Google Meet link and we send it to every enrolled student.</p>
            </div>

            {/* E */}
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
              <LayoutDashboard className="kh-o-text mb-4 h-6 w-6" />
              <h3 className="text-lg font-semibold">A dashboard that stays simple</h3>
              <p className="mt-2 text-sm leading-relaxed text-zinc-400">Upload your course, set a price, and see who is enrolled and how far they have got.</p>
            </div>

            {/* F — payments */}
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
              <Wallet className="kh-o-text mb-4 h-6 w-6" />
              <h3 className="text-lg font-semibold">Payments go straight to you</h3>
              <p className="mt-2 text-sm leading-relaxed text-zinc-400">
                We only verify each payment and unlock access. We never hold your money.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                {['Razorpay', 'Stripe', 'Cashfree'].map((n) => (
                  <span key={n} className="rounded-md border border-white/10 bg-black/40 px-2.5 py-1 text-xs text-zinc-300">{n}</span>
                ))}
              </div>
            </div>

            {/* G — protection */}
            <div className="grid items-center gap-6 rounded-3xl border border-white/10 bg-white/[0.03] p-7 sm:col-span-2 md:grid-cols-[1fr_0.8fr]">
              <div>
                <Lock className="kh-o-text mb-4 h-6 w-6" />
                <h3 className={`${display.className} text-2xl font-semibold`}>Watermarked video, expiring links</h3>
                <p className="mt-3 leading-relaxed text-zinc-400">
                  Every video and PDF carries the student&apos;s email, and lesson links expire quickly. A shared link goes dead before it can become a pirated copy.
                </p>
              </div>
              <div className="relative aspect-video overflow-hidden rounded-xl border border-white/10 bg-gradient-to-br from-zinc-800 to-zinc-950">
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="kh-o-bg flex h-11 w-11 items-center justify-center rounded-full">
                    <Play className="h-4 w-4 fill-black text-black" />
                  </span>
                </div>
                <span className="absolute left-4 top-3 -rotate-6 text-[11px] text-white/25">student@email.com</span>
                <span className="absolute right-4 top-1/2 -rotate-6 text-[11px] text-white/25">student@email.com</span>
                <span className="absolute bottom-3 left-8 -rotate-6 text-[11px] text-white/25">student@email.com</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── HOW IT WORKS ── */}
      <section id="how-it-works" className="border-t border-white/10 px-5 py-20 sm:px-6 sm:py-28">
        <div className="mx-auto max-w-6xl">
          <div className="mb-14 max-w-2xl">
            <Heading>Live in four steps. No technical setup.</Heading>
          </div>

          <ol className="grid gap-10 md:grid-cols-4 md:gap-8">
            {steps.map((s, i) => (
              <li
                key={i}
                className="relative border-l border-white/15 pl-7 md:border-l-0 md:border-t md:pl-0 md:pt-7"
              >
                <span className="kh-o-bg absolute -left-[5px] top-1.5 h-2.5 w-2.5 rounded-full md:-top-[5px] md:left-0" />
                <div className="kh-o-text text-sm font-semibold">Step {i + 1}</div>
                <h3 className="mt-2 text-lg font-semibold">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-zinc-400">{s.desc}</p>
              </li>
            ))}
          </ol>

          <div className="mt-20">
            <h3 className={`${display.className} mb-6 text-xl font-semibold sm:text-2xl`}>What your students see</h3>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-4">
              {studentView.map((img, i) => (
                <figure key={i}>
                  <Screenshot src={img.src} alt={img.alt} naturalOnMobile />
                  <figcaption className="mt-2 text-sm text-zinc-500">{img.caption}</figcaption>
                </figure>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── START YOUR WAY ── */}
      <section id="embed" className="border-t border-white/10 px-5 py-20 sm:px-6 sm:py-28">
        <div className="mx-auto max-w-6xl">
          <div className="mb-10 text-center">
            <Heading>Start with the page you have, or build one here.</Heading>
          </div>

          <div role="tablist" aria-label="Choose how you start" className="mx-auto mb-14 grid max-w-sm grid-cols-2 rounded-full border border-white/10 bg-white/[0.04] p-1">
            {([
              { id: 'embed', label: 'Have a landing page' },
              { id: 'builder', label: 'Starting fresh' },
            ] as const).map((t) => (
              <button
                key={t.id}
                role="tab"
                aria-selected={tab === t.id}
                onClick={() => setTab(t.id)}
                className={`rounded-full px-3 py-2.5 text-sm font-medium transition-colors ${
                  tab === t.id ? 'kh-o-bg text-black' : 'text-zinc-400 hover:text-white'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {tab === 'embed' ? (
            <div role="tabpanel" className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
              <div>
                <h3 className={`${display.className} text-2xl font-semibold sm:text-3xl`}>Keep your page. Swap in our checkout.</h3>
                <p className="mb-8 mt-3 leading-relaxed text-zinc-400">
                  Your design and your domain stay exactly as they are. Only the enrollment button changes.
                </p>
                <NumberedSteps items={embedSteps} />
              </div>
              <div className="grid grid-cols-2 gap-3 sm:gap-4">
                {embedShowcaseImages.map((img, i) => (
                  <Screenshot key={i} src={img.src} alt={img.alt} />
                ))}
              </div>
            </div>
          ) : (
            <div role="tabpanel" className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
              <div>
                <h3 className={`${display.className} text-2xl font-semibold sm:text-3xl`}>Pick sections. Add content. Publish.</h3>
                <p className="mb-8 mt-3 leading-relaxed text-zinc-400">
                  No design tool and no long settings menu. Your page is live on a Kurso link right away.
                </p>
                <NumberedSteps items={builderSteps} />
                <div className="mt-8 flex items-start gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-4">
                  <Globe className="kh-o-text mt-0.5 h-5 w-5 flex-shrink-0" />
                  <p className="text-sm leading-relaxed text-zinc-400">
                    No domain to buy or configure. Add your own later if you want one.
                  </p>
                </div>
              </div>

              <div className="relative mx-auto w-full max-w-md">
                <div className="rounded-2xl border border-white/10 bg-zinc-950 p-5 shadow-[0_30px_100px_-40px_rgba(247,149,20,0.4)]">
                  <div className="mb-4 flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                    <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                    <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                    <span className="ml-2 text-xs text-zinc-500">Live preview</span>
                  </div>
                  <div className="overflow-hidden rounded-xl border border-white/10 bg-white/[0.03]">
                    <div className="kh-o-bg flex h-24 items-center justify-center">
                      <span className="text-sm font-semibold text-black">Your Course Name</span>
                    </div>
                    <div className="flex flex-col gap-2 p-4">
                      {['Course description', 'What students will learn', 'Testimonials', 'FAQs'].map((row) => (
                        <div key={row} className="flex items-center gap-2.5 rounded-lg bg-white/[0.04] px-3 py-2">
                          <Check className="kh-o-text h-3.5 w-3.5 flex-shrink-0" />
                          <span className="text-xs text-zinc-200">{row}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
                <div className="absolute -bottom-4 right-3 rounded-xl border border-white/10 bg-zinc-900/95 px-4 py-2.5 text-xs text-white shadow-xl backdrop-blur sm:-right-4">
                  Updates as you type
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* ── PRICING (light) ── */}
      <section id="pricing" className="bg-[#f5f2ec] px-5 py-20 text-neutral-900 sm:px-6 sm:py-28">
        <div className="mx-auto grid max-w-6xl gap-12 lg:grid-cols-[1fr_1.05fr] lg:gap-20">
          <div>
            <div className="flex items-end gap-3">
              <span className={`${display.className} text-8xl font-semibold leading-none tracking-tight sm:text-9xl`}>
                {PAYE_BASE_RATE}%
              </span>
              <span className="pb-3 text-sm text-neutral-600 sm:pb-5 sm:text-base">of what you earn</span>
            </div>
            <h2 className={`${display.className} mt-8 text-3xl font-semibold leading-[1.1] tracking-tight sm:text-4xl`}>
              Free to start. We only get paid when you do.
            </h2>

            <ul className="mt-8 flex flex-col gap-4">
              {[
                { t: '₹0 upfront', d: 'No monthly plan and no setup fee. Build and test everything for free.' },
                { t: 'Billed on what you earned', d: 'One invoice a month, on what students paid you after coupons and refunds.' },
                { t: 'Slow months are covered', d: 'Nothing to pay when there are no sales, and you can ask to waive the commission from your dashboard.' },
              ].map((item) => (
                <li key={item.t} className="flex gap-3">
                  <span className="kh-o-bg mt-0.5 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full">
                    <Check className="h-3 w-3 text-black" />
                  </span>
                  <p className="text-sm leading-relaxed text-neutral-600">
                    <span className="font-semibold text-neutral-900">{item.t}.</span> {item.d}
                  </p>
                </li>
              ))}
            </ul>
          </div>

          <div className="self-center">
            <div className="rounded-3xl border border-neutral-200 bg-white p-6 shadow-[0_20px_60px_-30px_rgba(0,0,0,0.25)] sm:p-8">
              {[
                { l: `Courses and workshops, up to ${PAYE_STUDENT_THRESHOLD} paid students`, v: `${PAYE_BASE_RATE}%` },
                { l: `Beyond ${PAYE_STUDENT_THRESHOLD} paid students`, v: `${PAYE_OVERFLOW_RATE}%` },
                { l: 'Ebooks, in months you collect ₹500 or more', v: '4%' },
                { l: 'Telegram and email delivery', v: 'Free' },
              ].map((r, i, arr) => (
                <div
                  key={r.l}
                  className={`flex items-baseline justify-between gap-6 py-4 ${i < arr.length - 1 ? 'border-b border-neutral-200' : ''}`}
                >
                  <span className="text-sm text-neutral-700 sm:text-base">{r.l}</span>
                  <span className={`${display.className} text-2xl font-semibold`}>{r.v}</span>
                </div>
              ))}
            </div>

            <p className="mt-5 text-sm leading-relaxed text-neutral-600">
              <span className="font-semibold text-neutral-900">WhatsApp messages are billed separately.</span>{' '}
              Meta charges for each message and we pass that cost on at Meta&apos;s rate, with no markup.{' '}
              <a
                href="https://developers.facebook.com/docs/whatsapp/pricing"
                target="_blank"
                rel="noopener noreferrer"
                className="underline underline-offset-2"
              >
                See Meta&apos;s pricing
              </a>
            </p>

            <Link
              href="/login"
              className="group mt-7 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-neutral-900 px-8 py-4 text-base font-semibold text-white transition-opacity hover:opacity-90 sm:w-auto"
            >
              Get Started Free
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </div>
        </div>
      </section>

      {/* ── FAQ ── */}
      <section id="faq" className="px-5 py-20 sm:px-6 sm:py-28">
        <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20">
          <div className="lg:sticky lg:top-28 lg:self-start">
            <Heading>Questions creators ask</Heading>
            <p className="mt-4 text-zinc-400">
              Something else on your mind?{' '}
              <Link href="/contact" className="kh-o-text underline underline-offset-4">Get in touch</Link>.
            </p>
          </div>
          <div className="border-t border-white/10">
            {faqs.map((f, i) => (
              <FAQItem
                key={i}
                q={f.q}
                a={f.a}
                isOpen={openFaq === i}
                onToggle={() => setOpenFaq(openFaq === i ? null : i)}
              />
            ))}
          </div>
        </div>
      </section>

      {/* ── FINAL CTA ── */}
      <section className="px-5 pb-20 sm:px-6 sm:pb-28">
        <div className="kh-o-bg mx-auto max-w-6xl rounded-3xl px-6 py-14 text-center text-black sm:px-12 sm:py-20">
          <h2 className={`${display.className} mx-auto max-w-2xl text-3xl font-semibold leading-[1.08] tracking-tight sm:text-5xl`}>
            Put your course where your students already are.
          </h2>
          <p className="mx-auto mt-4 max-w-md text-base text-black/70 sm:text-lg">
            Build and test it free. Pay only when you earn.
          </p>
          <Link
            href={ctaHref}
            className="group mt-8 inline-flex items-center justify-center gap-2 rounded-xl bg-black px-9 py-4 text-base font-semibold text-white transition-opacity hover:opacity-90"
          >
            {ctaLabel}
            <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
          </Link>
        </div>
      </section>

      {/* ── FOOTER ── */}
      <footer className="border-t border-white/10 px-5 py-10 sm:px-6">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-6 md:flex-row">
          <div className="flex items-center gap-4">
            <Link href="/" aria-label="Kurso home" className="-my-6 block">
              <Logo className="h-20 w-20" />
            </Link>
            <p className="text-sm text-zinc-500">© 2026 Kurso. Built for Indian creators.</p>
          </div>
          <nav className="flex flex-wrap justify-center gap-x-6 gap-y-2">
            <Link href="/feedback" className="text-sm text-zinc-500 transition-colors hover:text-zinc-300">Feedback</Link>
            <Link href="/privacy" className="text-sm text-zinc-500 transition-colors hover:text-zinc-300">Privacy</Link>
            <Link href="/terms" className="text-sm text-zinc-500 transition-colors hover:text-zinc-300">Terms</Link>
            <Link href="/refund-policy" className="text-sm text-zinc-500 transition-colors hover:text-zinc-300">Refund Policy</Link>
            <Link href="/contact" className="text-sm text-zinc-500 transition-colors hover:text-zinc-300">Contact</Link>
          </nav>
        </div>
      </footer>
    </div>
  )
}