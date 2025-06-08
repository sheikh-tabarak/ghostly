
"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signInWithEmailAndPassword } from "firebase/auth";
import { auth } from "@/lib/firebase";

import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { LogIn, Zap } from "lucide-react";
import React from "react";

const formSchema = z.object({
  username: z.string().min(3, {
    message: "Username must be at least 3 characters.",
  }).max(20, {
    message: "Username must be at most 20 characters.",
  }),
  password: z.string().min(1, { message: "Password is required." }),
});

export function LoginForm() {
  const router = useRouter();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = React.useState(false);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      username: "",
      password: "",
    },
  });

  async function onSubmit(values: z.infer<typeof formSchema>) {
    setIsLoading(true);
    const dummyEmail = `${values.username.toLowerCase()}@ghostly.app`; // Updated domain

    try {
      await signInWithEmailAndPassword(auth, dummyEmail, values.password);
      toast({
        title: "Login Successful",
        description: `Welcome back, ${values.username}!`,
      });
      router.push("/chat"); 
    } catch (error: any) {
      console.error("Login error:", error);
      let errorMessage = "Invalid username or password. Please try again.";
      if (error.code === "auth/user-not-found" || error.code === "auth/wrong-password" || error.code === "auth/invalid-credential") {
         errorMessage = "Invalid username or password.";
      }
      toast({
        title: "Login Failed",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <Card className="w-full max-w-md glassmorphic shadow-2xl">
      <CardHeader className="space-y-1 text-center">
        <LogIn className="mx-auto h-10 w-10 text-primary" />
        <CardTitle className="font-headline text-3xl text-gradient-primary-accent">Welcome Back</CardTitle>
        <CardDescription className="text-muted-foreground">Log in to continue your anonymous journey on Ghostly.</CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <FormField
              control={form.control}
              name="username"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-foreground/80">Username</FormLabel>
                  <FormControl>
                    <Input placeholder="Your unique username" {...field} disabled={isLoading} className="bg-input/70 backdrop-blur-sm border-border/50 focus:ring-primary/60 focus:border-primary/60" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="password"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-foreground/80">Password</FormLabel>
                  <FormControl>
                    <Input type="password" placeholder="••••••••" {...field} disabled={isLoading} className="bg-input/70 backdrop-blur-sm border-border/50 focus:ring-primary/60 focus:border-primary/60" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <Button type="submit" className="w-full font-semibold bg-gradient-to-r from-primary to-accent hover:opacity-90 transition-opacity text-primary-foreground shadow-lg hover:shadow-primary/40" disabled={isLoading}>
              {isLoading ? "Logging In..." : <><LogIn className="mr-2 h-5 w-5"/>Log In</>}
            </Button>
          </form>
        </Form>
      </CardContent>
      <CardFooter className="flex flex-col items-center space-y-2">
        <p className="text-sm text-muted-foreground">
          Don&apos;t have an account?{" "}
          <Link href="/signup" className="font-medium text-primary hover:text-accent transition-colors">
            Sign Up
          </Link>
        </p>
      </CardFooter>
    </Card>
  );
}

    