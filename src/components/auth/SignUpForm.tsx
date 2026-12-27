"use client";

import React, { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import * as z from 'zod';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';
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
import { AVATAR_PRESETS } from '@/lib/chat-utils';

const formSchema = z
  .object({
    fullName: z
      .string()
      .min(2, { message: 'Display name must be at least 2 characters.' })
      .max(50, { message: 'Display name must be at most 50 characters.' }),
    username: z
      .string()
      .min(3, { message: 'Username must be at least 3 characters.' })
      .max(20, { message: 'Username must be at most 20 characters.' })
      .regex(/^[a-zA-Z0-9_]+$/, {
        message: 'Only letters, numbers, and underscores are allowed.',
      }),
    password: z.string().min(6, { message: 'Password must be at least 6 characters.' }),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords don't match.",
    path: ['confirmPassword'],
  });

export function SignUpForm() {
  const router = useRouter();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      fullName: '',
      username: '',
      password: '',
      confirmPassword: '',
    },
  });

  async function onSubmit(values: z.infer<typeof formSchema>) {
    setIsLoading(true);
    const cleanUsername = values.username.trim();
    const dummyEmail = `${cleanUsername.toLowerCase()}@ghostly.app`;
    const defaultPreset = AVATAR_PRESETS[Math.floor(Math.random() * AVATAR_PRESETS.length)].id;

    try {
      const userCredential = await createUserWithEmailAndPassword(auth, dummyEmail, values.password);
      const user = userCredential.user;

      await setDoc(doc(db, 'users', user.uid), {
        uid: user.uid,
        username: cleanUsername,
        usernameLower: cleanUsername.toLowerCase(),
        name: values.fullName.trim(),
        email: dummyEmail,
        createdAt: serverTimestamp(),
        lastSeen: serverTimestamp(),
        avatar: defaultPreset,
        statusMessage: 'Hey there! I am using Ghostly.',
        blockedUsers: [],
      });

      toast({
        title: 'You’re in!',
        description: `Welcome to Ghostly, ${values.fullName.trim()}.`,
      });
      router.push('/chat');
    } catch (error: unknown) {
      console.error('Sign up error:', error);
      const code = (error as { code?: string })?.code;
      let errorMessage = 'Failed to create account. Please try again.';
      if (code === 'auth/email-already-in-use') {
        errorMessage = `@${cleanUsername} is already taken. Try another handle.`;
        form.setError('username', { type: 'manual', message: errorMessage });
      } else if (code === 'auth/weak-password') {
        errorMessage = 'Please choose a stronger password.';
        form.setError('password', { type: 'manual', message: errorMessage });
      }
      toast({
        title: 'Sign up failed',
        description: errorMessage,
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <Card className="w-full max-w-[420px] border-border/80 bg-card/85 backdrop-blur-2xl shadow-2xl rounded-2xl">
      <CardHeader className="space-y-1.5 text-center pb-5">
        <CardTitle className="font-headline text-2xl font-bold tracking-tight">Create your account</CardTitle>
        <CardDescription>No email or phone required — pick a username to start.</CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="fullName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    Display Name
                  </FormLabel>
                  <FormControl>
                    <Input
                      placeholder="Alex Rivera"
                      autoComplete="name"
                      {...field}
                      disabled={isLoading}
                      className="h-11 rounded-xl bg-input border-border/80 text-base md:text-sm"
                    />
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
                  <FormLabel className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    Username
                  </FormLabel>
                  <FormControl>
                    <div className="relative">
                      <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground text-sm select-none">
                        @
                      </span>
                      <Input
                        placeholder="alex_r"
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
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
                          placeholder="6+ characters"
                          autoComplete="new-password"
                          {...field}
                          disabled={isLoading}
                          className="h-11 pr-9 rounded-xl bg-input border-border/80 text-base md:text-sm"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((prev) => !prev)}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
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
              <FormField
                control={form.control}
                name="confirmPassword"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                      Confirm
                    </FormLabel>
                    <FormControl>
                      <Input
                        type={showPassword ? 'text' : 'password'}
                        placeholder="Repeat"
                        autoComplete="new-password"
                        {...field}
                        disabled={isLoading}
                        className="h-11 rounded-xl bg-input border-border/80 text-base md:text-sm"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <Button
              type="submit"
              disabled={isLoading}
              className="w-full h-11 rounded-xl font-medium bg-brand-gradient text-white hover:opacity-95 shadow-sm mt-2"
            >
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Creating account…
                </>
              ) : (
                <>
                  Create account
                  <ArrowRight className="ml-2 h-4 w-4" />
                </>
              )}
            </Button>
          </form>
        </Form>
      </CardContent>
      <CardFooter className="justify-center pt-2 pb-6">
        <p className="text-sm text-muted-foreground">
          Already have an account?{' '}
          <Link href="/login" className="font-medium text-primary hover:underline">
            Log in
          </Link>
        </p>
      </CardFooter>
    </Card>
  );
}
