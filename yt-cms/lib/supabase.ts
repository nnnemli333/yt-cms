import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Types
export type UserRole = "admin" | "video_maker" | "preview_maker" | "publisher";

export interface Worker {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  is_active: boolean;
  created_at: string;
  permissions: {
    video_maker?: boolean;
    preview_maker?: boolean;
    publisher?: boolean;
    voiceover?: boolean;
  };
}

export interface Task {
  id: string;
  number: number;
  niche: string;
  language: string;
  channel_id: string;
  status: "new" | "video_done" | "preview_done" | "published";
  video_worker_id?: string;
  preview_worker_id?: string;
  publisher_id?: string;
  drive_video_url?: string;
  drive_preview_url?: string;
  youtube_url?: string;
  story?: string;
  veo_prompts?: string;
  title?: string;
  description?: string;
  created_at: string;
  updated_at: string;
  channels?: { name: string };
  video_worker?: { name: string };
  preview_worker?: { name: string };
  publisher?: { name: string };
}

export interface Channel {
  id: string;
  name: string;
  youtube_id?: string;
  niche?: string;
  language?: string;
  is_active: boolean;
}

export interface Niche {
  id: string;
  name: string;
  color: string;
}

export interface Prompt {
  id: string;
  type: "story" | "veo" | "title" | "description" | "voiceover" | "thumbnail";
  label: string;
  content: string;
  niche?: string;
  language?: string;
  updated_at: string;
}

export interface ElevenlabsKey {
  id: string;
  label: string;
  api_key: string;
  voice_id: string;
  is_active: boolean;
  requests_count: number;
}
