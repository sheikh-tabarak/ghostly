"use client";

import React, { useState, useEffect } from 'react';
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from '@/hooks/use-toast';
import { UploadCloud } from 'lucide-react';

const profileFormSchema = z.object({
  fullName: z.string().min(2, "Full name must be at least 2 characters.").max(50, "Full name too long."),
  username: z.string().min(3, "Username must be at least 3 characters.").max(20, "Username too long.").regex(/^[a-zA-Z0-9_]+$/, "Invalid characters."),
  statusMessage: z.string().max(100, "Status message too long.").optional(),
  avatarUrl: z.string().url("Invalid URL.").optional().or(z.literal('')),
});

type ProfileFormValues = z.infer<typeof profileFormSchema>;

interface User {
  name: string;
  username: string;
  avatar?: string;
  statusMessage?: string;
}

export function ProfileSettings() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [previewAvatar, setPreviewAvatar] = useState<string | undefined>(undefined);
  const { toast } = useToast();

  useEffect(() => {
    const storedUser = localStorage.getItem("whispernet-user");
    if (storedUser) {
      const parsedUser = JSON.parse(storedUser);
      setCurrentUser(parsedUser);
      form.reset({
        fullName: parsedUser.name || "",
        username: parsedUser.username || "",
        statusMessage: parsedUser.statusMessage || "",
        avatarUrl: parsedUser.avatar || "",
      });
      setPreviewAvatar(parsedUser.avatar);
    }
  }, []);

  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(profileFormSchema),
    defaultValues: {
      fullName: "",
      username: "",
      statusMessage: "",
      avatarUrl: "",
    },
  });

  const onSubmit = (data: ProfileFormValues) => {
    console.log("Profile updated:", data);
    // Simulate saving to backend / localStorage
    if (currentUser) {
      const updatedUser = {
        ...currentUser,
        name: data.fullName,
        username: data.username, // Note: username changes might need careful handling for uniqueness
        statusMessage: data.statusMessage,
        avatar: data.avatarUrl,
      };
      localStorage.setItem("whispernet-user", JSON.stringify(updatedUser));
      setCurrentUser(updatedUser);
      toast({ title: "Profile Updated", description: "Your profile information has been saved." });
    }
  };
  
  const handleAvatarChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = reader.result as string;
        setPreviewAvatar(result);
        form.setValue("avatarUrl", result); // In real app, upload then set URL
      };
      reader.readAsDataURL(file);
    }
  };


  if (!currentUser) return <div>Loading profile...</div>;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-headline text-2xl">Profile Settings</CardTitle>
        <CardDescription>Manage your account details and preferences.</CardDescription>
      </CardHeader>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)}>
          <CardContent className="space-y-6">
            <div className="flex flex-col items-center space-y-4">
              <Avatar className="h-24 w-24">
                <AvatarImage src={previewAvatar || `https://placehold.co/96x96.png?text=${currentUser.name.charAt(0)}`} alt={currentUser.name} data-ai-hint="user large_avatar" />
                <AvatarFallback>{currentUser.name.charAt(0)}</AvatarFallback>
              </Avatar>
              <FormField
                control={form.control}
                name="avatarUrl"
                render={({ field }) => (
                  <FormItem className="w-full max-w-xs">
                    <FormLabel htmlFor="avatar-upload" className="sr-only">Upload Avatar</FormLabel>
                     <FormControl>
                        {/* This is a mock. Real implementation would upload the file. */}
                        <Input 
                            id="avatar-upload-url" 
                            placeholder="Enter image URL or upload" 
                            {...field} 
                            onChange={(e) => { field.onChange(e); setPreviewAvatar(e.target.value); }}
                            className="text-sm"
                        />
                    </FormControl>
                    {/* For actual file upload:
                    <Button type="button" variant="outline" className="w-full" onClick={() => document.getElementById('avatar-file-input')?.click()}>
                      <UploadCloud className="mr-2 h-4 w-4" /> Change Avatar
                    </Button>
                    <Input 
                        id="avatar-file-input" 
                        type="file" 
                        className="hidden" 
                        accept="image/*" 
                        onChange={handleAvatarChange} 
                    />
                    */}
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
                  <FormLabel>Full Name</FormLabel>
                  <FormControl>
                    <Input {...field} />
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
                  <FormLabel>Username</FormLabel>
                  <FormControl>
                    <Input {...field} disabled />
                  </FormControl>
                  <FormDescription>Username cannot be changed (for this demo).</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="statusMessage"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Status Message</FormLabel>
                  <FormControl>
                    <Textarea placeholder="What's on your mind?" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </CardContent>
          <CardFooter>
            <Button type="submit" className="ml-auto">Save Changes</Button>
          </CardFooter>
        </form>
      </Form>
    </Card>
  );
}
