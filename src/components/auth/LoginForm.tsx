"use client";

import React, { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import * as z from 'zod';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { ArrowRight, Eye, EyeOff, Loader2 } from 'lucide-react';

const formSchema = z.object({
  username: z
    .string()
    .min(3, { message: 'Username must be at least 3 characters.' })
    .max(20, { message: 'Username must be at most 20 characters.' }),
  password: z.string().min(1, { message: 'Password is required.' }),
});

export function LoginForm() {
  const router = useRouter();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: { username: '', password: '' },
  });

  async function onSubmit(values: z.infer<typeof formSchema>) {
    setIsLoading(true);
    const dummyEmail = `${values.username.trim().toLowerCase()}@ghostly.app`;

    try {
      await signInWithEmailAndPassword(auth, dummyEmail, values.password);
      toast({
        title: 'Welcome back',
        description: `Signed in as @${values.username.trim()}.`,
      });
      router.push('/chat');
    } catch (error: unknown) {
      const code = (error as { code?: string })?.code;
      let toastMessage = 'Invalid username or password. Please try again.';
      let toastTitle = 'Couldn’t sign in';

      if (
        code !== 'auth/user-not-found' &&
        code !== 'auth/wrong-password' &&
        code !== 'auth/invalid-credential'
      ) {
        console.error('Login error (unexpected):', error);
        toastMessage = 'Something went wrong. Please try again in a moment.';
        toastTitle = 'Sign-in error';
      }

      toast({ title: toastTitle, description: toastMessage, variant: 'destructive' });
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <Card className="w-full max-w-[400px] border-border/80 bg-card/85 backdrop-blur-2xl shadow-2xl rounded-2xl">
      <CardHeader className="space-y-1.5 text-center pb-5">
        <CardTitle className="font-headline text-2xl font-bold tracking-tight">Welcome back</CardTitle>
        <CardDescription>Sign in with your Ghostly username.</CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="username"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    Username
                  </FormLabel>
                  <FormControl>
                    <div className="relative">
                      <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground text-sm select-none">
                        @
                      </span>
                      <Input
                        placeholder="your_handle"
                        autoComplete="username"
                        {...field}
                        disabled={isLoading}
                        className="h-11 pl-8 rounded-xl bg-input border-border/80 text-base md:text-sm"
                      />
                    </div>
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
                  <FormLabel className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    Password
                  </FormLabel>
                  <FormControl>
                    <div className="relative">
                      <Input
                        type={showPassword ? 'text' : 'password'}
                        placeholder="Enter your password"
                        autoComplete="current-password"
                        {...field}
                        disabled={isLoading}
                        className="h-11 pr-10 rounded-xl bg-input border-border/80 text-base md:text-sm"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <Button
              type="submit"
              disabled={isLoading}
              className="w-full h-11 rounded-xl font-medium bg-brand-gradient text-white hover:opacity-95 shadow-sm mt-2"
            >
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Signing in…
                </>
              ) : (
                <>
                  Continue
                  <ArrowRight className="ml-2 h-4 w-4" />
                </>
              )}
            </Button>
          </form>
        </Form>
      </CardContent>
      <CardFooter className="justify-center pt-2 pb-6">
        <p className="text-sm text-muted-foreground">
          New to Ghostly?{' '}
          <Link href="/signup" className="font-medium text-primary hover:underline">
            Create an account
          </Link>
        </p>
      </CardFooter>
    </Card>
  );
}
