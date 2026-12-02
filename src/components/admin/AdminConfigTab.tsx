import React, { useState, useEffect } from 'react';
import { Announcement, AnnouncementTone, AppSettings } from '../../types';
import { GEMINI_MODELS, GROQ_MODELS } from '../../lib/ai';

interface AdminConfigTabProps {
  settings: AppSettings;
  announcements: Announcement[];
  onSaveSettings: (patch: Partial<AppSettings>) => Promise<void>;
  onSaveAnnouncement: (item: Omit<Announcement, 'id' | 'created_at'> & { id?: string }) => Promise<void>;
  onDeleteAnnouncement: (id: string) => Promise<void>;
}

export const AdminConfigTab: React.FC<AdminConfigTabProps> = ({
  settings,
  announcements,
  onSaveSettings,
  onSaveAnnouncement,
  onDeleteAnnouncement,
}) => {
  const [form, setForm] = useState<AppSettings>(settings);
  const [savingSettings, setSavingSettings] = useState(false);

  const [annTitle, setAnnTitle] = useState('');
  const [annMsg, setAnnMsg] = useState('');
  const [annTone, setAnnTone] = useState<AnnouncementTone>('info');
  const [annCtaLabel, setAnnCtaLabel] = useState('');
  const [annCtaUrl, setAnnCtaUrl] = useState('');

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  const handleSettingsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      await onSaveSettings(form);
    } finally {
      setSavingSettings(false);
    }
  };

  const handleAnnouncementSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!annTitle.trim() || !annMsg.trim()) return;
    await onSaveAnnouncement({
      title: annTitle.trim(),
      message: annMsg.trim(),
      tone: annTone,
      cta_label: annCtaLabel.trim() || null,
      cta_url: annCtaUrl.trim() || null,
      is_active: true,
    });
    setAnnTitle('');
    setAnnMsg('');
    setAnnCtaLabel('');
    setAnnCtaUrl('');
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleSettingsSubmit} className="space-y-6">
        {/* Passing Grades & Durations */}
        <div className="card-academic p-5 space-y-4">
          <div className="border-b border-surface-border pb-3">
            <h3 className="font-bold text-sm text-on-surface flex items-center gap-2">
              <span className="material-symbols-outlined text-sky-brand text-[18px]">tune</span>
              <span>Parameter Passing Grade BKN &amp; Durasi Default CAT</span>
            </h3>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
            <div>
              <label className="font-bold text-secondary block mb-1">PG TWK</label>
              <input
                type="number"
                value={form.passing_grade_twk}
                onChange={(e) => setForm({ ...form, passing_grade_twk: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-lg border border-surface-border bg-surface-container-lowest font-bold"
              />
            </div>
            <div>
              <label className="font-bold text-secondary block mb-1">PG TIU</label>
              <input
                type="number"
                value={form.passing_grade_tiu}
                onChange={(e) => setForm({ ...form, passing_grade_tiu: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-lg border border-surface-border bg-surface-container-lowest font-bold"
              />
            </div>
            <div>
              <label className="font-bold text-secondary block mb-1">PG TKP</label>
              <input
                type="number"
                value={form.passing_grade_tkp}
                onChange={(e) => setForm({ ...form, passing_grade_tkp: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-lg border border-surface-border bg-surface-container-lowest font-bold"
              />
            </div>
            <div>
              <label className="font-bold text-secondary block mb-1">PG SKB (%)</label>
              <input
                type="number"
                value={form.passing_grade_skb_pct}
                onChange={(e) => setForm({ ...form, passing_grade_skb_pct: Number(e.target.value) })}
                min={1}
                max={100}
                className="w-full px-3 py-2 rounded-lg border border-surface-border bg-surface-container-lowest font-bold"
              />
            </div>
            <div>
              <label className="font-bold text-secondary block mb-1">Durasi SKD (mnt)</label>
              <input
                type="number"
                value={form.default_skd_duration}
                onChange={(e) => setForm({ ...form, default_skd_duration: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-lg border border-surface-border bg-surface-container-lowest font-bold"
              />
            </div>
            <div>
              <label className="font-bold text-secondary block mb-1">Durasi SKB (mnt)</label>
              <input
                type="number"
                value={form.default_skb_duration}
                onChange={(e) => setForm({ ...form, default_skb_duration: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-lg border border-surface-border bg-surface-container-lowest font-bold"
              />
            </div>
          </div>
        </div>

        {/* Feature Flags & Maintenance Mode */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="card-academic p-5 space-y-4">
            <div className="border-b border-surface-border pb-3">
              <h3 className="font-bold text-sm text-on-surface flex items-center gap-2">
                <span className="material-symbols-outlined text-tkp text-[18px]">toggle_on</span>
                <span>Sakelar Fitur (Feature Flags Live)</span>
              </h3>
            </div>

            <div className="space-y-2.5 text-xs">
              {[
                { key: 'guest_mode' as const, label: 'Izinkan Masuk sebagai Tamu (Guest Mode)' },
                { key: 'duel_arena' as const, label: 'Aktifkan Modul Duel Arena 1v1' },
                { key: 'ai_tutor' as const, label: 'Aktifkan Halaman AI Tutor' },
                { key: 'public_leaderboard' as const, label: 'Aktifkan Leaderboard Publik' },
                { key: 'registration' as const, label: 'Izinkan Pendaftaran Peserta Baru (Email)' },
              ].map((flag) => (
                <label
                  key={flag.key}
                  className="flex items-center justify-between p-3 rounded-xl bg-surface-container-low border border-surface-border cursor-pointer"
                >
                  <span className="font-semibold text-on-surface">{flag.label}</span>
                  <input
                    type="checkbox"
                    checked={form.feature_flags[flag.key]}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        feature_flags: {
                          ...form.feature_flags,
                          [flag.key]: e.target.checked,
                        },
                      })
                    }
                    className="h-4 w-4 rounded border-surface-border"
                  />
                </label>
              ))}
            </div>
          </div>

          <div className="card-academic p-5 space-y-4">
            <div className="border-b border-surface-border pb-3">
              <h3 className="font-bold text-sm text-on-surface flex items-center gap-2">
                <span className="material-symbols-outlined text-status-danger text-[18px]">engineering</span>
                <span>Mode Maintenance &amp; AI Tutor Global</span>
              </h3>
            </div>

            <label className="flex items-center justify-between p-3 rounded-xl bg-twk-soft/50 border border-twk/20 cursor-pointer text-xs">
              <div>
                <span className="font-bold text-on-surface block">Aktifkan Mode Maintenance</span>
                <span className="text-[11px] text-secondary">
                  Peserta melihat layar pemeliharaan; Admin Google tetap dapat mengakses seluruh fitur.
                </span>
              </div>
              <input
                type="checkbox"
                checked={form.maintenance_mode}
                onChange={(e) => setForm({ ...form, maintenance_mode: e.target.checked })}
                className="h-4 w-4 rounded"
              />
            </label>

            <div className="text-xs space-y-2">
              <label className="font-bold text-secondary block">Pesan Maintenance</label>
              <input
                type="text"
                value={form.maintenance_message}
                onChange={(e) => setForm({ ...form, maintenance_message: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-surface-border bg-surface-container-lowest"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
              <div>
                <label className="font-bold text-secondary block mb-1">Provider AI Default</label>
                <select
                  value={form.ai_global_config.defaultProvider}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      ai_global_config: {
                        ...form.ai_global_config,
                        defaultProvider: e.target.value as 'gemini' | 'groq',
                      },
                    })
                  }
                  className="w-full px-2.5 py-2 rounded-lg border border-surface-border bg-surface-container-lowest"
                >
                  <option value="gemini">Google Gemini</option>
                  <option value="groq">Groq Fast AI</option>
                </select>
              </div>
              <div>
                <label className="font-bold text-secondary block mb-1">Model Gemini</label>
                <select
                  value={form.ai_global_config.defaultGeminiModel}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      ai_global_config: { ...form.ai_global_config, defaultGeminiModel: e.target.value },
                    })
                  }
                  className="w-full px-2.5 py-2 rounded-lg border border-surface-border bg-surface-container-lowest"
                >
                  {GEMINI_MODELS.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="font-bold text-secondary block mb-1">Model Groq</label>
                <select
                  value={form.ai_global_config.defaultGroqModel}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      ai_global_config: { ...form.ai_global_config, defaultGroqModel: e.target.value },
                    })
                  }
                  className="w-full px-2.5 py-2 rounded-lg border border-surface-border bg-surface-container-lowest"
                >
                  {GROQ_MODELS.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="text-xs space-y-1">
              <label className="font-bold text-secondary block">Instruksi Sistem AI Global (Opsional)</label>
              <textarea
                rows={2}
                value={form.ai_global_config.systemPromptOverride}
                onChange={(e) =>
                  setForm({
                    ...form,
                    ai_global_config: {
                      ...form.ai_global_config,
                      systemPromptOverride: e.target.value,
                    },
                  })
                }
                placeholder="Tambahkan arahan khusus AI Tutor untuk semua peserta..."
                className="w-full px-3 py-2 rounded-lg border border-surface-border bg-surface-container-lowest"
              />
            </div>
          </div>
        </div>

        <div className="flex justify-end">
          <button type="submit" disabled={savingSettings} className="btn-primary py-2.5 px-6 text-xs">
            <span className="material-symbols-outlined text-[16px]">save</span>
            <span>{savingSettings ? 'Menyimpan...' : 'Simpan Pengaturan Global'}</span>
          </button>
        </div>
      </form>

      {/* Announcements Manager */}
      <div className="card-academic p-5 space-y-4">
        <div className="border-b border-surface-border pb-3">
          <h3 className="font-bold text-sm text-on-surface flex items-center gap-2">
            <span className="material-symbols-outlined text-sky-brand text-[18px]">campaign</span>
            <span>Banner Pengumuman Global Dashboard ({announcements.length})</span>
          </h3>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <form onSubmit={handleAnnouncementSubmit} className="lg:col-span-5 space-y-2.5 text-xs">
            <input
              type="text"
              value={annTitle}
              onChange={(e) => setAnnTitle(e.target.value)}
              placeholder="Judul pengumuman *"
              required
              className="w-full px-3 py-2 rounded-lg border border-surface-border bg-surface-container-lowest"
            />
            <textarea
              rows={3}
              value={annMsg}
              onChange={(e) => setAnnMsg(e.target.value)}
              placeholder="Isi pesan pengumuman untuk seluruh peserta *"
              required
              className="w-full px-3 py-2 rounded-lg border border-surface-border bg-surface-container-lowest"
            />
            <div className="grid grid-cols-3 gap-2">
              <select
                value={annTone}
                onChange={(e) => setAnnTone(e.target.value as AnnouncementTone)}
                className="px-2.5 py-2 rounded-lg border border-surface-border bg-surface-container-lowest"
              >
                <option value="info">Info (Biru)</option>
                <option value="success">Sukses (Hijau)</option>
                <option value="warning">Peringatan (Kuning)</option>
              </select>
              <input
                type="text"
                value={annCtaLabel}
                onChange={(e) => setAnnCtaLabel(e.target.value)}
                placeholder="Label CTA (opsional)"
                className="px-2.5 py-2 rounded-lg border border-surface-border bg-surface-container-lowest"
              />
              <input
                type="text"
                value={annCtaUrl}
                onChange={(e) => setAnnCtaUrl(e.target.value)}
                placeholder="Route (/simulasi-cat)"
                className="px-2.5 py-2 rounded-lg border border-surface-border bg-surface-container-lowest"
              />
            </div>
            <button type="submit" className="btn-primary py-2 px-4 text-xs w-full">
              Terbitkan Pengumuman
            </button>
          </form>

          <div className="lg:col-span-7 space-y-2.5">
            {announcements.length === 0 ? (
              <p className="text-xs text-secondary text-center py-6">Belum ada pengumuman dibuat.</p>
            ) : (
              announcements.map((ann) => (
                <div
                  key={ann.id}
                  className="p-3.5 rounded-xl bg-surface-container-low border border-surface-border flex items-start justify-between gap-3 text-xs"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-on-surface">{ann.title}</span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          ann.is_active ? 'bg-tkp-soft text-tkp' : 'bg-surface-container text-secondary'
                        }`}
                      >
                        {ann.is_active ? 'Aktif' : 'Nonaktif'}
                      </span>
                      <span className="text-[10px] uppercase text-secondary">{ann.tone}</span>
                    </div>
                    <p className="text-secondary">{ann.message}</p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onSaveAnnouncement({ ...ann, is_active: !ann.is_active })}
                      className="px-2 py-1 rounded border border-surface-border text-[11px] font-bold cursor-pointer"
                    >
                      {ann.is_active ? 'Matikan' : 'Aktifkan'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteAnnouncement(ann.id)}
                      className="p-1 text-status-danger cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[16px]">delete</span>
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
