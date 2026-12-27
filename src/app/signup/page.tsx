"use client";

import React, { useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ChevronLeft } from 'lucide-react';
import { SignUpForm } from '@/components/auth/SignUpForm';
import { ThemeToggle } from '@/components/layout/ThemeToggle';
import { GhostlyLogo } from '@/components/layout/GhostlyLogo';
import { GhostlyLoader } from '@/components/layout/GhostlyLoader';
import { useAuth } from '@/contexts/AuthContext';

export default function SignUpPage() {
  const { currentUser, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && currentUser) {
      router.push('/chat');
    }
  }, [currentUser, loading, router]);

  if (loading || currentUser) {
    return <GhostlyLoader fullScreen size="lg" label={currentUser ? 'Opening your chats…' : 'Loading Ghostly…'} />;
  }

  return (
    <div className="relative flex flex-col min-h-dvh bg-background overflow-hidden">
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10">
        <div className="absolute inset-0 ambient-grid opacity-60" />
        <div className="absolute -top-32 left-1/2 -translate-x-1/2 w-[560px] h-[360px] rounded-full bg-violet-500/15 blur-[110px]" />
      </div>

      <header className="flex items-center justify-between px-4 sm:px-6 h-16">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <ChevronLeft className="h-4 w-4" />
          Back
        </Link>
        <ThemeToggle />
      </header>

      <main className="flex-1 flex flex-col items-center justify-center px-4 pb-12 animate-fadeIn">
        <Link href="/" className="flex items-center gap-2.5 mb-7">
          <GhostlyLogo size="lg" />
          <span className="font-headline font-bold text-2xl tracking-tight">Ghostly</span>
        </Link>
        <SignUpForm />
      </main>
    </div>
  );
}
