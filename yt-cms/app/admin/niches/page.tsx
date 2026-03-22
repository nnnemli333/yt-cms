"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Plus, Trash2 } from "lucide-react";

interface Niche {
  id: string;
  name: string;
  color: string;
}

const PRESET_COLORS = ["#f97316","#a855f7","#3b82f6","#22c55e","#f59e0b","#ef4444","#06b6d4","#ec4899","#84cc16","#f97316"];

export default function NichesPage() {
  const [niches, setNiches] = useState<Niche[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ name: "", color: "#f97316" });

  const load = async () => {
    const { data } = await supabase.from("niches").select("*").order("name");
    setNiches(data || []);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const handleSave = async () => {
    if (!form.name) return;
    setSaving(true);
    await supabase.from("niches").insert({ name: form.name, color: form.color });
    setSaving(false);
    setModalOpen(false);
    setForm({ name: "", color: "#f97316" });
    load();
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Видалити нішу?")) return;
    await supabase.from("niches").delete().eq("id", id);
    load();
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-[#f0f0f8]">Ніші</h1>
          <p className="text-sm text-[#55556a] mt-0.5">Категорії контенту</p>
        </div>
        <Button onClick={() => setModalOpen(true)}><Plus size={16} /> Додати нішу</Button>
      </div>

      {loading ? (
        <div className="py-12 flex justify-center"><div className="w-5 h-5 border-2 border-[#f97316] border-t-transparent rounded-full animate-spin" /></div>
      ) : (
        <div className="flex flex-wrap gap-3">
          {niches.map(n => (
            <div key={n.id} className="flex items-center gap-2.5 bg-[#16161f] border border-[#2a2a3a] rounded-lg px-4 py-2.5 hover:border-[#3a3a4a] transition-all group">
              <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ background: n.color }} />
              <span className="text-sm font-medium text-[#f0f0f8]">{n.name}</span>
              <button onClick={() => handleDelete(n.id)} className="opacity-0 group-hover:opacity-100 transition-opacity ml-1 text-[#55556a] hover:text-red-400">
                <Trash2 size={13} />
              </button>
            </div>
          ))}
          {niches.length === 0 && (
            <div className="w-full py-12 text-center text-[#55556a] text-sm bg-[#16161f] border border-[#2a2a3a] rounded-xl">Ніш поки немає</div>
          )}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Нова ніша" size="sm">
        <div className="space-y-4">
          <Input label="Назва ніші" placeholder="horror, motivation, facts..." value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
          <div>
            <p className="text-sm font-medium text-[#8888aa] mb-2">Колір</p>
            <div className="flex flex-wrap gap-2">
              {PRESET_COLORS.map((c, i) => (
                <button key={i} onClick={() => setForm(f => ({ ...f, color: c }))}
                  className={`w-7 h-7 rounded-full transition-all ${form.color === c ? "ring-2 ring-white ring-offset-2 ring-offset-[#16161f] scale-110" : ""}`}
                  style={{ background: c }}
                />
              ))}
            </div>
          </div>
          <div className="flex gap-3">
            <Button variant="secondary" className="flex-1" onClick={() => setModalOpen(false)}>Скасувати</Button>
            <Button className="flex-1" onClick={handleSave} loading={saving}>Додати</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
