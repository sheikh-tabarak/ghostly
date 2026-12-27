"use client";

import React, { useState, useEffect } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Save, Check, Volume2, SunMoon } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { UserAvatar } from '@/components/chat/UserAvatar';
import { AVATAR_PRESETS } from '@/lib/chat-utils';
import { cn } from '@/lib/utils';
import { useTheme } from 'next-themes';

const profileFormSchema = z.object({
  fullName: z.string().min(2, 'Display name must be at least 2 characters.').max(50, 'Display name is too long.'),
  username: z.string(),
  statusMessage: z.string().max(120, 'Status message must be 120 characters or less.').optional().nullable(),
  avatarUrl: z
    .string()
    .refine(
      (val) => !val || val.startsWith('preset:') || /^https?:\/\/.+/.test(val),
      'Enter a valid http(s) URL or pick a preset.'
    )
    .optional()
    .nullable(),
});

type ProfileFormValues = z.infer<typeof profileFormSchema>;

export function ProfileSettings() {
  const { userProfile, loading: authLoading, currentUser, soundEnabled, toggleSound } = useAuth();
  const { theme, setTheme } = useTheme();
  const [previewAvatar, setPreviewAvatar] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();

  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(profileFormSchema),
    defaultValues: {
      fullName: '',
      username: '',
      statusMessage: '',
      avatarUrl: '',
    },
  });

  useEffect(() => {
    if (userProfile) {
      form.reset({
        fullName: userProfile.name || '',
        username: userProfile.username || '',
        statusMessage: userProfile.statusMessage || '',
        avatarUrl: userProfile.avatar || '',
      });
      setPreviewAvatar(userProfile.avatar || '');
    }
  }, [userProfile, form]);

  const onSubmit = async (data: ProfileFormValues) => {
    if (!currentUser) return;
    setIsSubmitting(true);
    try {
      await updateDoc(doc(db, 'users', currentUser.uid), {
        name: data.fullName.trim(),
        usernameLower: (userProfile?.username || '').toLowerCase(),
        statusMessage: (data.statusMessage || '').trim(),
        avatar: data.avatarUrl || '',
      });
      toast({ title: 'Changes saved', description: 'Your profile has been updated.' });
    } catch (error) {
      console.error('Profile update error:', error);
      toast({ title: 'Update failed', description: 'Please try again.', variant: 'destructive' });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (authLoading || !userProfile) {
    return (
      <Card className="border-border/80 bg-card rounded-2xl">
        <CardContent className="flex justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-5">
      <Card className="border-border/80 bg-card rounded-2xl shadow-sm overflow-hidden">
        <CardHeader className="border-b border-border/60 pb-4">
          <CardTitle className="font-headline text-lg">Your profile</CardTitle>
          <CardDescription>How you appear to others on Ghostly.</CardDescription>
        </CardHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)}>
            <CardContent className="space-y-6 pt-6">
              {/* Live Avatar Preview + Presets */}
              <div className="space-y-4">
                <div className="flex items-center gap-4">
                  <UserAvatar
                    name={form.watch('fullName') || userProfile.name}
                    avatar={previewAvatar}
                    seed={userProfile.uid}
                    size="xl"
                  />
                  <div className="min-w-0">
                    <p className="font-headline text-lg font-semibold truncate">
                      {form.watch('fullName') || userProfile.name}
                    </p>
                    <p className="text-sm text-muted-foreground">@{userProfile.username}</p>
                    <button
                      type="button"
                      onClick={() => {
                        setPreviewAvatar('');
                        form.setValue('avatarUrl', '', { shouldDirty: true });
                      }}
                      className="text-xs text-primary hover:underline mt-1"
                    >
                      Use initials
                    </button>
                  </div>
                </div>

                <div>
                  <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2.5">
                    Avatar presets
                  </p>
                  <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
                    {AVATAR_PRESETS.map((preset) => {
                      const selected = previewAvatar === preset.id;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => {
                            setPreviewAvatar(preset.id);
                            form.setValue('avatarUrl', preset.id, { shouldDirty: true });
                          }}
                          className={cn(
                            'relative h-11 w-11 mx-auto rounded-full bg-gradient-to-br flex items-center justify-center text-lg transition-all hover:scale-105',
                            preset.gradient,
                            selected
                              ? 'ring-2 ring-primary ring-offset-2 ring-offset-card scale-105'
                              : 'opacity-85 hover:opacity-100'
                          )}
                          title={preset.label}
                          aria-label={`Select ${preset.label} avatar`}
                        >
                          <span>{preset.emoji}</span>
                          {selected && (
                            <span className="absolute -bottom-0.5 -right-0.5 h-4 w-4 rounded-full bg-primary text-primary-foreground flex items-center justify-center border border-card">
                              <Check className="h-2.5 w-2.5" />
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <FormField
                  control={form.control}
                  name="avatarUrl"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                        Or custom image URL
                      </FormLabel>
                      <FormControl>
                        <Input
                          placeholder="https://example.com/avatar.png"
                          value={field.value?.startsWith('preset:') ? '' : field.value ?? ''}
                          onChange={(e) => {
                            field.onChange(e.target.value);
                            setPreviewAvatar(e.target.value);
                          }}
                          className="h-10 rounded-xl bg-input border-border/80"
                          disabled={isSubmitting}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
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
                          {...field}
                          disabled={isSubmitting}
                          className="h-10 rounded-xl bg-input border-border/80"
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
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">
                            @
                          </span>
                          <Input
                            {...field}
                            disabled
                            className="h-10 pl-7 rounded-xl bg-muted/60 border-border/60"
                          />
                        </div>
                      </FormControl>
                      <FormDescription className="text-[11px]">Handles are permanent.</FormDescription>
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="statusMessage"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                      Status message
                    </FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="What are you up to?"
                        {...field}
                        value={field.value ?? ''}
                        disabled={isSubmitting}
                        rows={2}
                        className="rounded-xl bg-input border-border/80 resize-none"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>

            <CardFooter className="border-t border-border/60 py-4 bg-muted/20">
              <Button
                type="submit"
                disabled={isSubmitting}
                className="ml-auto rounded-xl bg-brand-gradient text-white hover:opacity-95 px-5"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Saving…
                  </>
                ) : (
                  <>
                    <Save className="mr-2 h-4 w-4" />
                    Save changes
                  </>
                )}
              </Button>
            </CardFooter>
          </form>
        </Form>
      </Card>

      {/* Preferences Card */}
      <Card className="border-border/80 bg-card rounded-2xl shadow-sm">
        <CardHeader className="pb-4 border-b border-border/60">
          <CardTitle className="font-headline text-lg">Preferences</CardTitle>
          <CardDescription>Customize appearance and alerts.</CardDescription>
        </CardHeader>
        <CardContent className="divide-y divide-border/60 pt-2">
          <div className="flex items-center justify-between py-4">
            <div className="flex items-center gap-3">
              <div className="h-9 w-9 rounded-xl bg-secondary flex items-center justify-center text-muted-foreground">
                <SunMoon className="h-4 w-4" />
              </div>
              <div>
                <p className="text-sm font-medium">Dark mode</p>
                <p className="text-xs text-muted-foreground">Switch between Obsidian dark and crisp light.</p>
              </div>
            </div>
            <Switch
              checked={theme !== 'light'}
              onCheckedChange={(checked) => setTheme(checked ? 'dark' : 'light')}
            />
          </div>

          <div className="flex items-center justify-between py-4">
            <div className="flex items-center gap-3">
              <div className="h-9 w-9 rounded-xl bg-secondary flex items-center justify-center text-muted-foreground">
                <Volume2 className="h-4 w-4" />
              </div>
              <div>
                <p className="text-sm font-medium">Message chime</p>
                <p className="text-xs text-muted-foreground">Play a subtle sound when a new message arrives.</p>
              </div>
            </div>
            <Switch checked={soundEnabled} onCheckedChange={toggleSound} />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
