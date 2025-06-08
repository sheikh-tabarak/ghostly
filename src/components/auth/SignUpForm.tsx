
"use client";

import React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createUserWithEmailAndPassword } from "firebase/auth";
import { doc, setDoc, serverTimestamp } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";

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
import { UserPlus, Zap } from "lucide-react";

const formSchema = z.object({
  fullName: z.string().min(2, {
    message: "Full name must be at least 2 characters.",
  }).max(50, {
    message: "Full name must be at most 50 characters.",
  }),
  username: z.string().min(3, {
    message: "Username must be at least 3 characters.",
  }).max(20, {
    message: "Username must be at most 20 characters.",
  }).regex(/^[a-zA-Z0-9_]+$/, {
    message: "Username can only contain letters, numbers, and underscores.",
  }),
  password: z.string().min(6, { message: "Password must be at least 6 characters." }),
  confirmPassword: z.string()
}).refine(data => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"], 
});

export function SignUpForm() {
  const router = useRouter();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = React.useState(false);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      fullName: "",
      username: "",
      password: "",
      confirmPassword: "",
    },
  });

  async function onSubmit(values: z.infer<typeof formSchema>) {
    setIsLoading(true);
    const dummyEmail = `${values.username.toLowerCase()}@ghostly.app`; // Updated domain

    try {
      const userCredential = await createUserWithEmailAndPassword(auth, dummyEmail, values.password);
      const user = userCredential.user;

      await setDoc(doc(db, "users", user.uid), {
        uid: user.uid,
        username: values.username,
        name: values.fullName, 
        email: dummyEmail, 
        createdAt: serverTimestamp(),
        avatar: '', 
        statusMessage: '', 
        blockedUsers: [], 
      });

      toast({
        title: "Account Created!",
        description: "Welcome to Ghostly! Redirecting you to chat...",
      });
      router.push("/chat"); 

    } catch (error: any) {
      console.error("Sign up error:", error);
      let errorMessage = "Failed to create account. Please try again.";
      if (error.code === "auth/email-already-in-use") {
        errorMessage = `The username '${values.username}' is already taken. Please choose a different one.`;
        form.setError("username", { type: "manual", message: `Username '${values.username}' is already taken.` });
      } else if (error.code === "auth/weak-password") {
        errorMessage = "Password is too weak. Please choose a stronger password.";
        form.setError("password", { type: "manual", message: errorMessage });
      }
      toast({
        title: "Sign Up Failed",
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
        <UserPlus className="mx-auto h-10 w-10 text-primary" />
        <CardTitle className="font-headline text-3xl text-gradient-primary-accent">Create Your Alias</CardTitle>
        <CardDescription className="text-muted-foreground">Join Ghostly and start your anonymous conversations.</CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <FormField
              control={form.control}
              name="fullName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-foreground/80">Display Name</FormLabel>
                  <FormControl>
                    <Input placeholder="E.g., Alex Cipher" {...field} disabled={isLoading} className="bg-input/70 backdrop-blur-sm border-border/50 focus:ring-primary/60 focus:border-primary/60" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="username"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-foreground/80">Unique Username</FormLabel>
                  <FormControl>
                    <Input placeholder="E.g., shadow_walker_77" {...field} disabled={isLoading} className="bg-input/70 backdrop-blur-sm border-border/50 focus:ring-primary/60 focus:border-primary/60"/>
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
                    <Input type="password" placeholder="••••••••" {...field} disabled={isLoading} className="bg-input/70 backdrop-blur-sm border-border/50 focus:ring-primary/60 focus:border-primary/60"/>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="confirmPassword"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-foreground/80">Confirm Password</FormLabel>
                  <FormControl>
                    <Input type="password" placeholder="••••••••" {...field} disabled={isLoading} className="bg-input/70 backdrop-blur-sm border-border/50 focus:ring-primary/60 focus:border-primary/60"/>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <Button type="submit" className="w-full font-semibold bg-gradient-to-r from-primary to-accent hover:opacity-90 transition-opacity text-primary-foreground shadow-lg hover:shadow-primary/40" disabled={isLoading}>
              {isLoading ? "Creating Account..." : <><Zap className="mr-2 h-5 w-5"/>Create Account</>}
            </Button>
          </form>
        </Form>
      </CardContent>
      <CardFooter className="flex flex-col items-center space-y-2">
        <p className="text-sm text-muted-foreground">
          Already have an alias?{" "}
          <Link href="/login" className="font-medium text-primary hover:text-accent transition-colors">
            Log In
          </Link>
        </p>
      </CardFooter>
    </Card>
  );
}

    