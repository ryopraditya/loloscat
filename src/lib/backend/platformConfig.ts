import {
  Announcement,
  AppSettings,
  QuestionReport,
  QuestionReportReason,
  UserProfile,
} from '../../types';
import { SKB_FORMATIONS, SKBFormation } from '../formations';
import { supabase } from '../supabase';
import { safeGetItem, safeSetItem } from './storageAdapter';
import { assertVerifiedAdmin } from './admin';

const SETTINGS_CACHE_KEY = 'loloscat_app_settings';
const ANNOUNCEMENTS_CACHE_KEY = 'loloscat_announcements';
const FORMATIONS_CACHE_KEY = 'loloscat_dynamic_formations';
const REPORTS_CACHE_KEY = 'loloscat_question_reports';

export interface DynamicSKBFormation extends SKBFormation {
  isDefault?: boolean;
  isActive?: boolean;
  sortOrder?: number;
}

export const DEFAULT_APP_SETTINGS: AppSettings = {
  id: 'global',
  passing_grade_twk: 65,
  passing_grade_tiu: 80,
  passing_grade_tkp: 166,
  passing_grade_skb_pct: 65,
  default_skd_duration: 100,
  default_skb_duration: 90,
  maintenance_mode: false,
  maintenance_message:
    'Platform LolosCAT sedang menjalani pemeliharaan terjadwal. Silakan coba beberapa saat lagi.',
  feature_flags: {
    guest_mode: true,
    duel_arena: true,
    ai_tutor: true,
    public_leaderboard: true,
    registration: true,
  },
  ai_global_config: {
    defaultProvider: 'gemini',
    defaultGeminiModel: 'gemini-3.7-flash',
    defaultGroqModel: 'qwen/qwen3.6-27b',
    systemPromptOverride: '',
  },
  active_season: 'Musim 2026-S1',
};

function mergeSettings(raw: Partial<AppSettings> | null | undefined): AppSettings {
  if (!raw) return DEFAULT_APP_SETTINGS;
  return {
    ...DEFAULT_APP_SETTINGS,
    ...raw,
    feature_flags: {
      ...DEFAULT_APP_SETTINGS.feature_flags,
      ...(raw.feature_flags || {}),
    },
    ai_global_config: {
      ...DEFAULT_APP_SETTINGS.ai_global_config,
      ...(raw.ai_global_config || {}),
    },
  };
}

export function getCachedAppSettings(): AppSettings {
  const raw = safeGetItem(SETTINGS_CACHE_KEY);
  if (!raw) return DEFAULT_APP_SETTINGS;
  try {
    return mergeSettings(JSON.parse(raw));
  } catch {
    return DEFAULT_APP_SETTINGS;
  }
}

export async function getAppSettings(): Promise<AppSettings> {
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('app_settings')
        .select('*')
        .eq('id', 'global')
        .maybeSingle();
      if (!error && data) {
        const merged = mergeSettings(data as Partial<AppSettings>);
        safeSetItem(SETTINGS_CACHE_KEY, JSON.stringify(merged));
        return merged;
      }
    } catch (err) {
      console.warn('Supabase getAppSettings fallback:', err);
    }
  }
  return getCachedAppSettings();
}

export async function saveAppSettings(patch: Partial<AppSettings>): Promise<AppSettings> {
  const admin = assertVerifiedAdmin();
  const current = await getAppSettings();
  const next: AppSettings = mergeSettings({
    ...current,
    ...patch,
    feature_flags: {
      ...current.feature_flags,
      ...(patch.feature_flags || {}),
    },
    ai_global_config: {
      ...current.ai_global_config,
      ...(patch.ai_global_config || {}),
    },
    updated_at: new Date().toISOString(),
    updated_by: admin.email,
  });

  if (supabase) {
    try {
      const { error } = await supabase.from('app_settings').upsert(
        {
          id: 'global',
          passing_grade_twk: next.passing_grade_twk,
          passing_grade_tiu: next.passing_grade_tiu,
          passing_grade_tkp: next.passing_grade_tkp,
          passing_grade_skb_pct: next.passing_grade_skb_pct,
          default_skd_duration: next.default_skd_duration,
          default_skb_duration: next.default_skb_duration,
          maintenance_mode: next.maintenance_mode,
          maintenance_message: next.maintenance_message,
          feature_flags: next.feature_flags,
          ai_global_config: next.ai_global_config,
          active_season: next.active_season,
          updated_at: next.updated_at,
          updated_by: admin.email,
        },
        { onConflict: 'id' }
      );
      if (error) {
        console.warn('Supabase saveAppSettings error:', error.message);
      }
    } catch (err) {
      console.warn('Supabase saveAppSettings error:', err);
    }
  }

  safeSetItem(SETTINGS_CACHE_KEY, JSON.stringify(next));
  return next;
}

