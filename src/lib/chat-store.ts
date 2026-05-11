import { create } from 'zustand';

export type AnimationState = 'idle' | 'thinking' | 'talking' | 'happy' | 'serious';

export interface SourceLink {
  title: string;
  url: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  emotion?: string;
  timestamp: Date;
  audioUrl?: string;
  sources?: SourceLink[];
}

interface ChatState {
  messages: ChatMessage[];
  animationState: AnimationState;
  isTyping: boolean;
  isSpeaking: boolean;
  sessionId: string;
  mousePosition: { x: number; y: number };
  mouthOpen: number;
  sidebarOpen: boolean;
  audioEnabled: boolean;
  bookmarks: string[]; // message IDs that are bookmarked

  // Actions
  addMessage: (message: Omit<ChatMessage, 'id' | 'timestamp'>) => void;
  setAnimationState: (state: AnimationState) => void;
  setIsTyping: (typing: boolean) => void;
  setIsSpeaking: (speaking: boolean) => void;
  setMousePosition: (pos: { x: number; y: number }) => void;
  setMouthOpen: (open: number) => void;
  setSidebarOpen: (open: boolean) => void;
  setAudioEnabled: (enabled: boolean) => void;
  toggleBookmark: (messageId: string) => void;
  clearMessages: () => void;
}

export const useChatStore = create<ChatState>((set) => ({
  messages: [],
  animationState: 'idle',
  isTyping: false,
  isSpeaking: false,
  sessionId: crypto.randomUUID(),
  mousePosition: { x: 0, y: 0 },
  mouthOpen: 0,
  sidebarOpen: false,
  audioEnabled: true,
  bookmarks: [],

  addMessage: (message) =>
    set((state) => ({
      messages: [
        ...state.messages,
        {
          ...message,
          id: crypto.randomUUID(),
          timestamp: new Date(),
        },
      ],
    })),

  setAnimationState: (animationState) => set({ animationState }),
  setIsTyping: (isTyping) => set({ isTyping }),
  setIsSpeaking: (isSpeaking) => set({ isSpeaking }),
  setMousePosition: (mousePosition) => set({ mousePosition }),
  setMouthOpen: (mouthOpen) => set({ mouthOpen }),
  setSidebarOpen: (sidebarOpen) => set({ sidebarOpen }),
  setAudioEnabled: (audioEnabled) => set({ audioEnabled }),
  toggleBookmark: (messageId) =>
    set((state) => {
      const isBookmarked = state.bookmarks.includes(messageId);
      return {
        bookmarks: isBookmarked
          ? state.bookmarks.filter((id) => id !== messageId)
          : [...state.bookmarks, messageId],
      };
    }),
  clearMessages: () => set({ messages: [], sessionId: crypto.randomUUID(), bookmarks: [] }),
}));
