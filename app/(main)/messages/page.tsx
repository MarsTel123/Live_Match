"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import Header from "../../components/Header";
import EmptyState from "../../components/EmptyState";
import { MessageCircle, Building2, ChevronRight } from "lucide-react";

interface Conversation {
  id: string;
  interestMatchId: string;
  stage: string;
  otherUser: {
    id: string;
    name: string;
    photos: string[];
    userType: string;
  } | null;
  house: {
    id: string;
    formattedAddress: string;
    rent: number;
    photo: string | null;
  } | null;
  lastMessage: {
    content: string;
    senderId: string;
    createdAt: string;
  } | null;
  unreadCount: number;
  lastMessageAt: string | null;
  createdAt: string;
}

export default function MessagesPage() {
  const router = useRouter();
  const { data: session } = useSession();
  const currentUserId = session?.user?.id;

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function loadConversations() {
      setIsLoading(true);
      try {
        const res = await fetch("/api/conversations");
        if (!res.ok) throw new Error("Failed to fetch");
        const data = await res.json();
        setConversations(data.conversations || []);
      } catch (err) {
        console.error("Failed to load conversations:", err);
      } finally {
        setIsLoading(false);
      }
    }
    loadConversations();
  }, []);

  const formatTime = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins}m`;
    if (diffHours < 24) return `${diffHours}h`;
    if (diffDays < 7) return `${diffDays}d`;
    return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  };

  const truncateMessage = (content: string, maxLength = 50) => {
    if (content.length <= maxLength) return content;
    return content.substring(0, maxLength) + "...";
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col">
        <Header title="Messages" />
        <main className="flex-1 flex items-center justify-center">
          <motion.div
            className="w-10 h-10 border-2 border-purple-400/30 border-t-purple-400 rounded-full"
            animate={{ rotate: 360 }}
            transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
          />
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Header title="Messages" />

      <main className="flex-1 px-4 py-4">
        {conversations.length > 0 ? (
          <div className="space-y-2">
            <AnimatePresence>
              {conversations.map((conversation, index) => {
                const { otherUser, house, lastMessage, unreadCount } =
                  conversation;
                if (!otherUser) return null;

                const isUnread = unreadCount > 0;
                const lastMessagePreview = lastMessage
                  ? lastMessage.senderId === currentUserId
                    ? `You: ${truncateMessage(lastMessage.content)}`
                    : truncateMessage(lastMessage.content)
                  : "No messages yet. Say hello!";
                const timeStr = lastMessage
                  ? formatTime(lastMessage.createdAt)
                  : formatTime(conversation.createdAt);

                return (
                  <motion.button
                    key={conversation.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                    onClick={() => router.push(`/chat/${conversation.id}`)}
                    className="w-full flex items-center gap-3 p-3 rounded-2xl hover:bg-dark-700/50 transition-colors text-left"
                  >
                    {/* Avatar */}
                    <div className="relative shrink-0">
                      {otherUser.photos?.[0] ? (
                        <img
                          src={otherUser.photos[0]}
                          alt={otherUser.name}
                          className="w-14 h-14 rounded-full object-cover"
                        />
                      ) : (
                        <div className="w-14 h-14 rounded-full bg-purple-600/20 border border-purple-500/30 flex items-center justify-center">
                          <span className="text-xl font-semibold text-purple-400">
                            {otherUser.name?.charAt(0)?.toUpperCase() || "?"}
                          </span>
                        </div>
                      )}
                      {isUnread && (
                        <span className="absolute -top-0.5 -right-0.5 w-5 h-5 bg-purple-500 rounded-full flex items-center justify-center text-[10px] font-bold text-white border-2 border-dark-900">
                          {unreadCount > 9 ? "9+" : unreadCount}
                        </span>
                      )}
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-0.5">
                        <h3
                          className={`font-semibold truncate ${isUnread ? "text-slate-100" : "text-slate-300"}`}
                        >
                          {otherUser.name}
                        </h3>
                        <span
                          className={`text-xs shrink-0 ml-2 ${isUnread ? "text-purple-400 font-medium" : "text-slate-500"}`}
                        >
                          {timeStr}
                        </span>
                      </div>

                      {house && (
                        <div className="flex items-center gap-1 mb-0.5">
                          <Building2
                            size={11}
                            className="text-slate-500 shrink-0"
                          />
                          <p className="text-xs text-slate-500 truncate">
                            {house.formattedAddress} &middot; $
                            {house.rent?.toLocaleString()}/mo
                          </p>
                        </div>
                      )}

                      <p
                        className={`text-sm truncate ${isUnread ? "text-slate-200 font-medium" : "text-slate-500"}`}
                      >
                        {lastMessagePreview}
                      </p>
                    </div>

                    {/* Chevron */}
                    <ChevronRight
                      size={18}
                      className="text-slate-600 shrink-0"
                    />
                  </motion.button>
                );
              })}
            </AnimatePresence>
          </div>
        ) : (
          <EmptyState
            icon={<MessageCircle size={40} />}
            title="No messages yet"
            description="When a landlord approves your interest or you approve a student, you can start messaging here."
          />
        )}
      </main>
    </div>
  );
}
