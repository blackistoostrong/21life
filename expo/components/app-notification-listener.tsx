import { useEffect } from "react";
import { useAuth } from "@/contexts/auth-context";
import { useToast } from "@/contexts/toast-context";
import { supabase } from "@/lib/supabase";
import { useLanguage } from "@/contexts/language-context";
import { localizeNotification } from "@/lib/notification-copy";
import { scopedRealtimeTopic } from '@/lib/scoped-realtime-topic';

export function AppNotificationListener() {
  const { user } = useAuth();
  const userId = user?.id;
  const { showToast } = useToast();
  const { language } = useLanguage();

  useEffect(() => {
    if (!userId) return;
    let active = true;
    const channel = supabase
      .channel(scopedRealtimeTopic('app-notifications', userId))
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "app_notifications",
          filter: `user_id=eq.${userId}`,
        },
        (event) => {
          if (!active) return;
          const item = event.new as {
            type?: "arena_invite" | "arena_member_joined" | "match_completed";
            title: string;
            body: string;
            data?: Record<string, unknown>;
          };
          const localized = localizeNotification(item, language);
          showToast(
            [localized.title, localized.body].filter(Boolean).join(" · "),
            "info",
          );
        },
      )
      .subscribe();
    return () => {
      active = false;
      void supabase.removeChannel(channel);
    };
  }, [language, showToast, userId]);

  return null;
}
