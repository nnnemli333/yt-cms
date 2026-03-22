"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { formatDate } from "@/lib/utils";
import { ExternalLink, CheckCircle, Youtube, Image, Film } from "lucide-react";

interface Task {
  id: string;
  number: number;
  niche: string;
  language: string;
  status: string;
  title?: string;
  description?: string;
  drive_video_url?: string;
  drive_preview_url?: string;
  youtube_url?: string;
  updated_at: string;
  channels?: { name: string };
}

export default function PublisherPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [worker, setWorker] = useState<{ id: string } | null>(null);
  const [youtubeUrls, setYoutubeUrls] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState<string | null>(null);
  const [filter, setFilter] = useState<"ready" | "done">("ready");

  const load = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { data: w } = await supabase.from("workers").select("id").eq("auth_id", user.id).single();
    if (!w) return;
    setWorker(w);

    const { data } = await supabase
      .from("tasks")
      .select("id,number,niche,language,status,title,description,drive_video_url,drive_preview_url,youtube_url,updated_at,channels(name)")
      .eq("publisher_id", w.id)
      .in("status", ["preview_done", "published"])
      .order("number", { ascending: false });

    setTasks((data || []) as unknown as Task[]);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const handleMarkPublished = async (task: Task) => {
    setSaving(task.id);
    const youtubeUrl = youtubeUrls[task.id] || task.youtube_url;

    await supabase.from("tasks").update({
      status: "published",
      youtube_url: youtubeUrl || null,
      updated_at: new Date().toISOString(),
    }).eq("id", task.id);

    await supabase.from("task_logs").insert({
      task_id: task.id,
      worker_id: worker?.id,
      action: "published",
    });

    setSaving(null);
    load();
  };

  const ready = tasks.filter(t => t.status === "preview_done");
  const done = tasks.filter(t => t.status === "published");
  const displayed = filter === "ready" ? ready : done;

  if (loading) {
    return <div className="flex items-center justify-center h-64"><div className="w-6 h-6 border-2 border-[#f97316] border-t-transparent rounded-full animate-spin" /></div>;
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fade-in">
      <div>
        <h1 className="text-xl font-bold text-[#f0f0f8]">Публікація</h1>
        <p className="text-sm text-[#55556a] mt-0.5">Відео готові до публікації на YouTube</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-[#16161f] border border-[#2a2a3a] rounded-xl p-4 text-center">
          <p className="text-3xl font-bold text-[#f59e0b]">{ready.length}</p>
          <p className="text-sm text-[#55556a] mt-1">Готові до публікації</p>
        </div>
        <div className="bg-[#16161f] border border-[#2a2a3a] rounded-xl p-4 text-center">
          <p className="text-3xl font-bold text-[#22c55e]">{done.length}</p>
          <p className="text-sm text-[#55556a] mt-1">Опубліковано</p>
        </div>
      </div>

      {/* Filter */}
      <div className="flex items-center gap-1 bg-[#16161f] border border-[#2a2a3a] rounded-lg p-1 w-fit">
        <button onClick={() => setFilter("ready")} className={`px-4 py-1.5 rounded-md text-sm font-medium transition-all ${filter === "ready" ? "bg-[#f97316] text-white" : "text-[#8888aa] hover:text-[#f0f0f8]"}`}>
          Готові ({ready.length})
        </button>
        <button onClick={() => setFilter("done")} className={`px-4 py-1.5 rounded-md text-sm font-medium transition-all ${filter === "done" ? "bg-[#f97316] text-white" : "text-[#8888aa] hover:text-[#f0f0f8]"}`}>
          Опубліковані ({done.length})
        </button>
      </div>

      {/* Task list */}
      {displayed.length === 0 ? (
        <div className="py-16 text-center bg-[#16161f] border border-[#2a2a3a] rounded-xl">
          <p className="text-[#55556a] text-sm">
            {filter === "ready" ? "Немає відео для публікації. Чекай поки прев'юмейкер здасть роботу." : "Ще немає опублікованих відео."}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {displayed.map(task => (
            <div key={task.id} className={`bg-[#16161f] border rounded-xl p-5 transition-all ${task.status === "published" ? "border-green-500/20" : "border-[#f59e0b]/30 hover:border-[#f59e0b]/50"}`}>
              <div className="flex items-start justify-between gap-4 mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-[#f97316]/15 flex items-center justify-center text-[#f97316] font-bold text-sm font-mono flex-shrink-0">
                    #{task.number}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[#f0f0f8]">{task.title || `${task.niche} • ${task.language}`}</p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-xs text-[#8888aa]">{task.niche}</span>
                      <span className="text-xs text-[#55556a]">•</span>
                      <span className="text-xs text-[#8888aa]">{task.language}</span>
                      {task.channels?.name && <>
                        <span className="text-xs text-[#55556a]">•</span>
                        <span className="text-xs text-[#55556a]">{task.channels.name}</span>
                      </>}
                    </div>
                  </div>
                </div>
                {task.status === "published" && (
                  <div className="flex items-center gap-1.5 text-green-400 text-xs font-medium flex-shrink-0">
                    <CheckCircle size={14} /> Опубліковано
                  </div>
                )}
              </div>

              {/* Links */}
              <div className="flex flex-wrap gap-2 mb-4">
                {task.drive_video_url && (
                  <a href={task.drive_video_url} target="_blank" rel="noreferrer"
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#111118] border border-[#2a2a3a] text-[#8888aa] hover:text-[#f0f0f8] text-xs transition-all">
                    <Film size={13} className="text-[#a855f7]" /> Відео (Drive)
                  </a>
                )}
                {task.drive_preview_url && (
                  <a href={task.drive_preview_url} target="_blank" rel="noreferrer"
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#111118] border border-[#2a2a3a] text-[#8888aa] hover:text-[#f0f0f8] text-xs transition-all">
                    <Image size={13} className="text-[#f59e0b]" /> Обкладинка (Drive)
                  </a>
                )}
                {task.youtube_url && (
                  <a href={task.youtube_url} target="_blank" rel="noreferrer"
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#111118] border border-green-500/20 text-green-400 text-xs transition-all hover:bg-green-500/10">
                    <Youtube size={13} /> YouTube
                  </a>
                )}
              </div>

              {/* Description preview */}
              {task.description && (
                <div className="bg-[#111118] rounded-lg p-3 border border-[#2a2a3a] mb-4">
                  <p className="text-xs text-[#55556a] mb-1">Опис для YouTube</p>
                  <p className="text-xs text-[#8888aa] leading-relaxed line-clamp-3">{task.description}</p>
                </div>
              )}

              {/* Publish action */}
              {task.status === "preview_done" && (
                <div className="space-y-3">
                  <Input
                    placeholder="https://youtube.com/watch?v=... (після публікації)"
                    value={youtubeUrls[task.id] || ""}
                    onChange={e => setYoutubeUrls(u => ({ ...u, [task.id]: e.target.value }))}
                  />
                  <Button
                    onClick={() => handleMarkPublished(task)}
                    loading={saving === task.id}
                    size="lg"
                    className="w-full"
                  >
                    <Youtube size={16} /> Опубліковано на YouTube ✓
                  </Button>
                </div>
              )}

              {task.status === "published" && (
                <p className="text-xs text-[#55556a]">Опубліковано: {formatDate(task.updated_at)}</p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
