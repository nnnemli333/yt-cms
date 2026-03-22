"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Plus, Pencil, Power, Youtube } from "lucide-react";

interface Channel {
  id: string;
  name: string;
  youtube_id?: string;
  description?: string;
  is_active: boolean;
}

export default function ChannelsPage() {
  const [channels, setChannels] = useState<Channel[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editChannel, setEditChannel] = useState<Channel | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ name: "", youtube_id: "", description: "" });

  const load = async () => {
    const { data } = await supabase.from("channels").select("*").order("name");
    setChannels(data || []);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const openCreate = () => { setEditChannel(null); setForm({ name: "", youtube_id: "", description: "" }); setModalOpen(true); };
  const openEdit = (c: Channel) => { setEditChannel(c); setForm({ name: c.name, youtube_id: c.youtube_id || "", description: c.description || "" }); setModalOpen(true); };

  const handleSave = async () => {
    if (!form.name) return;
    setSaving(true);
    const data = { name: form.name, youtube_id: form.youtube_id || null, description: form.description || null };
    if (editChannel) {
      await supabase.from("channels").update(data).eq("id", editChannel.id);
    } else {
      await supabase.from("channels").insert({ ...data, is_active: true });
    }
    setSaving(false);
    setModalOpen(false);
    load();
  };

  const toggleActive = async (c: Channel) => {
    await supabase.from("channels").update({ is_active: !c.is_active }).eq("id", c.id);
    load();
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-[#f0f0f8]">YouTube Канали</h1>
          <p className="text-sm text-[#55556a] mt-0.5">Керуй каналами для публікацій</p>
        </div>
        <Button onClick={openCreate}><Plus size={16} /> Додати канал</Button>
      </div>

      {loading ? (
        <div className="py-12 flex justify-center"><div className="w-5 h-5 border-2 border-[#f97316] border-t-transparent rounded-full animate-spin" /></div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {channels.map(c => (
            <div key={c.id} className="bg-[#16161f] border border-[#2a2a3a] rounded-xl p-4 hover:border-[#3a3a4a] transition-all">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${c.is_active ? "bg-red-500/15" : "bg-[#2a2a3a]"}`}>
                    <Youtube size={20} className={c.is_active ? "text-red-400" : "text-[#55556a]"} />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[#f0f0f8]">{c.name}</p>
                    {c.youtube_id && <p className="text-xs text-[#55556a] font-mono mt-0.5">{c.youtube_id}</p>}
                    {c.description && <p className="text-xs text-[#8888aa] mt-1">{c.description}</p>}
                  </div>
                </div>
                <div className="flex gap-1">
                  <button onClick={() => openEdit(c)} className="p-1.5 rounded hover:bg-[#2a2a3a] text-[#8888aa] hover:text-[#f0f0f8] transition-all"><Pencil size={14} /></button>
                  <button onClick={() => toggleActive(c)} className={`p-1.5 rounded transition-all ${c.is_active ? "hover:bg-red-500/10 text-[#8888aa] hover:text-red-400" : "hover:bg-green-500/10 text-[#55556a] hover:text-green-400"}`}><Power size={14} /></button>
                </div>
              </div>
              <div className="mt-3 flex items-center gap-2">
                <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${c.is_active ? "bg-green-500/15 text-green-400" : "bg-[#2a2a3a] text-[#55556a]"}`}>
                  {c.is_active ? "Активний" : "Вимкнений"}
                </span>
              </div>
            </div>
          ))}
          {channels.length === 0 && (
            <div className="col-span-2 py-12 text-center text-[#55556a] text-sm bg-[#16161f] border border-[#2a2a3a] rounded-xl">
              Каналів поки немає
            </div>
          )}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editChannel ? "Редагувати канал" : "Новий канал"}>
        <div className="space-y-4">
          <Input label="Назва каналу" placeholder="Мій Horror Канал" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
          <Input label="YouTube Channel ID (необов'язково)" placeholder="UCxxxxxxxxxxxxxxxxxxxxxxx" value={form.youtube_id} onChange={e => setForm(f => ({ ...f, youtube_id: e.target.value }))} />
          <Input label="Опис (необов'язково)" placeholder="Короткий опис каналу" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
          <div className="flex gap-3">
            <Button variant="secondary" className="flex-1" onClick={() => setModalOpen(false)}>Скасувати</Button>
            <Button className="flex-1" onClick={handleSave} loading={saving}>Зберегти</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