function getCachedAnnouncements(): Announcement[] {
  const raw = safeGetItem(ANNOUNCEMENTS_CACHE_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function getAllAnnouncements(): Promise<Announcement[]> {
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('announcements')
        .select('*')
        .order('created_at', { ascending: false });
      if (!error && data) {
        const list = data as Announcement[];
        safeSetItem(ANNOUNCEMENTS_CACHE_KEY, JSON.stringify(list));
        return list;
      }
    } catch (err) {
      console.warn('Supabase getAllAnnouncements fallback:', err);
    }
  }
  return getCachedAnnouncements();
}

export async function getActiveAnnouncements(): Promise<Announcement[]> {
  const all = await getAllAnnouncements();
  const now = Date.now();
  return all.filter((a) => {
    if (!a.is_active) return false;
    if (a.starts_at && new Date(a.starts_at).getTime() > now) return false;
    if (a.ends_at && new Date(a.ends_at).getTime() < now) return false;
    return true;
  });
}

export async function saveAnnouncement(
  item: Omit<Announcement, 'id' | 'created_at'> & { id?: string }
): Promise<Announcement> {
  const admin = assertVerifiedAdmin();
  const id = item.id || 'ann-' + Math.random().toString(36).substring(2, 9);
  const record: Announcement = {
    id,
    title: item.title.trim(),
    message: item.message.trim(),
    tone: item.tone || 'info',
    cta_label: item.cta_label || null,
    cta_url: item.cta_url || null,
    is_active: item.is_active ?? true,
    starts_at: item.starts_at || null,
    ends_at: item.ends_at || null,
    created_by: admin.email,
    created_at: new Date().toISOString(),
  };

  if (supabase) {
    try {
      await supabase.from('announcements').upsert(
        {
          id: record.id,
          title: record.title,
          message: record.message,
          tone: record.tone,
          cta_label: record.cta_label,
          cta_url: record.cta_url,
          is_active: record.is_active,
          starts_at: record.starts_at,
          ends_at: record.ends_at,
          created_by: record.created_by,
          created_at: record.created_at,
        },
        { onConflict: 'id' }
      );
    } catch (err) {
      console.warn('Supabase saveAnnouncement error:', err);
    }
  }

  const current = getCachedAnnouncements();
  const updated = [record, ...current.filter((a) => a.id !== record.id)];
  safeSetItem(ANNOUNCEMENTS_CACHE_KEY, JSON.stringify(updated));
  return record;
}

export async function deleteAnnouncement(id: string): Promise<void> {
  assertVerifiedAdmin();
  if (supabase) {
    try {
      await supabase.from('announcements').delete().eq('id', id);
    } catch (err) {
      console.warn('Supabase deleteAnnouncement error:', err);
    }
  }
  const current = getCachedAnnouncements();
  safeSetItem(
    ANNOUNCEMENTS_CACHE_KEY,
    JSON.stringify(current.filter((a) => a.id !== id))
  );
}

function getDefaultDynamicFormations(): DynamicSKBFormation[] {
  return SKB_FORMATIONS.map((f, idx) => ({
    ...f,
    isDefault: f.id === 'statistisi_bps',
    isActive: true,
    sortOrder: idx + 1,
  }));
}

export function getCachedFormations(): DynamicSKBFormation[] {
  const raw = safeGetItem(FORMATIONS_CACHE_KEY);
  if (!raw) return getDefaultDynamicFormations();
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : getDefaultDynamicFormations();
  } catch {
    return getDefaultDynamicFormations();
  }
}

export async function getDynamicFormations(includeInactive = false): Promise<DynamicSKBFormation[]> {
  let list = getCachedFormations();
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('skb_formations')
        .select('*')
        .order('sort_order', { ascending: true });
      if (!error && data && data.length > 0) {
        list = data.map((row: any) => ({
          id: row.id,
          name: row.name,
          agency: row.agency,
          examType: row.exam_type || 'SKB',
          description: row.description || '',
          defaultDurationMinutes: row.default_duration_minutes || 90,
          clusters: Array.isArray(row.clusters) ? row.clusters : [],
          isDefault: Boolean(row.is_default),
          isActive: row.is_active !== false,
          sortOrder: row.sort_order ?? 10,
        }));
        safeSetItem(FORMATIONS_CACHE_KEY, JSON.stringify(list));
      }
    } catch (err) {
      console.warn('Supabase getDynamicFormations fallback:', err);
    }
  }
  return includeInactive ? list : list.filter((f) => f.isActive !== false);
}

