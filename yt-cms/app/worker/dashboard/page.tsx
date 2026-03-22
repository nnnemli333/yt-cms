"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { Badge } from "@/components/ui/Card";
import { getStatusColor, getStatusLabel, formatDate } from "@/lib/utils";
import { CheckCircle, Clock, Film, Image, Globe } from "lucide-react";

interface Task {
  id: string;
  number: number;
  niche: string;
  language: string;
  status: string;
  updated_at: string;
  created_at: string;
  channels?: { name: string };
  drive_video_url?: string;
  drive_preview_url?: string;
}

export default function WorkerDashboard() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [worker, setWorker] = useState<{ id: string; role: string; name: string } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: w } = await supabase.from("workers").select("id,role,name").eq("auth_id", user.id).single();
      if (!w) return;
      setWorker(w);

      // Fetch tasks assigned to this worker based on role
      const fieldMap: Record<string, string> = {
        video_maker: "video_worker_id",
        preview_maker: "preview_worker_id",
        publisher: "publisher_id",
      };
      const field = fieldMap[w.role];
      if (!field) { setLoading(false); return; }

      const { data: taskData } = await supabase
        .from("tasks")
        .select("id,number,niche,language,status,updated_at,created_at,drive_video_url,drive_preview_url,channels(name)")
        .eq(field, w.id)
        .order("number", { ascending: false });

      setTasks((taskData || []) as unknown as Task[]);
      setLoading(false);
    };

    load();

    const ch = supabase.channel("worker-tasks")
      .on("postgres_changes", { event: "*", schema: "public", table: "tasks" }, load)
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, []);

  const myActive = tasks.filter(t => t.status !== "published");
  const myDone = tasks.filter(t => t.status === "published");

  const roleIcons: Record<string, React.ReactNode> = {
    video_maker: <Film size={16} />,
    preview_maker: <Image size={16} />,
    publisher: <Globe size={16} />,
  };

  if (loading) {
    return <div className="flex items-center justify-center h-64"><div className="w-6 h-6 border-2 border-[#f97316] border-t-transparent rounded-full animate-spin" /></div>;
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fade-in">
      <div>
        <h1 className="text-xl font-bold text-[#f0f0f8]">Мої задачі</h1>
        <p className="text-sm text-[#55556a] mt-0.5">Вітаю, {worker?.name}! У тебе {myActive.length} активних задач.</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-[#16161f] border border-[#2a2a3a] rounded-xl p-4 text-center">
          <p className="text-2xl font-bold text-[#f0f0f8]">{myActive.length}</p>
          <p className="text-sm text-[#55556a] mt-0.5">Активних</p>
        </div>
        <div className="bg-[#16161f] border border-[#2a2a3a] rounded-xl p-4 text-center">
          <p className="text-2xl font-bold text-[#22c55e]">{myDone.length}</p>
          <p className="text-sm text-[#55556a] mt-0.5">Опубліковано</p>
        </div>
        <div className="bg-[#16161f] border border-[#2a2a3a] rounded-xl p-4 text-center">
          <p className="text-2xl font-bold text-[#f97316]">{tasks.length}</p>
          <p className="text-sm text-[#55556a] mt-0.5">Всього</p>
        </div>
      </div>

      {/* Active tasks */}
      {myActive.length > 0 && (
        <div>
          <div className="flex items-center gap-2 mb-3">
            <Clock size={15} className="text-[#f97316]" />
            <h2 className="text-sm font-semibold text-[#8888aa] uppercase tracking-wider">В роботі</h2>
          </div>
          <div className="space-y-2">
            {myActive.map(task => (
              <div key={task.id} className="bg-[#16161f] border border-[#2a2a3a] rounded-xl p-4 hover:border-[#f97316]/30 transition-all">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-[#f97316]/15 flex items-center justify-center text-[#f97316] font-bold text-sm font-mono">
                      #{task.number}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-semibold text-[#f0f0f8]">{task.niche}</p>
                        <span className="text-xs px-1.5 py-0.5 rounded bg-[#2a2a3a] text-[#8888aa]">{task.language}</span>
                        {task.channels?.name && <span className="text-xs text-[#55556a]">{task.channels.name}</span>}
                      </div>
                      <p className="text-xs text-[#55556a] mt-0.5">Оновлено: {formatDate(task.updated_at)}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge label={getStatusLabel(task.status)} color={getStatusColor(task.status)} />
                    {worker?.role && (
                      <a
                        href={`/worker/${worker.role.replace("_", "-")}?task=${task.id}`}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#f97316] hover:bg-[#ea6c0a] text-white text-xs font-medium transition-all"
                      >
                        {roleIcons[worker.role]}
                        Відкрити
                      </a>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Done tasks */}
      {myDone.length > 0 && (
        <div>
          <div className="flex items-center gap-2 mb-3">
            <CheckCircle size={15} className="text-[#22c55e]" />
            <h2 className="text-sm font-semibold text-[#8888aa] uppercase tracking-wider">Виконані</h2>
          </div>
          <div className="space-y-2">
            {myDone.slice(0, 5).map(task => (
              <div key={task.id} className="bg-[#16161f] border border-[#2a2a3a] rounded-xl p-3 opacity-60 hover:opacity-80 transition-all">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-mono font-bold text-[#55556a]">#{task.number}</span>
                    <span className="text-sm text-[#8888aa]">{task.niche}</span>
                    <span className="text-xs text-[#55556a]">{task.language}</span>
                  </div>
                  <Badge label="Опубліковано" color="#22c55e" />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tasks.length === 0 && (
        <div className="py-16 text-center bg-[#16161f] border border-[#2a2a3a] rounded-xl">
          <p className="text-[#55556a] text-sm">Задач поки немає</p>
          <p className="text-[#3a3a4a] text-xs mt-1">Адмін призначить тобі задачі незабаром</p>
        </div>
      )}
    </div>
  );
}
