import { SignUpForm } from "@/components/auth/SignUpForm";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";

export default function SignUpPage() {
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