export async function saveFormation(formation: DynamicSKBFormation): Promise<DynamicSKBFormation> {
  assertVerifiedAdmin();
  const normalized: DynamicSKBFormation = {
    ...formation,
    id: formation.id.trim().toLowerCase().replace(/[^a-z0-9_]+/g, '_'),
    name: formation.name.trim(),
    agency: formation.agency.trim(),
    examType: formation.examType.trim() || 'SKB_CUSTOM',
    defaultDurationMinutes: Math.max(10, Number(formation.defaultDurationMinutes) || 90),
    clusters: Array.isArray(formation.clusters) ? formation.clusters : ['umum'],
    isActive: formation.isActive !== false,
    isDefault: Boolean(formation.isDefault),
    sortOrder: formation.sortOrder ?? 10,
  };

  if (supabase) {
    try {
      if (normalized.isDefault) {
        await supabase.from('skb_formations').update({ is_default: false }).neq('id', normalized.id);
      }
      await supabase.from('skb_formations').upsert(
        {
          id: normalized.id,
          name: normalized.name,
          agency: normalized.agency,
          exam_type: normalized.examType,
          description: normalized.description,
          default_duration_minutes: normalized.defaultDurationMinutes,
          clusters: normalized.clusters,
          is_default: normalized.isDefault,
          is_active: normalized.isActive,
          sort_order: normalized.sortOrder,
        },
        { onConflict: 'id' }
      );
    } catch (err) {
      console.warn('Supabase saveFormation error:', err);
    }
  }

  const current = getCachedFormations();
  const baseList = normalized.isDefault
    ? current.map((f) => ({ ...f, isDefault: false }))
    : current;
  const idx = baseList.findIndex((f) => f.id === normalized.id);
  const updated =
    idx >= 0
      ? baseList.map((f, i) => (i === idx ? normalized : f))
      : [...baseList, normalized];
  safeSetItem(FORMATIONS_CACHE_KEY, JSON.stringify(updated));
  return normalized;
}

export async function deleteFormation(formationId: string): Promise<void> {
  assertVerifiedAdmin();
  if (supabase) {
    try {
      await supabase.from('skb_formations').delete().eq('id', formationId);
    } catch (err) {
      console.warn('Supabase deleteFormation error:', err);
    }
  }
  const current = getCachedFormations().filter((f) => f.id !== formationId);
  safeSetItem(FORMATIONS_CACHE_KEY, JSON.stringify(current));
}

export async function setDefaultFormation(formationId: string): Promise<void> {
  assertVerifiedAdmin();
  const current = getCachedFormations();
  const target = current.find((f) => f.id === formationId);
  if (!target) return;
  await saveFormation({ ...target, isDefault: true, isActive: true });
}

export function getCachedQuestionReports(): QuestionReport[] {
  const raw = safeGetItem(REPORTS_CACHE_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function submitQuestionReport(input: {
  question_id: string;
  package_id?: string | null;
  question_preview?: string;
  reason: QuestionReportReason;
  details?: string;
  reporter?: Pick<UserProfile, 'id' | 'email' | 'name'> | null;
}): Promise<QuestionReport> {
  const id = 'rep-' + Math.random().toString(36).substring(2, 9);
  const report: QuestionReport = {
    id,
    question_id: input.question_id,
    package_id: input.package_id || null,
    question_preview: (input.question_preview || '').slice(0, 180),
    reporter_id: input.reporter?.id || null,
    reporter_email: input.reporter?.email || 'tamu@loloscat.local',
    reporter_name: input.reporter?.name || 'Peserta',
    reason: input.reason,
    details: (input.details || '').trim(),
    status: 'OPEN',
    admin_note: null,
    resolved_at: null,
    created_at: new Date().toISOString(),
  };

  if (supabase) {
    try {
      const { data: sess } = await supabase.auth.getSession();
      const uid = sess?.session?.user?.id || null;
      if (uid) {
        await supabase.from('question_reports').insert([
          {
            id: report.id,
            question_id: report.question_id,
            package_id: report.package_id,
            question_preview: report.question_preview,
            reporter_id: uid,
            reporter_email: report.reporter_email,
            reporter_name: report.reporter_name,
            reason: report.reason,
            details: report.details,
            status: 'OPEN',
          },
        ]);
      }
    } catch (err) {
      console.warn('Supabase submitQuestionReport local fallback:', err);
    }
  }

  const current = getCachedQuestionReports();
  safeSetItem(REPORTS_CACHE_KEY, JSON.stringify([report, ...current]));
  return report;
}

export async function syncCurrentUserProfile(
  profile: UserProfile,
  selectedFormation?: string
): Promise<{ is_suspended: boolean; suspended_reason: string | null }> {
  if (!supabase || !profile.id || profile.id.startsWith('usr-')) {
    return { is_suspended: false, suspended_reason: null };
  }
  try {
    const { data: existing } = await supabase
      .from('user_profiles')
      .select('is_suspended, suspended_reason')
      .eq('id', profile.id)
      .maybeSingle();

    await supabase.from('user_profiles').upsert(
      {
        id: profile.id,
        email: profile.email,
        full_name: profile.name || null,
        auth_provider: profile.auth_provider || 'email',
        role: profile.role === 'ADMIN' ? 'ADMIN' : 'PESERTA',
        ...(selectedFormation ? { selected_formation: selectedFormation } : {}),
        last_seen_at: new Date().toISOString(),
      },
      { onConflict: 'id' }
    );

    if (existing) {
      return {
        is_suspended: Boolean(existing.is_suspended),
        suspended_reason: existing.suspended_reason || null,
      };
    }
  } catch (err) {
    console.warn('Supabase syncCurrentUserProfile skipped:', err);
  }
  return { is_suspended: false, suspended_reason: null };
}
