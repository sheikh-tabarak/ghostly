"use client";

import React from 'react';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { UserAvatar } from './UserAvatar';
import { formatLastSeen, isUserOnline } from '@/lib/chat-utils';
import type { UserProfile } from '@/contexts/AuthContext';
import type { ParticipantInfo } from '@/types/chat';
import { db } from '@/lib/firebase';
import { doc, updateDoc, arrayUnion, arrayRemove } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { UserX, UserCheck, MessageSquare, AtSign, Sparkles, ShieldAlert } from 'lucide-react';

interface ContactInfoSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentUser: UserProfile;
  otherUid: string | null;
  otherProfile: UserProfile | null;
  otherInfo: ParticipantInfo | null;
  messageCount: number;
}

export function ContactInfoSheet({
  open,
  onOpenChange,
  currentUser,
  otherUid,
  otherProfile,
  otherInfo,
  messageCount,
}: ContactInfoSheetProps) {
  const { toast } = useToast();

  if (!otherUid) return null;

  const displayName = otherProfile?.name || otherInfo?.name || 'User';
  const username = otherProfile?.username || otherInfo?.username || '';
  const avatar = otherProfile?.avatar || otherInfo?.avatar;
  const statusMessage = otherProfile?.statusMessage;
  const online = otherProfile ? isUserOnline(otherProfile.lastSeen) : false;
  const isBlocked = !!currentUser.blockedUsers?.includes(otherUid);

  const handleBlockToggle = async () => {
    try {
      const ref = doc(db, 'users', currentUser.uid);
      if (isBlocked) {
        await updateDoc(ref, { blockedUsers: arrayRemove(otherUid) });
        toast({ title: `${displayName} unblocked` });
      } else {
        await updateDoc(ref, { blockedUsers: arrayUnion(otherUid) });
        toast({ title: `${displayName} blocked`, variant: 'destructive' });
      }
    } catch {
      toast({
        title: 'Error',
        description: 'Could not update block status.',
        variant: 'destructive',
      });
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-[360px] bg-card border-border/80 flex flex-col">
        <SheetHeader className="text-left pb-4 border-b border-border/70">
          <SheetTitle className="font-headline text-lg">Contact info</SheetTitle>
          <SheetDescription>Profile details and privacy controls.</SheetDescription>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto py-6 space-y-6">
          <div className="flex flex-col items-center text-center">
            <UserAvatar
              name={displayName}
              avatar={avatar}
              seed={otherUid}
              size="xl"
              online={online && !isBlocked}
              className="mb-3"
            />
            <h3 className="font-headline text-xl font-bold text-foreground">{displayName}</h3>
            <p className="text-sm text-muted-foreground">@{username}</p>
            {isBlocked ? (
              <span className="mt-2 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-destructive/15 text-destructive text-xs font-medium">
                <ShieldAlert className="h-3 w-3" /> Blocked
              </span>
            ) : (
              otherProfile?.lastSeen && (
                <p className={`mt-1.5 text-xs font-medium ${online ? 'text-emerald-500' : 'text-muted-foreground'}`}>
                  {formatLastSeen(otherProfile.lastSeen)}
                </p>
              )
            )}
          </div>

          <div className="space-y-3">
            {statusMessage && (
              <div className="p-3.5 rounded-xl bg-background/60 border border-border/70">
                <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-muted-foreground mb-1">
                  <Sparkles className="h-3 w-3" />
                  Bio
                </div>
                <p className="text-sm text-foreground leading-relaxed">{statusMessage}</p>
              </div>
            )}

            <div className="p-3.5 rounded-xl bg-background/60 border border-border/70 flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <AtSign className="h-4 w-4" />
                Handle
              </div>
              <span className="text-sm font-medium text-foreground">@{username}</span>
            </div>

            <div className="p-3.5 rounded-xl bg-background/60 border border-border/70 flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <MessageSquare className="h-4 w-4" />
                Messages
              </div>
              <span className="text-sm font-medium text-foreground tabular-nums">
                {messageCount}
              </span>
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-border/70">
          <Button
            variant={isBlocked ? 'outline' : 'destructive'}
            onClick={handleBlockToggle}
            className="w-full rounded-xl"
          >
            {isBlocked ? (
              <>
                <UserCheck className="mr-2 h-4 w-4" />
                Unblock @{username}
              </>
            ) : (
              <>
                <UserX className="mr-2 h-4 w-4" />
                Block @{username}
              </>
            )}
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
