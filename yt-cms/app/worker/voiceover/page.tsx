"use client";

import { useEffect, useState, useRef } from "react";
import { supabase } from "@/lib/supabase";
import { generateVoiceover } from "@/lib/elevenlabs";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Input";
import { Mic, Download, Play, Square } from "lucide-react";

interface ELKey {
  id: string;
  label: string;
  voice_id: string;
}

export default function VoiceoverPage() {
  const [text, setText] = useState("");
  const [keys, setKeys] = useState<ELKey[]>([]);
  const [selectedKey, setSelectedKey] = useState("");
  const [generating, setGenerating] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    const load = async () => {
      const { data } = await supabase.from("elevenlabs_keys").select("id,label,voice_id").eq("is_active", true);
      setKeys(data || []);
      if (data && data.length > 0) setSelectedKey(data[0].id);
    };
    load();
  }, []);

  const handleGenerate = async () => {
    if (!text.trim()) return;
    setGenerating(true);
    setAudioUrl(null);
    try {
      const key = keys.find(k => k.id === selectedKey);
      const blob = await generateVoiceover(text, key?.voice_id, undefined);
      const url = URL.createObjectURL(blob);
      setAudioUrl(url);
    } catch (e) {
      alert("Помилка озвучки: " + (e instanceof Error ? e.message : "невідома"));
    } finally {
      setGenerating(false);
    }
  };

  const handlePlay = () => {
    if (!audioRef.current || !audioUrl) return;
    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      audioRef.current.play();
      setIsPlaying(true);
    }
  };

  const handleDownload = () => {
    if (!audioUrl) return;
    const a = document.createElement("a");
    a.href = audioUrl;
    a.download = `voiceover_${Date.now()}.mp3`;
    a.click();
  };

  const charCount = text.length;
  const estimatedCost = (charCount / 1000 * 0.18).toFixed(3);

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-fade-in">
      <div>
        <h1 className="text-xl font-bold text-[#f0f0f8]">Озвучка</h1>
        <p className="text-sm text-[#55556a] mt-0.5">ElevenLabs text-to-speech</p>
      </div>

      {/* Voice selector */}
      {keys.length > 0 && (
        <div className="bg-[#16161f] border border-[#2a2a3a] rounded-xl p-4">
          <p className="text-xs text-[#55556a] uppercase tracking-wider font-medium mb-3">Голос</p>
          <div className="flex flex-wrap gap-2">
            {keys.map(k => (
              <button
                key={k.id}
                onClick={() => setSelectedKey(k.id)}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-all border ${selectedKey === k.id ? "bg-[#f97316] border-[#f97316] text-white" : "bg-[#111118] border-[#2a2a3a] text-[#8888aa] hover:text-[#f0f0f8]"}`}
              >
                <Mic size={13} />
                {k.label}
              </button>
            ))}
          </div>
          {keys.length === 0 && (
            <p className="text-sm text-[#55556a]">Немає активних ключів ElevenLabs. Попроси адміна додати.</p>
          )}
        </div>
      )}

      {/* Text input */}
      <div className="bg-[#16161f] border border-[#2a2a3a] rounded-xl p-5">
        <Textarea
          label="Текст для озвучки"
          placeholder="Вставте текст, який потрібно озвучити..."
          value={text}
          onChange={e => setText(e.target.value)}
          rows={10}
          className="leading-relaxed"
        />
        <div className="flex items-center justify-between mt-3">
          <div className="flex items-center gap-4 text-xs text-[#55556a]">
            <span>{charCount} символів</span>
            <span>≈ ${estimatedCost}</span>
          </div>
          <Button onClick={handleGenerate} loading={generating} disabled={!text.trim() || keys.length === 0}>
            <Mic size={15} />
            {generating ? "Генерація..." : "Згенерувати озвучку"}
          </Button>
        </div>
      </div>

      {/* Audio player */}
      {audioUrl && (
        <div className="bg-[#16161f] border border-[#2a2a3a] rounded-xl p-5 animate-slide-up">
          <p className="text-sm font-semibold text-[#f0f0f8] mb-4">Результат</p>

          <audio
            ref={audioRef}
            src={audioUrl}
            onEnded={() => setIsPlaying(false)}
            className="hidden"
          />

          <div className="flex items-center gap-4 bg-[#111118] rounded-xl p-4 border border-[#2a2a3a]">
            <button
              onClick={handlePlay}
              className="w-12 h-12 rounded-full bg-[#f97316] hover:bg-[#ea6c0a] flex items-center justify-center text-white transition-all flex-shrink-0 shadow-lg shadow-orange-500/20"
            >
              {isPlaying ? <Square size={16} /> : <Play size={16} className="ml-0.5" />}
            </button>
            <div className="flex-1">
              <p className="text-sm text-[#f0f0f8] font-medium">Озвучка готова</p>
              <p className="text-xs text-[#55556a] mt-0.5">{charCount} символів • MP3</p>
            </div>
            <Button variant="secondary" onClick={handleDownload} size="sm">
              <Download size={14} /> Завантажити
            </Button>
          </div>
        </div>
      )}

      {/* Tips */}
      <div className="bg-[#111118] border border-[#2a2a3a] rounded-xl p-4">
        <p className="text-xs font-medium text-[#55556a] uppercase tracking-wider mb-2">Поради</p>
        <ul className="space-y-1 text-xs text-[#55556a]">
          <li>• Перевір текст на помилки перед генерацією</li>
          <li>• Для паузи використовуй "..." або нові абзаци</li>
          <li>• Завантажуй MP3 та зберігай у Google Drive</li>
          <li>• Безкоштовний план: 10,000 символів/місяць</li>
        </ul>
      </div>
    </div>
  );
}
