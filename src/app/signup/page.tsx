
"use client";
import { SignUpForm } from "@/components/auth/SignUpForm";
import Link from "next/link";
import { ChevronLeft, Loader2 } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export default function SignUpPage() {
  const { currentUser, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && currentUser) {
      router.push("/chat"); // Redirect to chat if already logged in
    }
  }, [currentUser, loading, router]);

  if (loading || currentUser) { // Show loader or nothing if redirecting
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-background p-4">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
      </div>
    );
  }
  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-background p-4 animate-fadeIn">
      <Link href="/" className="absolute top-6 left-6 flex items-center text-sm text-primary hover:underline">
        <ChevronLeft className="w-4 h-4 mr-1" />
        Back to Home
      </Link>
      <div className="text-center mb-8">
         <h1 className="font-headline text-4xl font-bold text-primary">
          WhisperNet
        </h1>
      </div>
      <SignUpForm />
    </div>
  );
}
