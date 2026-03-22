"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { StatCard, Card, Badge } from "@/components/ui/Card";
import { getStatusColor, getStatusLabel, formatDate } from "@/lib/utils";
import { ListTodo, CheckCircle, Clock, Youtube, Users, TrendingUp } from "lucide-react";

interface Stats {
  total: number;
  new: number;
  video_done: number;
  preview_done: number;
  published: number;
  workers_count: number;
}

interface RecentTask {
  id: string;
  number: number;
  niche: string;
  language: string;
  status: string;
  updated_at: string;
  channels?: { name: string };
}

export default function AdminDashboard() {
  const [stats, setStats] = useState<Stats>({ total: 0, new: 0, video_done: 0, preview_done: 0, published: 0, workers_count: 0 });
  const [recent, setRecent] = useState<RecentTask[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      const [tasksRes, workersRes, recentRes] = await Promise.all([
        supabase.from("tasks").select("status"),
        supabase.from("workers").select("id").eq("is_active", true).neq("role", "admin"),
        supabase.from("tasks").select("id,number,niche,language,status,updated_at,channels(name)").order("updated_at", { ascending: false }).limit(8),
      ]);

      const tasks = tasksRes.data || [];
      setStats({
        total: tasks.length,
        new: tasks.filter(t => t.status === "new").length,
        video_done: tasks.filter(t => t.status === "video_done").length,
        preview_done: tasks.filter(t => t.status === "preview_done").length,
        published: tasks.filter(t => t.status === "published").length,
        workers_count: workersRes.data?.length || 0,
      });
      setRecent((recentRes.data || []) as unknown as RecentTask[]);
      setLoading(false);
    };
    load();

    // Realtime updates
    const channel = supabase.channel("tasks-changes")
      .on("postgres_changes", { event: "*", schema: "public", table: "tasks" }, load)
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-6 h-6 border-2 border-[#f97316] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const publishRate = stats.total > 0 ? Math.round((stats.published / stats.total) * 100) : 0;

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-fade-in">
      <div>
        <h1 className="text-xl font-bold text-[#f0f0f8]">Дашборд</h1>
        <p className="text-sm text-[#55556a] mt-0.5">Загальна статистика системи</p>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <StatCard label="Всього задач" value={stats.total} icon={<ListTodo size={20} />} color="#f97316" />
        <StatCard label="Нові" value={stats.new} icon={<Clock size={20} />} color="#3b82f6" />
        <StatCard label="Відео готово" value={stats.video_done} icon={<TrendingUp size={20} />} color="#a855f7" />
        <StatCard label="Прев'ю готово" value={stats.preview_done} icon={<CheckCircle size={20} />} color="#f59e0b" />
        <StatCard label="Опубліковано" value={stats.published} icon={<Youtube size={20} />} color="#22c55e" />
        <StatCard label="Воркерів" value={stats.workers_count} icon={<Users size={20} />} color="#06b6d4" />
      </div>

      {/* Progress bar */}
      <Card>
        <div className="flex items-center justify-between mb-3">
          <span className="text-sm font-medium text-[#f0f0f8]">Прогрес публікацій</span>
          <span className="text-sm font-bold text-[#f97316]">{publishRate}%</span>
        </div>
        <div className="h-2 bg-[#2a2a3a] rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-[#f97316] to-[#f59e0b] rounded-full transition-all duration-700"
            style={{ width: `${publishRate}%` }}
          />
        </div>
        <div className="flex justify-between mt-2 text-xs text-[#55556a]">
          <span>{stats.published} опубліковано</span>
          <span>{stats.total - stats.published} в роботі</span>
        </div>
      </Card>

      {/* Recent tasks */}
      <div>
        <h2 className="text-sm font-semibold text-[#8888aa] uppercase tracking-wider mb-3">Останні задачі</h2>
        <div className="bg-[#16161f] border border-[#2a2a3a] rounded-xl overflow-hidden">
          {recent.length === 0 ? (
            <div className="py-12 text-center text-[#55556a] text-sm">Задач поки немає</div>
          ) : (
            <table className="w-full">
              <thead>
                <tr className="border-b border-[#2a2a3a]">
                  {["#", "Ніша", "Мова", "Канал", "Статус", "Оновлено"].map(h => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-medium text-[#55556a] uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {recent.map((task, i) => (
                  <tr key={task.id} className={`border-b border-[#2a2a3a] hover:bg-[#1c1c28] transition-colors ${i === recent.length - 1 ? "border-0" : ""}`}>
                    <td className="px-4 py-3 text-sm font-mono font-bold text-[#f97316]">#{task.number}</td>
                    <td className="px-4 py-3 text-sm text-[#f0f0f8]">{task.niche}</td>
                    <td className="px-4 py-3 text-sm text-[#8888aa]">{task.language}</td>
                    <td className="px-4 py-3 text-sm text-[#8888aa]">{task.channels?.name || "—"}</td>
                    <td className="px-4 py-3">
                      <Badge label={getStatusLabel(task.status)} color={getStatusColor(task.status)} />
                    </td>
                    <td className="px-4 py-3 text-xs text-[#55556a]">{formatDate(task.updated_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
