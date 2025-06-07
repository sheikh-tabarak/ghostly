import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { MessageSquareText, Users, ShieldCheck } from "lucide-react";
import Link from "next/link";

export default function HomePage() {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-background p-4 sm:p-8 animate-fadeIn">
      <header className="text-center mb-12">
        <h1 className="font-headline text-5xl sm:text-6xl font-bold text-primary mb-4">
          WhisperNet
        </h1>
        <p className="text-lg sm:text-xl text-foreground max-w-2xl mx-auto">
          Experience truly anonymous conversations. Connect, chat, and stay private with WhisperNet.
          No emails, no phone numbers, just your unique username.
        </p>
      </header>

      <main className="w-full max-w-4xl">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12 text-center">
          <div className="flex flex-col items-center p-6 bg-card rounded-lg shadow-md hover:shadow-lg transition-shadow duration-300">
            <MessageSquareText className="w-12 h-12 text-primary mb-4" />
            <h3 className="font-headline text-xl font-semibold text-foreground mb-2">Simple Chat</h3>
            <p className="text-sm text-muted-foreground">Easy one-to-one messaging with a clean interface.</p>
          </div>
          <div className="flex flex-col items-center p-6 bg-card rounded-lg shadow-md hover:shadow-lg transition-shadow duration-300">
            <Users className="w-12 h-12 text-primary mb-4" />
            <h3 className="font-headline text-xl font-semibold text-foreground mb-2">Connect Freely</h3>
            <p className="text-sm text-muted-foreground">Find and add friends using unique usernames.</p>
          </div>
          <div className="flex flex-col items-center p-6 bg-card rounded-lg shadow-md hover:shadow-lg transition-shadow duration-300">
            <ShieldCheck className="w-12 h-12 text-primary mb-4" />
            <h3 className="font-headline text-xl font-semibold text-foreground mb-2">Privacy First</h3>
            <p className="text-sm text-muted-foreground">Your identity is protected. No personal data required.</p>
          </div>
        </div>

        <Card className="w-full max-w-md mx-auto shadow-xl">
          <CardHeader className="text-center">
            <CardTitle className="font-headline text-3xl">Get Started</CardTitle>
            <CardDescription>Join WhisperNet today and chat anonymously.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col sm:flex-row gap-4 justify-center p-6">
            <Link href="/signup" legacyBehavior passHref>
              <Button size="lg" className="w-full sm:w-auto font-medium">
                Sign Up
              </Button>
            </Link>
            <Link href="/login" legacyBehavior passHref>
              <Button variant="outline" size="lg" className="w-full sm:w-auto font-medium">
                Log In
              </Button>
            </Link>
          </CardContent>
        </Card>
      </main>

      <footer className="mt-16 text-center text-muted-foreground text-sm">
        <p>&copy; {new Date().getFullYear()} WhisperNet. All rights reserved.</p>
        <p>Built for privacy.</p>
      </footer>
    </div>
  );
}
