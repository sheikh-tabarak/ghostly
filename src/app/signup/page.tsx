
"use client";
import { SignUpForm } from "@/components/auth/SignUpForm";
import Link from "next/link";
import { ChevronLeft, Loader2, Ghost } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export default function SignUpPage() {
  const { currentUser, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && currentUser) {
      router.push("/chat"); 
    }
  }, [currentUser, loading, router]);

  if (loading || currentUser) { 
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-background p-4">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
      </div>
    );
  }
  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gradient-to-br from-background via-slate-900 to-background p-4 animate-fadeIn">
      <Link href="/" className="absolute top-6 left-6 flex items-center text-sm text-primary hover:text-accent transition-colors">
        <ChevronLeft className="w-4 h-4 mr-1" />
        Back to Home
      </Link>
      <div className="text-center mb-8">
        <Ghost className="w-16 h-16 text-primary mx-auto mb-4 animate-pulse" />
         <h1 className="font-headline text-4xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-primary via-accent to-primary">
          Ghostly
        </h1>
      </div>
      <SignUpForm />
    </div>
  );
}

    