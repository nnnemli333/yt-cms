"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { generateWithGemini } from "@/lib/gemini";
import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/Input";
import { Sparkles, Copy, Check, CheckCircle, ChevronDown } from "lucide-react";

interface Task {
  id: string;
  number: number;
  niche: string;
  language: string;
  status: string;
  story?: string;
  veo_prompts?: string;
  title?: string;
  description?: string;
  channels?: { name: string };
}

export default function VideoMakerPage() {
  const searchParams = useSearchParams();
  const taskId = searchParams.get("task");

  const [tasks, setTasks] = useState<Task[]>([]);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [story, setStory] = useState("");
  const [veoPrompts, setVeoPrompts] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [loadingStory, setLoadingStory] = useState(false);
  const [loadingVeo, setLoadingVeo] = useState(false);
  const [loadingTitle, setLoadingTitle] = useState(false);
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);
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
        .select("id,number,niche,language,status,story,veo_prompts,title,description,channels(name)")
        .eq("video_worker_id", w.id)
        .neq("status", "published")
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
    setStory(task.story || "");
    setVeoPrompts(task.veo_prompts || "");
    setTitle(task.title || "");
    setDescription(task.description || "");
  };

  const getPrompt = async (type: string) => {
    const { data } = await supabase
      .from("prompts")
      .select("content")
      .eq("type", type)
      .or(`niche.eq.${selectedTask?.niche},niche.is.null`)
      .or(`language.eq.${selectedTask?.language},language.is.null`)
      .order("niche", { ascending: false })
      .limit(1)
      .single();
    return data?.content || "";
  };

  const generateStory = async () => {
    if (!selectedTask) return;
    setLoadingStory(true);
    try {
      const basePrompt = await getPrompt("story");
      const prompt = `${basePrompt}\n\nНіша: ${selectedTask.niche}\nМова: ${selectedTask.language}\n\nЗгенеруй захоплюючу коротку відео-історію.`;
      const result = await generateWithGemini(prompt);
      setStory(result);
    } catch (e) {
      alert("Помилка генерації: " + (e instanceof Error ? e.message : "невідома"));
    } finally {
      setLoadingStory(false);
    }
  };

  const generateVeoPrompts = async () => {
    if (!selectedTask || !story) return;
    setLoadingVeo(true);
    try {
      const basePrompt = await getPrompt("veo");
      const prompt = `${basePrompt}\n\nІсторія:\n${story}\n\nНіша: ${selectedTask.niche}\n\nЗгенеруй промпти для Veo для кожної сцени.`;
      const result = await generateWithGemini(prompt);
      setVeoPrompts(result);
    } catch (e) {
      alert("Помилка генерації Veo промптів: " + (e instanceof Error ? e.message : ""));
    } finally {
      setLoadingVeo(false);
    }
  };

  const generateTitle = async () => {
    if (!selectedTask || !story) return;
    setLoadingTitle(true);
    try {
      const [titlePrompt, descPrompt] = await Promise.all([getPrompt("title"), getPrompt("description")]);
      const [titleResult, descResult] = await Promise.all([
        generateWithGemini(`${titlePrompt}\n\nІсторія: ${story}\nМова: ${selectedTask.language}`),
        generateWithGemini(`${descPrompt}\n\nІсторія: ${story}\nМова: ${selectedTask.language}`),
      ]);
      setTitle(titleResult);
      setDescription(descResult);
    } catch (e) {
      alert("Помилка: " + (e instanceof Error ? e.message : ""));
    } finally {
      setLoadingTitle(false);
    }
  };

  const handleCopy = async (text: string, key: string) => {
    await navigator.clipboard.writeText(text);
    setCopied(key);
    setTimeout(() => setCopied(null), 2000);
  };

  const handleDone = async () => {
    if (!selectedTask) return;
    setSaving(true);
    await supabase.from("tasks").update({
      story,
      veo_prompts: veoPrompts,
      title,
      description,
      status: "video_done",
      updated_at: new Date().toISOString(),
    }).eq("id", selectedTask.id);

    // Log action
    await supabase.from("task_logs").insert({
      task_id: selectedTask.id,
      worker_id: worker?.id,
      action: "video_done",
    });

    setSaving(false);
    setSelectedTask(prev => prev ? { ...prev, status: "video_done" } : null);
    alert("✅ Відео позначено як готове!");
  };

  const isDone = selectedTask?.status === "video_done" || selectedTask?.status === "preview_done" || selectedTask?.status === "published";

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fade-in">
      <div>
        <h1 className="text-xl font-bold text-[#f0f0f8]">Генерація Відео</h1>
        <p className="text-sm text-[#55556a] mt-0.5">Генерація історії, Veo промптів та метаданих</p>
      </div>

      {/* Task selector */}
      <div className="bg-[#16161f] border border-[#2a2a3a] rounded-xl p-4">
        <p className="text-xs text-[#55556a] uppercase tracking-wider font-medium mb-3">Обери задачу</p>
        {tasks.length === 0 ? (
          <p className="text-sm text-[#55556a]">Тобі не призначено жодної задачі</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {tasks.map(t => (
              <button
                key={t.id}
                onClick={() => selectTask(t)}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-all border ${selectedTask?.id === t.id ? "bg-[#f97316] border-[#f97316] text-white" : "bg-[#111118] border-[#2a2a3a] text-[#8888aa] hover:text-[#f0f0f8] hover:border-[#3a3a4a]"}`}
              >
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
          <div className="flex items-center gap-3 px-4 py-3 bg-[#111118] border border-[#2a2a3a] rounded-xl">
            <div className="w-8 h-8 rounded-lg bg-[#f97316]/15 flex items-center justify-center text-[#f97316] text-sm font-bold font-mono">#{selectedTask.number}</div>
            <div>
              <p className="text-sm font-medium text-[#f0f0f8]">{selectedTask.niche} • {selectedTask.language}</p>
              {selectedTask.channels?.name && <p className="text-xs text-[#55556a]">{selectedTask.channels.name}</p>}
            </div>
            {isDone && (
              <div className="ml-auto flex items-center gap-1.5 text-green-400 text-xs font-medium">
                <CheckCircle size={14} /> Відео здано
              </div>
            )}
          </div>

          {/* Step 1: Story */}
          <div className="bg-[#16161f] border border-[#2a2a3a] rounded-xl p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <p className="text-sm font-semibold text-[#f0f0f8]">1. Генерація Історії</p>
                <p className="text-xs text-[#55556a] mt-0.5">AI генерує сценарій для відео</p>
              </div>
              <div className="flex gap-2">
                {story && (
                  <button onClick={() => handleCopy(story, "story")} className="p-1.5 rounded hover:bg-[#2a2a3a] text-[#8888aa] hover:text-[#f0f0f8] transition-all">
                    {copied === "story" ? <Check size={15} className="text-green-400" /> : <Copy size={15} />}
                  </button>
                )}
                <Button onClick={generateStory} loading={loadingStory} size="sm" disabled={isDone}>
                  <Sparkles size={14} /> Згенерувати
                </Button>
              </div>
            </div>
            {story ? (
              <div className="bg-[#111118] rounded-lg p-4 border border-[#2a2a3a]">
                <pre className="text-sm text-[#f0f0f8] whitespace-pre-wrap leading-relaxed font-sans">{story}</pre>
              </div>
            ) : (
              <div className="bg-[#111118] rounded-lg p-8 border border-dashed border-[#2a2a3a] text-center">
                <p className="text-sm text-[#55556a]">Натисни «Згенерувати» щоб створити історію</p>
              </div>
            )}
          </div>

          {/* Step 2: Veo prompts */}
          <div className="bg-[#16161f] border border-[#2a2a3a] rounded-xl p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <p className="text-sm font-semibold text-[#f0f0f8]">2. Промпти для Veo</p>
                <p className="text-xs text-[#55556a] mt-0.5">Промпти для кожної сцени відео</p>
              </div>
              <div className="flex gap-2">
                {veoPrompts && (
                  <button onClick={() => handleCopy(veoPrompts, "veo")} className="p-1.5 rounded hover:bg-[#2a2a3a] text-[#8888aa] hover:text-[#f0f0f8] transition-all">
                    {copied === "veo" ? <Check size={15} className="text-green-400" /> : <Copy size={15} />}
                  </button>
                )}
                <Button onClick={generateVeoPrompts} loading={loadingVeo} size="sm" disabled={!story || isDone}>
                  <Sparkles size={14} /> Згенерувати
                </Button>
              </div>
            </div>
            {veoPrompts ? (
              <div className="bg-[#111118] rounded-lg p-4 border border-[#2a2a3a]">
                <pre className="text-sm text-[#f0f0f8] whitespace-pre-wrap leading-relaxed font-sans">{veoPrompts}</pre>
              </div>
            ) : (
              <div className="bg-[#111118] rounded-lg p-8 border border-dashed border-[#2a2a3a] text-center">
                <p className="text-sm text-[#55556a]">{story ? "Натисни «Згенерувати» для Veo промптів" : "Спочатку згенеруй історію"}</p>
              </div>
            )}
          </div>

          {/* Step 3: Title + Description */}
          <div className="bg-[#16161f] border border-[#2a2a3a] rounded-xl p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <p className="text-sm font-semibold text-[#f0f0f8]">3. Назва та Опис</p>
                <p className="text-xs text-[#55556a] mt-0.5">SEO-оптимізований заголовок і опис</p>
              </div>
              <Button onClick={generateTitle} loading={loadingTitle} size="sm" disabled={!story || isDone}>
                <Sparkles size={14} /> Згенерувати
              </Button>
            </div>
            <div className="space-y-3">
              {title && (
                <div className="bg-[#111118] rounded-lg p-3 border border-[#2a2a3a]">
                  <p className="text-xs text-[#55556a] mb-1">Назва</p>
                  <p className="text-sm text-[#f0f0f8] font-medium">{title}</p>
                </div>
              )}
              {description && (
                <div className="bg-[#111118] rounded-lg p-3 border border-[#2a2a3a]">
                  <p className="text-xs text-[#55556a] mb-1">Опис</p>
                  <p className="text-sm text-[#8888aa] whitespace-pre-wrap">{description}</p>
                </div>
              )}
              {!title && !description && (
                <div className="bg-[#111118] rounded-lg p-6 border border-dashed border-[#2a2a3a] text-center">
                  <p className="text-sm text-[#55556a]">{story ? "Натисни «Згенерувати»" : "Спочатку згенеруй історію"}</p>
                </div>
              )}
            </div>
          </div>

          {/* Done button */}
          {!isDone && (
            <Button onClick={handleDone} loading={saving} size="lg" className="w-full">
              <CheckCircle size={18} /> Відео готове — здати задачу
            </Button>
          )}
        </>
      )}
    </div>
  );
}
