import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { MessageSquareText, Users, ShieldCheck, Zap, Ghost } from "lucide-react";
import Link from "next/link";

export default function HomePage() {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gradient-to-br from-background via-slate-900 to-background p-4 sm:p-8 animate-fadeIn overflow-hidden">
      <header className="text-center mb-12 sm:mb-16 z-10 relative">
        <div className="inline-block mb-6">
          <Ghost className="w-20 h-20 sm:w-28 sm:h-28 text-primary animate-pulse" />
        </div>
        <h1 className="font-headline text-5xl sm:text-7xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-primary via-accent to-primary mb-6 tracking-tighter">
          Ghostly
        </h1>
        <p className="text-lg sm:text-xl text-foreground/80 max-w-2xl mx-auto">
          Dive into the shadows. Connect, chat, and remain a mystery.
          No traces, just whispers. Your anonymity, our priority.
        </p>
      </header>

      <main className="w-full max-w-4xl z-10 relative">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8 mb-12 sm:mb-16 text-center">
          {[
            { icon: MessageSquareText, title: "Ephemeral Chats", description: "Messages that vanish, leaving no digital footprints.", dataAiHint: "secure messaging" },
            { icon: Users, title: "Incognito Connections", description: "Find others by unique usernames, identities concealed.", dataAiHint: "anonymous users" },
            { icon: ShieldCheck, title: "Stealth Mode", description: "Your privacy is paramount. No personal data, ever.", dataAiHint: "privacy shield" }
          ].map((feature, index) => (
            <div 
              key={index} 
              className="flex flex-col items-center p-6 glassmorphic rounded-xl shadow-2xl hover:shadow-primary/30 transition-all duration-300 transform hover:-translate-y-1"
            >
              <feature.icon className="w-12 h-12 text-primary mb-4" />
              <h3 className="font-headline text-xl font-semibold text-foreground mb-2">{feature.title}</h3>
              <p className="text-sm text-muted-foreground">{feature.description}</p>
            </div>
          ))}
        </div>

        <Card className="w-full max-w-md mx-auto glassmorphic shadow-2xl">
          <CardHeader className="text-center">
            <CardTitle className="font-headline text-3xl text-gradient-primary-accent">Join the Shadows</CardTitle>
            <CardDescription className="text-muted-foreground">Become a whisper in the net.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col sm:flex-row gap-4 justify-center p-6">
            <Link href="/signup" className="w-full sm:w-auto">
              <Button size="lg" className="w-full font-medium bg-gradient-to-r from-primary to-accent hover:opacity-90 transition-opacity text-primary-foreground shadow-lg hover:shadow-primary/40">
                <Zap className="mr-2 h-5 w-5" /> Sign Up
              </Button>
            </Link>
            <Link href="/login" className="w-full sm:w-auto">
              <Button variant="outline" size="lg" className="w-full font-medium border-primary/50 text-primary hover:bg-primary/10 hover:text-primary hover:border-primary shadow-lg hover:shadow-accent/30">
                Log In
              </Button>
            </Link>
          </CardContent>
        </Card>
      </main>

      {/* Subtle background elements for futuristic feel */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden z-0">
        <div className="absolute -top-1/4 -left-1/4 w-1/2 h-1/2 bg-primary/5 rounded-full filter blur-3xl opacity-50 animate-pulse"></div>
        <div className="absolute -bottom-1/4 -right-1/4 w-1/2 h-1/2 bg-accent/5 rounded-full filter blur-3xl opacity-50 animate-pulse animation-delay-2000"></div>
      </div>


      <footer className="mt-16 sm:mt-24 text-center text-muted-foreground text-sm z-10 relative">
        <p>&copy; {new Date().getFullYear()} Ghostly. All whispers reserved.</p>
        <p>Crafted in the Digital Ether.</p>
      </footer>
    </div>
  );
}

    