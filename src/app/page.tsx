import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ThemeToggle } from '@/components/layout/ThemeToggle';
import { GhostlyLogo } from '@/components/layout/GhostlyLogo';
import {
  ArrowRight,
  Lock,
  Zap,
  SmilePlus,
  Search,
  CheckCheck,
  ShieldCheck,
  Sparkles,
  Reply,
  LogIn,
  UserPlus,
  MessageSquare,
} from 'lucide-react';

export default function HomePage() {
  return (
    <div className="relative min-h-dvh flex flex-col bg-background text-foreground overflow-x-hidden">
      {/* Subtle architectural background */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10">
        <div className="absolute inset-0 ambient-grid opacity-70" />
        <div className="absolute -top-40 left-1/2 -translate-x-1/2 w-[780px] h-[420px] rounded-full bg-indigo-500/15 dark:bg-indigo-500/20 blur-[120px]" />
        <div className="absolute top-[38%] -right-40 w-[420px] h-[420px] rounded-full bg-violet-500/10 blur-[120px]" />
      </div>

      {/* Navbar */}
      <header className="sticky top-0 z-30 border-b border-border/50 bg-background/75 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5 group">
            <GhostlyLogo size="md" className="group-hover:scale-105 transition-transform" />
            <span className="font-headline font-bold text-xl tracking-tight">Ghostly</span>
          </Link>

          <nav className="flex items-center gap-2 sm:gap-2.5">
            <ThemeToggle />
            <Button variant="outline" size="sm" asChild className="rounded-full px-3.5 border-border/80 bg-card/70 hover:bg-secondary">
              <Link href="/login">
                <LogIn className="mr-1.5 h-3.5 w-3.5" />
                Login
              </Link>
            </Button>
            <Button size="sm" asChild className="bg-brand-gradient text-white hover:opacity-95 shadow-sm rounded-full px-4">
              <Link href="/signup">
                <UserPlus className="mr-1.5 h-3.5 w-3.5" />
                Register
              </Link>
            </Button>
          </nav>
        </div>
      </header>

      {/* Hero */}
      <main className="flex-1">
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-16 sm:pt-24 pb-20">
          <div className="grid lg:grid-cols-12 gap-12 lg:gap-10 items-center">
            <div className="lg:col-span-6 text-center lg:text-left animate-fadeIn">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-secondary/80 border border-border/80 text-xs font-medium text-muted-foreground mb-6">
                <Sparkles className="h-3.5 w-3.5 text-primary" />
                No email. No phone number. Just a username.
              </div>

              <h1 className="font-headline text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight leading-[1.06] mb-5">
                Private messaging,{' '}
                <span className="text-gradient-brand">effortlessly modern.</span>
              </h1>

              <p className="text-base sm:text-lg text-muted-foreground leading-relaxed max-w-xl mx-auto lg:mx-0 mb-8">
                Ghostly strips away the clutter of legacy chat apps. Create a handle in seconds,
                find anyone instantly with <kbd className="px-1.5 py-0.5 text-xs bg-muted border border-border rounded font-code">⌘K</kbd>, and enjoy real-time messaging with reactions, replies, and full privacy control.
              </p>

              <div className="flex flex-col sm:flex-row gap-3 justify-center lg:justify-start">
                <Button
                  size="lg"
                  asChild
                  className="bg-brand-gradient text-white hover:opacity-95 rounded-full px-7 h-12 text-[15px] font-semibold shadow-glow"
                >
                  <Link href="/signup">
                    <UserPlus className="mr-2 h-4 w-4" />
                    Register
                  </Link>
                </Button>
                <Button
                  size="lg"
                  variant="outline"
                  asChild
                  className="rounded-full px-7 h-12 text-[15px] font-semibold bg-card/80 backdrop-blur-sm border-border/90 hover:bg-secondary/90"
                >
                  <Link href="/login">
                    <LogIn className="mr-2 h-4 w-4" />
                    Login
                  </Link>
                </Button>
              </div>
              <p className="mt-3 text-xs text-muted-foreground">
                New to Ghostly? Click <span className="text-foreground font-medium">Register</span> to pick a unique username. Already registered? Click <span className="text-foreground font-medium">Login</span>.
              </p>

              <div className="mt-8 flex flex-wrap items-center justify-center lg:justify-start gap-x-6 gap-y-2 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
                  Zero personal info required
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Zap className="h-3.5 w-3.5 text-primary" />
                  Real-time sync
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Lock className="h-3.5 w-3.5 text-violet-500" />
                  One-tap block controls
                </span>
              </div>
            </div>

            {/* Interactive-style App Preview */}
            <div className="lg:col-span-6 animate-fadeIn">
              <div className="relative mx-auto max-w-md lg:max-w-none">
                <div className="absolute -inset-1 rounded-3xl bg-gradient-to-br from-indigo-500/25 via-violet-500/15 to-transparent blur-2xl opacity-80" />
                <div className="relative rounded-2xl border border-border/80 bg-card/90 backdrop-blur-2xl shadow-2xl overflow-hidden">
                  {/* Mock window header */}
                  <div className="flex items-center justify-between px-4 py-3 border-b border-border/70 bg-card/95">
                    <div className="flex items-center gap-3">
                      <div className="relative">
                        <div className="h-9 w-9 rounded-full bg-gradient-to-br from-emerald-400 to-teal-600 flex items-center justify-center text-white text-sm font-semibold">
                          M
                        </div>
                        <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-emerald-500 border-2 border-card" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold leading-tight">Maya Lin</p>
                        <p className="text-[11px] text-emerald-500 font-medium">Active now</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="h-7 px-2.5 rounded-full bg-secondary/80 text-[11px] font-medium text-muted-foreground inline-flex items-center gap-1">
                        <Search className="h-3 w-3" /> Search
                      </span>
                    </div>
                  </div>

                  {/* Mock chat stream */}
                  <div className="p-4 sm:p-5 space-y-3 chat-canvas-pattern min-h-[290px]">
                    <div className="flex justify-center">
                      <span className="text-[11px] font-medium text-muted-foreground px-2.5 py-0.5 rounded-full bg-card/90 border border-border/60">
                        Today
                      </span>
                    </div>

                    {/* Incoming */}
                    <div className="flex items-end gap-2">
                      <div className="h-7 w-7 rounded-full bg-gradient-to-br from-emerald-400 to-teal-600 flex items-center justify-center text-white text-[11px] font-semibold shrink-0">
                        M
                      </div>
                      <div className="max-w-[78%] rounded-2xl rounded-bl-md bg-bubble-in border border-border/60 px-3.5 py-2.5 shadow-sm">
                        <p className="text-[13.5px] text-bubble-in-foreground leading-snug">
                          Did you try the new Ghostly layout? It feels ridiculously fast.
                        </p>
                        <span className="block text-[10px] text-muted-foreground mt-1">10:41 PM</span>
                      </div>
                    </div>

                    {/* Outgoing with reply + reaction */}
                    <div className="flex flex-col items-end">
                      <div className="max-w-[78%] rounded-2xl rounded-br-md bg-brand-gradient text-white px-3.5 py-2.5 shadow-sm">
                        <div className="mb-1.5 pl-2 border-l-2 border-white/50 text-[11px] text-white/80 flex items-center gap-1">
                          <Reply className="h-3 w-3 shrink-0" />
                          <span className="truncate">Did you try the new Ghostly layout?</span>
                        </div>
                        <p className="text-[13.5px] leading-snug">
                          Yeah! Zero clutter, instant replies, and dark mode looks crisp.
                        </p>
                        <div className="flex items-center justify-end gap-1 mt-1 text-[10px] text-white/80">
                          <span>10:42 PM</span>
                          <CheckCheck className="h-3.5 w-3.5 text-sky-200" />
                        </div>
                      </div>
                      <div className="flex items-center gap-1 -mt-2 mr-2 px-1.5 py-0.5 rounded-full bg-card border border-border/80 shadow-sm text-xs">
                        <span>🔥</span>
                        <span className="text-[10px] font-medium text-muted-foreground">2</span>
                      </div>
                    </div>

                    {/* Incoming typing */}
                    <div className="flex items-end gap-2">
                      <div className="h-7 w-7 rounded-full bg-gradient-to-br from-emerald-400 to-teal-600 flex items-center justify-center text-white text-[11px] font-semibold shrink-0">
                        M
                      </div>
                      <div className="rounded-2xl rounded-bl-md bg-bubble-in border border-border/60 px-3.5 py-3 shadow-sm inline-flex items-center gap-1">
                        <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground animate-typing-dot" style={{ animationDelay: '0ms' }} />
                        <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground animate-typing-dot" style={{ animationDelay: '150ms' }} />
                        <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground animate-typing-dot" style={{ animationDelay: '300ms' }} />
                      </div>
                    </div>
                  </div>

                  {/* Mock composer */}
                  <div className="p-3 border-t border-border/70 bg-card/95">
                    <div className="flex items-center gap-2 rounded-full bg-input border border-border/70 px-3.5 py-2">
                      <SmilePlus className="h-4 w-4 text-muted-foreground shrink-0" />
                      <span className="text-xs text-muted-foreground flex-1">Message @maya_lin…</span>
                      <div className="h-7 w-7 rounded-full bg-brand-gradient flex items-center justify-center">
                        <ArrowRight className="h-3.5 w-3.5 text-white" />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Clear How-to-Start Steps */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-20">
          <div className="rounded-3xl border border-border/80 bg-card/75 backdrop-blur-xl p-6 sm:p-10 shadow-soft">
            <div className="text-center max-w-xl mx-auto mb-8">
              <h2 className="font-headline text-2xl sm:text-3xl font-bold tracking-tight mb-2">
                Get started in 3 quick steps
              </h2>
              <p className="text-sm text-muted-foreground">
                Simple, private onboarding with no verification delays.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-8">
              {[
                {
                  step: '01',
                  icon: UserPlus,
                  title: 'Register an account',
                  description:
                    'Click Register, choose a display name, pick a unique @username, and set a password (6+ characters).',
                },
                {
                  step: '02',
                  icon: Search,
                  title: 'Login & find people',
                  description:
                    'Sign in with your username and password. Press ⌘K (or click Search) to look up anyone by @username.',
                },
                {
                  step: '03',
                  icon: MessageSquare,
                  title: 'Start chatting',
                  description:
                    'Send messages in real time with reactions, replies, edits, typing dots, and read receipts.',
                },
              ].map((item) => (
                <div
                  key={item.step}
                  className="relative rounded-2xl border border-border/70 bg-background/60 p-5"
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className="h-9 w-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                      <item.icon className="h-4 w-4" />
                    </div>
                    <span className="font-code text-xs font-semibold text-muted-foreground">
                      STEP {item.step}
                    </span>
                  </div>
                  <h3 className="font-headline font-semibold text-base mb-1.5">{item.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{item.description}</p>
                </div>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <Button
                size="lg"
                asChild
                className="w-full sm:w-auto bg-brand-gradient text-white hover:opacity-95 rounded-full px-8 h-11 font-semibold shadow-sm"
              >
                <Link href="/signup">
                  <UserPlus className="mr-2 h-4 w-4" />
                  Register now
                </Link>
              </Button>
              <Button
                size="lg"
                variant="outline"
                asChild
                className="w-full sm:w-auto rounded-full px-8 h-11 font-semibold bg-card border-border/80 hover:bg-secondary"
              >
                <Link href="/login">
                  <LogIn className="mr-2 h-4 w-4" />
                  Login to your account
                </Link>
              </Button>
            </div>
          </div>
        </section>

        {/* Feature Bento */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-24">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
            {[
              {
                icon: Search,
                title: 'Instant Jump with ⌘K',
                description:
                  'Find any conversation or discover people by @username in milliseconds from a single command palette.',
                accent: 'text-indigo-500 bg-indigo-500/10',
              },
              {
                icon: SmilePlus,
                title: 'Rich, Effortless Messaging',
                description:
                  'Reactions, inline replies, message editing, read receipts, live typing dots, and smart grouping — built right in.',
                accent: 'text-violet-500 bg-violet-500/10',
              },
              {
                icon: ShieldCheck,
                title: 'Privacy by Default',
                description:
                  'Sign up with just a username and password. Block or unblock anyone instantly with total control over your inbox.',
                accent: 'text-emerald-500 bg-emerald-500/10',
              },
            ].map((feature) => (
              <div
                key={feature.title}
                className="group rounded-2xl border border-border/70 bg-card/70 backdrop-blur-md p-6 hover:border-primary/40 hover:shadow-soft transition-all"
              >
                <div className={`h-10 w-10 rounded-xl flex items-center justify-center mb-4 ${feature.accent}`}>
                  <feature.icon className="h-5 w-5" />
                </div>
                <h2 className="font-headline text-lg font-semibold mb-2">{feature.title}</h2>
                <p className="text-sm text-muted-foreground leading-relaxed">{feature.description}</p>
              </div>
            ))}
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-border/50 py-8">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-muted-foreground">
          <div className="flex items-center gap-2">
            <GhostlyLogo size="xs" />
            <span>© {new Date().getFullYear()} Ghostly. Private conversations, simplified.</span>
          </div>
          <a
            href="https://www.sheikhtabarak.me"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-foreground transition-colors"
          >
            Built by Muhammad Tabarak
          </a>
        </div>
      </footer>
    </div>
  );
}
