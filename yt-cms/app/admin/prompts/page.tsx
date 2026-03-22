"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { Button } from "@/components/ui/Button";
import { Input, Textarea, Select } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { formatDate } from "@/lib/utils";
import { Plus, Pencil, Trash2, Eye, EyeOff, Copy, Check } from "lucide-react";

interface Prompt {
  id: string;
  type: string;
  label: string;
  content: string;
  niche?: string;
  language?: string;
  updated_at: string;
}

const PROMPT_TYPES = [
  { value: "story", label: "📖 Генерація Історії", color: "#a855f7" },
  { value: "veo", label: "🎬 Промпти для Veo", color: "#f97316" },
  { value: "title", label: "✏️ Назва відео", color: "#3b82f6" },
  { value: "description", label: "📝 Опис відео", color: "#06b6d4" },
  { value: "voiceover", label: "🎙️ Озвучка", color: "#f59e0b" },
  { value: "thumbnail", label: "🖼️ Обкладинка", color: "#22c55e" },
];

export default function PromptsPage() {
  const [prompts, setPrompts] = useState<Prompt[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editPrompt, setEditPrompt] = useState<Prompt | null>(null);
  const [saving, setSaving] = useState(false);
  const [visibleContent, setVisibleContent] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [activeType, setActiveType] = useState("all");
  const [form, setForm] = useState({ type: "story", label: "", content: "", niche: "", language: "" });

  const load = async () => {
    const { data } = await supabase.from("prompts").select("*").order("type").order("updated_at", { ascending: false });
    setPrompts(data || []);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const openCreate = () => {
    setEditPrompt(null);
    setForm({ type: "story", label: "", content: "", niche: "", language: "" });
    setModalOpen(true);
  };

  const openEdit = (p: Prompt) => {
    setEditPrompt(p);
    setForm({ type: p.type, label: p.label, content: p.content, niche: p.niche || "", language: p.language || "" });
    setModalOpen(true);
  };

  const handleSave = async () => {
    if (!form.label || !form.content) return;
    setSaving(true);
    const data = { type: form.type, label: form.label, content: form.content, niche: form.niche || null, language: form.language || null };

    if (editPrompt) {
      await supabase.from("prompts").update(data).eq("id", editPrompt.id);
    } else {
      await supabase.from("prompts").insert(data);
    }
    setSaving(false);
    setModalOpen(false);
    load();
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Видалити промпт?")) return;
    await supabase.from("prompts").delete().eq("id", id);
    load();
  };

  const handleCopy = async (id: string, content: string) => {
    await navigator.clipboard.writeText(content);
    setCopied(id);
    setTimeout(() => setCopied(null), 2000);
  };

  const filtered = activeType === "all" ? prompts : prompts.filter(p => p.type === activeType);

  return (
    <div className="max-w-6xl mx-auto space-y-6 animate-fade-in">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#f0f0f8]">Промпти</h1>
          <p className="text-sm text-[#55556a] mt-0.5">Технічні промпти — воркери їх не бачать</p>
        </div>
        <Button onClick={openCreate}><Plus size={16} /> Новий промпт</Button>
      </div>

      {/* Type filter tabs */}
      <div className="flex items-center gap-1 bg-[#16161f] border border-[#2a2a3a] rounded-xl p-1 flex-wrap">
        <button
          onClick={() => setActiveType("all")}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${activeType === "all" ? "bg-[#f97316] text-white" : "text-[#8888aa] hover:text-[#f0f0f8]"}`}
        >
          Всі ({prompts.length})
        </button>
        {PROMPT_TYPES.map(t => {
          const count = prompts.filter(p => p.type === t.value).length;
          return (
            <button
              key={t.value}
              onClick={() => setActiveType(t.value)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${activeType === t.value ? "bg-[#f97316] text-white" : "text-[#8888aa] hover:text-[#f0f0f8]"}`}
            >
              {t.label} ({count})
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="py-12 flex justify-center"><div className="w-5 h-5 border-2 border-[#f97316] border-t-transparent rounded-full animate-spin" /></div>
      ) : filtered.length === 0 ? (
        <div className="py-12 text-center text-[#55556a] text-sm bg-[#16161f] border border-[#2a2a3a] rounded-xl">Промптів немає. Додай перший!</div>
      ) : (
        <div className="space-y-3">
          {filtered.map(prompt => {
            const typeInfo = PROMPT_TYPES.find(t => t.value === prompt.type);
            const isVisible = visibleContent === prompt.id;
            return (
              <div key={prompt.id} className="bg-[#16161f] border border-[#2a2a3a] rounded-xl p-4 hover:border-[#3a3a4a] transition-all">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-2 flex-wrap">
                      <span className="text-xs px-2 py-0.5 rounded-md font-medium" style={{ background: `${typeInfo?.color}18`, color: typeInfo?.color }}>
                        {typeInfo?.label || prompt.type}
                      </span>
                      {prompt.niche && <span className="text-xs px-2 py-0.5 rounded-md bg-[#2a2a3a] text-[#8888aa]">{prompt.niche}</span>}
                      {prompt.language && <span className="text-xs px-2 py-0.5 rounded-md bg-[#2a2a3a] text-[#8888aa]">{prompt.language}</span>}
                      <span className="text-xs text-[#55556a] ml-auto">{formatDate(prompt.updated_at)}</span>
                    </div>
                    <p className="text-sm font-semibold text-[#f0f0f8] mb-2">{prompt.label}</p>
                    {isVisible ? (
                      <div className="bg-[#111118] rounded-lg p-3 border border-[#2a2a3a]">
                        <pre className="text-xs text-[#8888aa] whitespace-pre-wrap font-mono leading-relaxed">{prompt.content}</pre>
                      </div>
                    ) : (
                      <div className="bg-[#111118] rounded-lg p-3 border border-[#2a2a3a]">
                        <p className="text-xs text-[#55556a] italic">
                          {prompt.content.length} символів • натисни 👁 щоб побачити
                        </p>
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-1 flex-shrink-0">
                    <button onClick={() => setVisibleContent(isVisible ? null : prompt.id)} className="p-1.5 rounded-lg hover:bg-[#2a2a3a] text-[#8888aa] hover:text-[#f0f0f8] transition-all" title={isVisible ? "Сховати" : "Показати"}>
                      {isVisible ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                    <button onClick={() => handleCopy(prompt.id, prompt.content)} className="p-1.5 rounded-lg hover:bg-[#2a2a3a] text-[#8888aa] hover:text-[#f0f0f8] transition-all">
                      {copied === prompt.id ? <Check size={15} className="text-green-400" /> : <Copy size={15} />}
                    </button>
                    <button onClick={() => openEdit(prompt)} className="p-1.5 rounded-lg hover:bg-[#2a2a3a] text-[#8888aa] hover:text-[#f0f0f8] transition-all">
                      <Pencil size={15} />
                    </button>
                    <button onClick={() => handleDelete(prompt.id)} className="p-1.5 rounded-lg hover:bg-red-500/10 text-[#8888aa] hover:text-red-400 transition-all">
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editPrompt ? "Редагувати промпт" : "Новий промпт"} size="lg">
        <div className="space-y-4">
          <Select label="Тип промпту" value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value }))}>
            {PROMPT_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
          </Select>
          <Input label="Назва промпту (для тебе)" placeholder="Наприклад: Horror Story EN" value={form.label} onChange={e => setForm(f => ({ ...f, label: e.target.value }))} />
          <div className="grid grid-cols-2 gap-3">
            <Input label="Ніша (необов'язково)" placeholder="horror" value={form.niche} onChange={e => setForm(f => ({ ...f, niche: e.target.value }))} />
            <Input label="Мова (необов'язково)" placeholder="EN" value={form.language} onChange={e => setForm(f => ({ ...f, language: e.target.value }))} />
          </div>
          <Textarea
            label="Текст промпту"
            placeholder="Введи системний промпт..."
            value={form.content}
            onChange={e => setForm(f => ({ ...f, content: e.target.value }))}
            rows={10}
            className="font-mono text-xs"
          />
          <div className="flex gap-3">
            <Button variant="secondary" className="flex-1" onClick={() => setModalOpen(false)}>Скасувати</Button>
            <Button className="flex-1" onClick={handleSave} loading={saving}>Зберегти</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
