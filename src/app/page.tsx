
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { MessageSquareText, Users, ShieldCheck, Zap, Ghost, Link as LinkIcon } from "lucide-react";
import Link from "next/link";

export default function HomePage() {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gradient-to-br from-background via-slate-900 to-background p-4 sm:p-8 animate-fadeIn overflow-x-hidden">
      <header className="text-center mb-16 sm:mb-20 z-10 relative pt-12 sm:pt-16">
        <div className="inline-block mb-6 relative">
          <Ghost className="w-24 h-24 sm:w-32 sm:h-32 text-primary animate-pulse" />
           <div className="absolute -inset-2 bg-primary/10 rounded-full blur-xl animate-pulse animation-delay-1000 opacity-50"></div>
        </div>
        <h1 className="font-headline text-5xl sm:text-7xl md:text-8xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-primary via-accent to-primary mb-6 tracking-tighter">
          Ghostly
        </h1>
        <p className="text-lg sm:text-xl text-foreground/80 max-w-3xl mx-auto leading-relaxed">
          Step into the ephemeral. Connect anonymously, chat freely, and leave no trace.
          Your identity is your secret. Welcome to the shadows.
        </p>
      </header>

      <main className="w-full max-w-5xl z-10 relative">
        <div className="mb-16 sm:mb-20">
            <h2 className="font-headline text-3xl sm:text-4xl font-semibold text-center text-transparent bg-clip-text bg-gradient-to-r from-primary/90 to-accent/90 mb-10 sm:mb-12">
                Features of the Ether
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8 text-center">
            {[
                { icon: MessageSquareText, title: "Ephemeral Whispers", description: "Messages that dissolve into the digital ether, ensuring your conversations remain private." , dataAiHint: "secure messaging" },
                { icon: Users, title: "Incognito Connections", description: "Forge alliances using unique aliases. True identities remain shrouded in mystery." , dataAiHint: "anonymous users" },
                { icon: ShieldCheck, title: "Stealth Protocol", description: "Absolute privacy is our creed. No personal data collected, ever. Your anonymity is sacred." , dataAiHint: "privacy shield" }
            ].map((feature, index) => (
                <div 
                key={index} 
                className="flex flex-col items-center p-6 sm:p-8 glassmorphic rounded-xl shadow-2xl hover:shadow-primary/40 transition-all duration-300 transform hover:-translate-y-2 border border-border/20 hover:border-primary/50"
                >
                <feature.icon className="w-12 h-12 sm:w-14 sm:h-14 text-primary mb-5" />
                <h3 className="font-headline text-xl sm:text-2xl font-semibold text-foreground mb-3">{feature.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{feature.description}</p>
                </div>
            ))}
            </div>
        </div>

        <Card className="w-full max-w-lg mx-auto glassmorphic shadow-2xl border border-border/20">
          <CardHeader className="text-center pt-8 pb-4">
            <CardTitle className="font-headline text-3xl sm:text-4xl text-gradient-primary-accent">Become a Whisper</CardTitle>
            <CardDescription className="text-muted-foreground mt-1">Join the clandestine network of Ghostly.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col sm:flex-row gap-4 justify-center p-6 sm:p-8">
            <Link href="/signup" className="w-full sm:w-auto">
              <Button size="lg" className="w-full font-medium text-base bg-gradient-to-r from-primary to-accent hover:opacity-90 transition-opacity text-primary-foreground shadow-xl hover:shadow-primary/50 transform hover:scale-105">
                <Zap className="mr-2 h-5 w-5" /> Create Alias
              </Button>
            </Link>
            <Link href="/login" className="w-full sm:w-auto">
              <Button variant="outline" size="lg" className="w-full font-medium text-base border-primary/60 text-primary hover:bg-primary/10 hover:text-primary hover:border-primary shadow-xl hover:shadow-accent/40 transform hover:scale-105">
                Enter Shadows
              </Button>
            </Link>
          </CardContent>
        </Card>
      </main>

      {/* Enhanced background elements for futuristic feel */}
      <div aria-hidden="true" className="absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute -top-1/4 -left-1/4 w-1/2 h-1/2 bg-primary/10 rounded-full filter blur-3xl opacity-30 animate-pulse animation-delay-500"></div>
        <div className="absolute -bottom-1/4 -right-1/4 w-2/3 h-2/3 bg-accent/10 rounded-full filter blur-3xl opacity-30 animate-pulse animation-delay-2500"></div>
        <div className="absolute top-1/3 left-1/3 w-1/3 h-1/3 bg-sky-500/5 rounded-full filter blur-2xl opacity-20 animate-pulse animation-delay-4000"></div>
      </div>

      <footer className="mt-20 sm:mt-28 pb-8 text-center text-muted-foreground text-sm z-10 relative">
        <p>&copy; {new Date().getFullYear()} Ghostly. All whispers reserved in the digital ether.</p>
        <div className="mt-2">
          <p className="inline-flex items-center">
            Developed by 
            <a 
              href="http://sheikhtabarak.me" 
              target="_blank" 
              rel="noopener noreferrer" 
              className="ml-1 text-primary hover:text-accent hover:underline transition-colors font-medium flex items-center"
            >
              Muhammad Tabarak
              <LinkIcon className="ml-1.5 h-3.5 w-3.5" />
            </a>
          </p>
        </div>
      </footer>
    </div>
  );
}
