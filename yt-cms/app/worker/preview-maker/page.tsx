"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { generateWithGemini } from "@/lib/gemini";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Sparkles, Copy, Check, CheckCircle, ExternalLink } from "lucide-react";

interface Task {
  id: string;
  number: number;
  niche: string;
  language: string;
  status: string;
  story?: string;
  title?: string;
  drive_preview_url?: string;
  channels?: { name: string };
}

export default function PreviewMakerPage() {
  const searchParams = useSearchParams();
  const taskId = searchParams.get("task");

  const [tasks, setTasks] = useState<Task[]>([]);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [thumbnailPrompts, setThumbnailPrompts] = useState("");
  const [previewUrl, setPreviewUrl] = useState("");
  const [loadingPrompts, setLoadingPrompts] = useState(false);
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const [worker, setWorker] = useState<{ id: string } | null>(null);

  useEffect(() => {
    const load = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { data: w } = await supabase.from("workers").select("id").eq("auth_id", user.id).single();
      if (!w) return;
      setWorker(w);

      const { data } = await supabase
        .from("tasks")
        .select("id,number,niche,language,status,story,title,drive_preview_url,channels(name)")
        .eq("preview_worker_id", w.id)
        .in("status", ["video_done", "preview_done"])
        .order("number", { ascending: false });

      const t = (data || []) as unknown as Task[];
      setTasks(t);
      if (taskId) {
        const found = t.find(x => x.id === taskId);
        if (found) selectTask(found);
      }
    };
    load();
  }, [taskId]);

  const selectTask = (task: Task) => {
    setSelectedTask(task);
    setThumbnailPrompts("");
    setPreviewUrl(task.drive_preview_url || "");
  };

  const generateThumbnailPrompts = async () => {
    if (!selectedTask) return;
    setLoadingPrompts(true);
    try {
      const { data } = await supabase
        .from("prompts")
        .select("content")
        .eq("type", "thumbnail")
        .limit(1)
        .single();

      const prompt = `${data?.content || "Згенеруй детальний опис для обкладинки YouTube відео."}\n\nНазва відео: ${selectedTask.title || "без назви"}\nІсторія: ${selectedTask.story?.slice(0, 500) || "немає"}\nНіша: ${selectedTask.niche}\nМова: ${selectedTask.language}\n\nЗгенеруй:\n1. Текст для обкладинки (короткий, чіпляючий, мовою ${selectedTask.language})\n2. Детальний промпт для AI-генератора зображень (англійською)\n3. Колірна схема та стиль`;
      const result = await generateWithGemini(prompt);
      setThumbnailPrompts(result);
    } catch (e) {
      alert("Помилка: " + (e instanceof Error ? e.message : ""));
    } finally {
      setLoadingPrompts(false);
    }
  };

  const handleCopy = async () => {
    if (!thumbnailPrompts) return;
    await navigator.clipboard.writeText(thumbnailPrompts);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDone = async () => {
    if (!selectedTask) return;
    setSaving(true);
    await supabase.from("tasks").update({
      drive_preview_url: previewUrl || null,
      status: "preview_done",
      updated_at: new Date().toISOString(),
    }).eq("id", selectedTask.id);

    await supabase.from("task_logs").insert({
      task_id: selectedTask.id,
      worker_id: worker?.id,
      action: "preview_done",
    });

    setSaving(false);
    alert("✅ Прев'ю позначено як готове!");
    setSelectedTask(prev => prev ? { ...prev, status: "preview_done" } : null);
  };

  const isDone = selectedTask?.status === "preview_done";

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fade-in">
      <div>
        <h1 className="text-xl font-bold text-[#f0f0f8]">Прев'ю / Обкладинка</h1>
        <p className="text-sm text-[#55556a] mt-0.5">Генерація промптів та завантаження обкладинки</p>
      </div>

      {/* Task selector */}
      <div className="bg-[#16161f] border border-[#2a2a3a] rounded-xl p-4">
        <p className="text-xs text-[#55556a] uppercase tracking-wider font-medium mb-3">Обери задачу</p>
        {tasks.length === 0 ? (
          <p className="text-sm text-[#55556a]">Немає задач для прев'ю. Чекай поки відеомейкер здасть відео.</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {tasks.map(t => (
              <button key={t.id} onClick={() => selectTask(t)}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-all border ${selectedTask?.id === t.id ? "bg-[#f97316] border-[#f97316] text-white" : "bg-[#111118] border-[#2a2a3a] text-[#8888aa] hover:text-[#f0f0f8]"}`}>
                <span className="font-mono">#{t.number}</span>
                <span>{t.niche}</span>
                <span className="opacity-60">{t.language}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {selectedTask && (
        <>
          {/* Task info */}
          <div className="bg-[#111118] border border-[#2a2a3a] rounded-xl p-4">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-[#f97316]/15 flex items-center justify-center text-[#f97316] text-sm font-bold font-mono flex-shrink-0">#{selectedTask.number}</div>
              <div className="flex-1">
                {selectedTask.title && (
                  <p className="text-sm font-semibold text-[#f0f0f8] mb-1">{selectedTask.title}</p>
                )}
                <p className="text-xs text-[#8888aa]">Ніша: {selectedTask.niche} • Мова: {selectedTask.language}</p>
                {selectedTask.story && (
                  <p className="text-xs text-[#55556a] mt-2 leading-relaxed">{selectedTask.story.slice(0, 200)}...</p>
                )}
              </div>
              {isDone && (
                <div className="flex items-center gap-1.5 text-green-400 text-xs font-medium">
                  <CheckCircle size={14} /> Готово
                </div>
              )}
            </div>
          </div>

          {/* Thumbnail prompts */}
          <div className="bg-[#16161f] border border-[#2a2a3a] rounded-xl p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <p className="text-sm font-semibold text-[#f0f0f8]">Промпти для обкладинки</p>
                <p className="text-xs text-[#55556a] mt-0.5">AI генерує текст та промпт для генератора зображень</p>
              </div>
              <div className="flex gap-2">
                {thumbnailPrompts && (
                  <button onClick={handleCopy} className="p-1.5 rounded hover:bg-[#2a2a3a] text-[#8888aa] hover:text-[#f0f0f8] transition-all">
                    {copied ? <Check size={15} className="text-green-400" /> : <Copy size={15} />}
                  </button>
                )}
                <Button onClick={generateThumbnailPrompts} loading={loadingPrompts} size="sm" disabled={isDone}>
                  <Sparkles size={14} /> Згенерувати промпти
                </Button>
              </div>
            </div>
            {thumbnailPrompts ? (
              <div className="bg-[#111118] rounded-lg p-4 border border-[#2a2a3a]">
                <pre className="text-sm text-[#f0f0f8] whitespace-pre-wrap leading-relaxed font-sans">{thumbnailPrompts}</pre>
              </div>
            ) : (
              <div className="bg-[#111118] rounded-lg p-8 border border-dashed border-[#2a2a3a] text-center">
                <p className="text-sm text-[#55556a]">Натисни «Згенерувати промпти» для отримання інструкцій</p>
              </div>
            )}
          </div>

          {/* Drive URL */}
          <div className="bg-[#16161f] border border-[#2a2a3a] rounded-xl p-5">
            <p className="text-sm font-semibold text-[#f0f0f8] mb-3">Посилання на обкладинку (Google Drive)</p>
            <div className="flex gap-3">
              <Input
                placeholder="https://drive.google.com/file/d/..."
                value={previewUrl}
                onChange={e => setPreviewUrl(e.target.value)}
                className="flex-1"
                disabled={isDone}
              />
              {previewUrl && (
                <a href={previewUrl} target="_blank" rel="noreferrer"
                  className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#111118] border border-[#2a2a3a] text-[#8888aa] hover:text-[#f0f0f8] text-sm transition-all">
                  <ExternalLink size={14} /> Відкрити
                </a>
              )}
            </div>
            <p className="text-xs text-[#55556a] mt-2">Завантаж обкладинку в Google Drive, зроби загальний доступ та вставте посилання</p>
          </div>

          {!isDone && (
            <Button onClick={handleDone} loading={saving} size="lg" className="w-full">
              <CheckCircle size={18} /> Прев'ю готове — здати задачу
            </Button>
          )}
        </>
      )}
    </div>
  );
}
