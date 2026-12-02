import React, { useState, useMemo } from 'react';
import { DuelRoomRecord, LeaderboardEntry, ManagedUserRecord } from '../../types';
import { SuspiciousLeaderboardFlag } from '../../lib/backend';

interface AdminUsersModerationTabProps {
  users: ManagedUserRecord[];
  leaderboard: LeaderboardEntry[];
  suspiciousFlags: SuspiciousLeaderboardFlag[];
  activeSeason: string;
  duelRooms: DuelRoomRecord[];
  currentAdminId?: string;
  onToggleSuspend: (userId: string, suspend: boolean, reason: string) => Promise<void>;
  onDeleteLeaderboardEntry: (entryId: string) => Promise<void>;
  onResetSeason: (newSeasonName: string) => Promise<void>;
  onCloseDuelRoom: (roomId: string) => Promise<void>;
  onCleanupStaleRooms: () => Promise<void>;
}

export const AdminUsersModerationTab: React.FC<AdminUsersModerationTabProps> = ({
  users,
  leaderboard,
  suspiciousFlags,
  activeSeason,
  duelRooms,
  currentAdminId,
  onToggleSuspend,
  onDeleteLeaderboardEntry,
  onResetSeason,
  onCloseDuelRoom,
  onCleanupStaleRooms,
}) => {
  const [userSearch, setUserSearch] = useState('');
  const [newSeason, setNewSeason] = useState(activeSeason || 'Musim 2026-S2');

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        (u.email || '').toLowerCase().includes(q) ||
        (u.full_name || '').toLowerCase().includes(q) ||
        (u.selected_formation || '').toLowerCase().includes(q)
    );
  }, [users, userSearch]);

  const suspiciousIds = useMemo(
    () => new Map(suspiciousFlags.map((f) => [f.entry.id, f.reason])),
    [suspiciousFlags]
  );

  return (
    <div className="space-y-6">
      {/* User Directory */}
      <div className="card-academic p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-surface-border pb-3">
          <h3 className="font-bold text-sm text-on-surface flex items-center gap-2">
            <span className="material-symbols-outlined text-sky-brand text-[18px]">manage_accounts</span>
            <span>Direktori &amp; Status Peserta ({users.length})</span>
          </h3>
          <input
            type="text"
            value={userSearch}
            onChange={(e) => setUserSearch(e.target.value)}
            placeholder="Cari nama, email, atau formasi..."
            className="px-3 py-1.5 rounded-lg border border-surface-border bg-surface-container-lowest text-xs w-full sm:w-64"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="text-[11px] uppercase text-secondary border-b border-surface-border">
              <tr>
                <th className="py-2 pr-3">Pengguna</th>
                <th className="py-2 px-2">Provider &amp; Role</th>
                <th className="py-2 px-2">Formasi SKB</th>
                <th className="py-2 px-2">Status</th>
                <th className="py-2 pl-2 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border">
              {filteredUsers.map((u) => {
                const isSelf = u.id === currentAdminId || u.role === 'ADMIN';
                return (
                  <tr key={u.id} className="hover:bg-surface-container-low/60">
                    <td className="py-2.5 pr-3">
                      <div className="font-bold text-on-surface">{u.full_name || 'Tanpa Nama'}</div>
                      <div className="text-[11px] text-secondary font-data-mono">{u.email}</div>
                    </td>
                    <td className="py-2.5 px-2">
                      <span className="px-2 py-0.5 rounded bg-surface-container text-[10px] font-bold uppercase mr-1.5">
                        {u.auth_provider}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          u.role === 'ADMIN' ? 'bg-primary text-on-primary' : 'bg-tiu-soft text-tiu'
                        }`}
                      >
                        {u.role}
                      </span>
                    </td>
                    <td className="py-2.5 px-2 text-secondary">{u.selected_formation || 'statistisi_bps'}</td>
                    <td className="py-2.5 px-2">
                      {u.is_suspended ? (
                        <span className="px-2 py-0.5 rounded-full bg-twk-soft text-status-danger text-[10px] font-bold">
                          Ditangguhkan
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full bg-tkp-soft text-tkp text-[10px] font-bold">
                          Aktif
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 pl-2 text-right">
                      {!isSelf && (
                        <button
                          type="button"
                          onClick={() => {
                            if (u.is_suspended) {
                              void onToggleSuspend(u.id, false, '');
                            } else {
                              const reason =
                                window.prompt('Alasan penangguhan akun:', 'Pelanggaran tata tertib platform') ||
                                'Dinonaktifkan oleh Administrator.';
                              void onToggleSuspend(u.id, true, reason);
                            }
                          }}
                          className={`px-3 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                            u.is_suspended
                              ? 'bg-tkp-soft text-tkp hover:bg-tkp hover:text-white'
                              : 'bg-twk-soft text-status-danger hover:bg-status-danger hover:text-white'
                          }`}
                        >
                          {u.is_suspended ? 'Aktifkan' : 'Suspend'}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Leaderboard Anti-Cheat Moderation */}
      <div className="card-academic p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-surface-border pb-3">
          <div>
            <h3 className="font-bold text-sm text-on-surface flex items-center gap-2">
              <span className="material-symbols-outlined text-amber-600 text-[18px]">verified_user</span>
              <span>Moderasi Leaderboard &amp; Anti-Cheat ({leaderboard.length} Entri)</span>
            </h3>
            <p className="text-[11px] text-secondary mt-0.5">
              Musim aktif: <b className="text-on-surface">{activeSeason}</b> · {suspiciousFlags.length} skor ditandai mencurigakan
            </p>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="text"
              value={newSeason}
              onChange={(e) => setNewSeason(e.target.value)}
              placeholder="Nama musim baru"
              className="px-3 py-1.5 rounded-lg border border-surface-border bg-surface-container-lowest text-xs w-40"
            />
            <button
              type="button"
              onClick={() => {
                if (window.confirm(`Reset leaderboard dan buka musim "${newSeason}"?`)) {
                  void onResetSeason(newSeason);
                }
              }}
              className="btn-secondary py-1.5 px-3 text-xs text-status-danger border-status-danger/30"
            >
              Reset Musim
            </button>
          </div>
        </div>

        {leaderboard.length === 0 ? (
          <p className="text-xs text-secondary text-center py-6">Leaderboard masih kosong.</p>
        ) : (
          <div className="overflow-x-auto max-h-80 overflow-y-auto">
            <table className="w-full text-xs text-left">
              <thead className="text-[11px] uppercase text-secondary border-b border-surface-border">
                <tr>
                  <th className="py-2 pr-2">#</th>
                  <th className="py-2 pr-3">Peserta</th>
                  <th className="py-2 px-2">Paket</th>
                  <th className="py-2 px-2">Skor</th>
                  <th className="py-2 px-2">Durasi</th>
                  <th className="py-2 px-2">Flag</th>
                  <th className="py-2 pl-2 text-right">Hapus</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-border">
                {leaderboard.slice(0, 40).map((entry) => {
                  const flagReason = suspiciousIds.get(entry.id);
                  return (
                    <tr
                      key={entry.id}
                      className={flagReason ? 'bg-twk-soft/40' : 'hover:bg-surface-container-low/60'}
                    >
                      <td className="py-2 pr-2 font-bold tabular-nums">{entry.rank ?? '-'}</td>
                      <td className="py-2 pr-3 font-semibold text-on-surface">{entry.user_name}</td>
                      <td className="py-2 px-2 text-secondary truncate max-w-[180px]">{entry.package_title}</td>
                      <td className="py-2 px-2 font-extrabold tabular-nums">{entry.total_score}</td>
                      <td className="py-2 px-2 tabular-nums">{entry.time_spent_seconds}s</td>
                      <td className="py-2 px-2">
                        {flagReason ? (
                          <span className="px-2 py-0.5 rounded bg-status-danger text-white text-[10px] font-bold">
                            {flagReason}
                          </span>
                        ) : (
                          <span className="text-[10px] text-tkp font-bold">Wajar</span>
                        )}
                      </td>
                      <td className="py-2 pl-2 text-right">
                        <button
                          type="button"
                          onClick={() => onDeleteLeaderboardEntry(entry.id)}
                          className="p-1 text-status-danger cursor-pointer"
                          title="Hapus skor"
                        >
                          <span className="material-symbols-outlined text-[16px]">delete</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Duel Rooms Monitor */}
      <div className="card-academic p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-surface-border pb-3">
          <h3 className="font-bold text-sm text-on-surface flex items-center gap-2">
            <span className="material-symbols-outlined text-tkp text-[18px]">swords</span>
            <span>Monitor Room Duel Multiplayer ({duelRooms.length})</span>
          </h3>
          <button type="button" onClick={onCleanupStaleRooms} className="btn-secondary py-1.5 px-3 text-xs">
            <span className="material-symbols-outlined text-[15px]">cleaning_services</span>
            <span>Bersihkan Room Usang (&gt;24 jam)</span>
          </button>
        </div>

        {duelRooms.length === 0 ? (
          <p className="text-xs text-secondary text-center py-6">Tidak ada room duel multiplayer aktif.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="text-[11px] uppercase text-secondary border-b border-surface-border">
                <tr>
                  <th className="py-2 pr-3">Kode Room</th>
                  <th className="py-2 px-2">Kategori</th>
                  <th className="py-2 px-2">Pemain</th>
                  <th className="py-2 px-2">Status</th>
                  <th className="py-2 pl-2 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-border">
                {duelRooms.map((room) => (
                  <tr key={room.id} className="hover:bg-surface-container-low/60">
                    <td className="py-2 pr-3 font-data-mono font-bold text-sky-brand">{room.room_code}</td>
                    <td className="py-2 px-2">{room.category} ({room.question_count} soal)</td>
                    <td className="py-2 px-2 text-secondary">
                      {room.host_player?.name || 'Host'} vs {room.guest_player?.name || 'Menunggu...'}
                    </td>
                    <td className="py-2 px-2">
                      <span className="px-2 py-0.5 rounded bg-surface-container text-[10px] font-bold">
                        {room.status}
                      </span>
                    </td>
                    <td className="py-2 pl-2 text-right">
                      {room.status !== 'FINISHED' && (
                        <button
                          type="button"
                          onClick={() => onCloseDuelRoom(room.id)}
                          className="px-2.5 py-1 rounded bg-twk-soft text-status-danger text-[11px] font-bold cursor-pointer"
                        >
                          Tutup Paksa
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
