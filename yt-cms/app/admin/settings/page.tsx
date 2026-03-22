"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Plus, Trash2, Eye, EyeOff, Power, Mic } from "lucide-react";

interface ELKey {
  id: string;
  label: string;
  api_key: string;
  voice_id: string;
  is_active: boolean;
  requests_count: number;
}

export default function SettingsPage() {
  const [keys, setKeys] = useState<ELKey[]>([]);
  const [geminiKey, setGeminiKey] = useState("");
  const [showKeys, setShowKeys] = useState<Record<string, boolean>>({});
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savingGemini, setSavingGemini] = useState(false);
  const [form, setForm] = useState({ label: "", api_key: "", voice_id: "" });

  const load = async () => {
    const { data } = await supabase.from("elevenlabs_keys").select("*").order("created_at");
    setKeys(data || []);

    const { data: settings } = await supabase.from("settings").select("value").eq("key", "gemini_api_key").single();
    if (settings) setGeminiKey(settings.value || "");
  };

  useEffect(() => { load(); }, []);

  const handleSaveKey = async () => {
    if (!form.label || !form.api_key || !form.voice_id) return;
    setSaving(true);
    await supabase.from("elevenlabs_keys").insert({ ...form, is_active: true, requests_count: 0 });
    setSaving(false);
    setModalOpen(false);
    setForm({ label: "", api_key: "", voice_id: "" });
    load();
  };

  const handleDeleteKey = async (id: string) => {
    if (!confirm("Видалити ключ?")) return;
    await supabase.from("elevenlabs_keys").delete().eq("id", id);
    load();
  };

  const toggleKeyActive = async (k: ELKey) => {
    await supabase.from("elevenlabs_keys").update({ is_active: !k.is_active }).eq("id", k.id);
    load();
  };

  const resetCounter = async (id: string) => {
    await supabase.from("elevenlabs_keys").update({ requests_count: 0 }).eq("id", id);
    load();
  };

  const handleSaveGemini = async () => {
    setSavingGemini(true);
    await supabase.from("settings").upsert({ key: "gemini_api_key", value: geminiKey });
    setSavingGemini(false);
  };

  const maskKey = (key: string) => key.length > 8 ? key.slice(0, 4) + "••••••••" + key.slice(-4) : "••••••••";

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-fade-in">
      <div>
        <h1 className="text-xl font-bold text-[#f0f0f8]">Налаштування</h1>
        <p className="text-sm text-[#55556a] mt-0.5">API ключі та інтеграції</p>
      </div>

      {/* Gemini */}
      <div className="bg-[#16161f] border border-[#2a2a3a] rounded-xl p-5">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-9 h-9 rounded-lg bg-blue-500/15 flex items-center justify-center">
            <span className="text-lg">🤖</span>
          </div>
          <div>
            <p className="text-sm font-semibold text-[#f0f0f8]">Google Gemini</p>
            <p className="text-xs text-[#55556a]">Безкоштовно 1500 запитів/день</p>
          </div>
        </div>
        <div className="flex gap-3">
          <Input placeholder="AIzaSy..." value={geminiKey} onChange={e => setGeminiKey(e.target.value)} className="flex-1" />
          <Button onClick={handleSaveGemini} loading={savingGemini}>Зберегти</Button>
        </div>
        <p className="text-xs text-[#55556a] mt-2">
          Отримай ключ на <a href="https://aistudio.google.com" target="_blank" rel="noreferrer" className="text-[#f97316] hover:underline">aistudio.google.com</a>
        </p>
      </div>

      {/* ElevenLabs keys */}
      <div className="bg-[#16161f] border border-[#2a2a3a] rounded-xl p-5">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#f97316]/15 flex items-center justify-center">
              <Mic size={18} className="text-[#f97316]" />
            </div>
            <div>
              <p className="text-sm font-semibold text-[#f0f0f8]">ElevenLabs</p>
              <p className="text-xs text-[#55556a]">Ротація ключів автоматична (найменш використаний)</p>
            </div>
          </div>
          <Button size="sm" onClick={() => setModalOpen(true)}><Plus size={14} /> Додати ключ</Button>
        </div>

        {keys.length === 0 ? (
          <div className="py-6 text-center text-[#55556a] text-sm border border-dashed border-[#2a2a3a] rounded-lg">Ключів немає</div>
        ) : (
          <div className="space-y-2">
            {keys.map(k => (
              <div key={k.id} className="flex items-center gap-3 bg-[#111118] rounded-lg p-3 border border-[#2a2a3a]">
                <div className={`w-2 h-2 rounded-full flex-shrink-0 ${k.is_active ? "bg-green-400" : "bg-[#55556a]"}`} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-medium text-[#f0f0f8]">{k.label}</p>
                    <span className="text-xs text-[#55556a]">{k.requests_count} запитів</span>
                  </div>
                  <p className="text-xs text-[#55556a] font-mono">
                    {showKeys[k.id] ? k.api_key : maskKey(k.api_key)}
                    {" • "}voice: {k.voice_id}
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  <button onClick={() => setShowKeys(s => ({ ...s, [k.id]: !s[k.id] }))} className="p-1.5 rounded hover:bg-[#2a2a3a] text-[#55556a] hover:text-[#f0f0f8] transition-all">
                    {showKeys[k.id] ? <EyeOff size={13} /> : <Eye size={13} />}
                  </button>
                  <button onClick={() => resetCounter(k.id)} className="p-1.5 rounded hover:bg-[#2a2a3a] text-[#55556a] hover:text-[#f0f0f8] transition-all text-xs">↺</button>
                  <button onClick={() => toggleKeyActive(k)} className={`p-1.5 rounded transition-all ${k.is_active ? "hover:bg-red-500/10 text-[#55556a] hover:text-red-400" : "hover:bg-green-500/10 text-[#55556a] hover:text-green-400"}`}>
                    <Power size={13} />
                  </button>
                  <button onClick={() => handleDeleteKey(k.id)} className="p-1.5 rounded hover:bg-red-500/10 text-[#55556a] hover:text-red-400 transition-all">
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Додати ElevenLabs ключ" size="sm">
        <div className="space-y-4">
          <Input label="Назва (для тебе)" placeholder="Ключ #1, Акаунт Vasyl..." value={form.label} onChange={e => setForm(f => ({ ...f, label: e.target.value }))} />
          <Input label="API Key" placeholder="sk_..." type="password" value={form.api_key} onChange={e => setForm(f => ({ ...f, api_key: e.target.value }))} />
          <Input label="Voice ID" placeholder="21m00Tcm4TlvDq8ikWAM" value={form.voice_id} onChange={e => setForm(f => ({ ...f, voice_id: e.target.value }))} />
          <p className="text-xs text-[#55556a]">Voice ID знайдеш в elevenlabs.io → Voices</p>
          <div className="flex gap-3">
            <Button variant="secondary" className="flex-1" onClick={() => setModalOpen(false)}>Скасувати</Button>
            <Button className="flex-1" onClick={handleSaveKey} loading={saving}>Додати</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
