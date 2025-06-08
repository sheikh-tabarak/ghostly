
"use client";

import React, { useState, useEffect } from 'react';
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from '@/hooks/use-toast';
import { Loader2, Save } from 'lucide-react'; 
import { useAuth, UserProfile } from '@/contexts/AuthContext';
import { doc, updateDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";

const profileFormSchema = z.object({
  fullName: z.string().min(2, "Full name must be at least 2 characters.").max(50, "Full name too long."),
  username: z.string(), 
  statusMessage: z.string().max(100, "Status message too long.").optional().nullable(),
  avatarUrl: z.string().url("Invalid URL for avatar.").optional().or(z.literal('')).nullable(),
});

type ProfileFormValues = z.infer<typeof profileFormSchema>;

export function ProfileSettings() {
  const { userProfile, loading: authLoading, currentUser } = useAuth();
  const [previewAvatar, setPreviewAvatar] = useState<string | undefined>(undefined);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();

  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(profileFormSchema),
    defaultValues: {
      fullName: "",
      username: "",
      statusMessage: "",
      avatarUrl: "",
    },
  });

  useEffect(() => {
    if (userProfile) {
      form.reset({
        fullName: userProfile.name || "",
        username: userProfile.username || "",
        statusMessage: userProfile.statusMessage || "",
        avatarUrl: userProfile.avatar || "",
      });
      setPreviewAvatar(userProfile.avatar);
    }
  }, [userProfile, form]);

  const onSubmit = async (data: ProfileFormValues) => {
    if (!currentUser) {
      toast({ title: "Error", description: "You must be logged in to update your profile.", variant: "destructive" });
      return;
    }
    setIsSubmitting(true);
    try {
      const userDocRef = doc(db, "users", currentUser.uid);
      await updateDoc(userDocRef, {
        name: data.fullName, 
        statusMessage: data.statusMessage || "", 
        avatar: data.avatarUrl || "", 
      });
      toast({ title: "Profile Updated", description: "Your profile information has been saved." });
    } catch (error) {
      console.error("Profile update error:", error);
      toast({ title: "Update Failed", description: "Could not update profile. Please try again.", variant: "destructive" });
    } finally {
      setIsSubmitting(false);
    }
  };
  
  if (authLoading || !userProfile) {
    return (
      <Card className="glassmorphic">
        <CardHeader>
          <CardTitle className="font-headline text-2xl text-gradient-primary-accent">Profile Settings</CardTitle>
          <CardDescription className="text-muted-foreground">Manage your account details and preferences.</CardDescription>
        </CardHeader>
        <CardContent className="flex justify-center items-center py-10">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </CardContent>
      </Card>
    );
  }
  

  return (
    <Card className="glassmorphic shadow-xl">
      <CardHeader>
        <CardTitle className="font-headline text-2xl text-gradient-primary-accent">Profile Settings</CardTitle>
        <CardDescription className="text-muted-foreground">Manage your account details and preferences.</CardDescription>
      </CardHeader>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)}>
          <CardContent className="space-y-6">
            <div className="flex flex-col items-center space-y-4">
              <Avatar className="h-24 w-24 border-2 border-primary/50">
                <AvatarImage src={previewAvatar || `https://placehold.co/96x96.png?text=${userProfile.name.charAt(0)}`} alt={userProfile.name} data-ai-hint="user large_avatar" />
                <AvatarFallback>{userProfile.name.charAt(0)}</AvatarFallback>
              </Avatar>
              <FormField
                control={form.control}
                name="avatarUrl"
                render={({ field }) => (
                  <FormItem className="w-full max-w-xs">
                    <FormLabel htmlFor="avatar-url-input" className="text-foreground/80">Avatar Image URL</FormLabel>
                     <FormControl>
                        <Input 
                            id="avatar-url-input" 
                            placeholder="https://example.com/avatar.png" 
                            {...field} 
                            value={field.value ?? ''} 
                            onChange={(e) => { field.onChange(e); setPreviewAvatar(e.target.value); }}
                            className="text-sm bg-input/70 backdrop-blur-sm border-border/50 focus:ring-primary/60 focus:border-primary/60"
                            disabled={isSubmitting}
                        />
                    </FormControl>
                    <FormDescription className="text-muted-foreground/70">Enter a URL for your avatar image.</FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="fullName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-foreground/80">Display Name</FormLabel>
                  <FormControl>
                    <Input {...field} disabled={isSubmitting} className="bg-input/70 backdrop-blur-sm border-border/50 focus:ring-primary/60 focus:border-primary/60"/>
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
                  <FormLabel className="text-foreground/80">Username</FormLabel>
                  <FormControl>
                    <Input {...field} disabled className="bg-input/50 backdrop-blur-sm border-border/30"/>
                  </FormControl>
                  <FormDescription className="text-muted-foreground/70">Username cannot be changed.</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="statusMessage"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-foreground/80">Status Message</FormLabel>
                  <FormControl>
                    <Textarea 
                      placeholder="What's on your mind?" 
                      {...field} 
                      value={field.value ?? ''} 
                      disabled={isSubmitting}
                      className="bg-input/70 backdrop-blur-sm border-border/50 focus:ring-primary/60 focus:border-primary/60"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </CardContent>
          <CardFooter>
            <Button type="submit" className="ml-auto bg-gradient-to-r from-primary to-accent hover:opacity-90 transition-opacity text-primary-foreground shadow-lg hover:shadow-primary/40" disabled={isSubmitting}>
              {isSubmitting ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Saving...</> : <><Save className="mr-2 h-4 w-4"/>Save Changes</>}
            </Button>
          </CardFooter>
        </form>
      </Form>
    </Card>
  );
}

    