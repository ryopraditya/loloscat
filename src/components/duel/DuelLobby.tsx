import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ExamCategory, QuestionPackage } from '../../types';
import { DuelRoomPlayer } from '../../lib/duelRealtime';
import { BOT_PROFILES, getMMRTier } from '../../lib/duelEngine';

interface DuelLobbyProps {
  userMMR: number;
  playerName: string;
  setPlayerName: (name: string) => void;
  selectedAvatar: string;
  setSelectedAvatar: (avatar: string) => void;
  avatarOptions: string[];
  gameMode: 'BOT' | 'ROOM';
  setGameMode: (mode: 'BOT' | 'ROOM') => void;
  botDifficulty: 'EASY' | 'MEDIUM' | 'HARD';
  setBotDifficulty: (diff: 'EASY' | 'MEDIUM' | 'HARD') => void;
  selectedCategory: ExamCategory | 'MIX';
  setSelectedCategory: (cat: ExamCategory | 'MIX') => void;
  selectedPackageId: string;
  setSelectedPackageId: (id: string) => void;
  packages: QuestionPackage[];
  questionCount: number;
  setQuestionCount: (count: number) => void;
  // Room Lobby props
  inRoomLobby: boolean;
  activeRoomCode: string;
  isHost: boolean;
  isLocalReady: boolean;
  setIsLocalReady: (ready: boolean) => void;
  opponentInLobby: DuelRoomPlayer | null;
  inputRoomCode: string;
  setInputRoomCode: (code: string) => void;
  copiedRoomCode: boolean;
  roomAlert: string | null;
  realtimeConnState: 'connected' | 'connecting' | 'disconnected';
  // Action Handlers
  onStartBotDuel: () => void;
  onCreateRoom: () => void;
  onJoinRoom: () => void;
  onLeaveRoom: () => void;
  onStartRoomMatch: () => void;
  onToggleReady: () => void;
  onCopyRoomCode: () => void;
}

export const DuelLobby: React.FC<DuelLobbyProps> = ({
  userMMR,
  playerName,
  setPlayerName,
  selectedAvatar,
  setSelectedAvatar,
  avatarOptions,
  gameMode,
  setGameMode,
  botDifficulty,
  setBotDifficulty,
  selectedCategory,
  setSelectedCategory,
  selectedPackageId,
  setSelectedPackageId,
  packages,
  questionCount,
  setQuestionCount,
  inRoomLobby,
  activeRoomCode,
  isHost,
  isLocalReady,
  opponentInLobby,
  inputRoomCode,
  setInputRoomCode,
  copiedRoomCode,
  roomAlert,
  realtimeConnState,
  onStartBotDuel,
  onCreateRoom,
  onJoinRoom,
  onLeaveRoom,
  onStartRoomMatch,
  onToggleReady,
  onCopyRoomCode,
}) => {
  const navigate = useNavigate();
  const mmrTier = getMMRTier(userMMR);

  // If currently in a Room Waiting Lobby
  if (inRoomLobby) {
    return (
      <div className="max-w-xl mx-auto space-y-6">
        <div className="card-util p-6 sm:p-8 bg-surface-container-lowest border border-surface-border rounded-2xl space-y-6 shadow-xl text-center">
          <div className="space-y-2">
            <span className="text-[11px] font-bold tracking-widest text-primary uppercase bg-primary/10 px-3 py-1 rounded-full inline-block">
              Ruang Tunggu Duel Multiplayer
            </span>
            <h2 className="font-display-lg text-2xl sm:text-3xl font-extrabold text-on-surface">
              KODE RUANG: <span className="text-primary font-data-mono">{activeRoomCode}</span>
            </h2>
            <p className="text-xs text-secondary max-w-md mx-auto">
              Bagikan kode ruang ini ke teman seperjuangan CPNS untuk bertanding langsung!
            </p>
          </div>

          {/* Room Code Action */}
          <div className="flex items-center justify-center gap-2">
            <button
              type="button"
              onClick={onCopyRoomCode}
              className="px-4 py-2 bg-surface-container border border-surface-border rounded-xl text-xs font-bold text-on-surface hover:bg-surface-container-high transition-all flex items-center gap-1.5 shadow-xs"
            >
              <span className="material-symbols-outlined text-[16px]">
                {copiedRoomCode ? 'check' : 'content_copy'}
              </span>
              <span>{copiedRoomCode ? 'Tersalin!' : 'Salin Kode Ruang'}</span>
            </button>

            <div className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-surface-container text-[11px] font-data-mono border border-surface-border">
              <span className={`w-2 h-2 rounded-full ${
                realtimeConnState === 'connected' ? 'bg-status-success' : 'bg-amber-400 animate-pulse'
              }`} />
              <span className="capitalize">{realtimeConnState}</span>
            </div>
          </div>

          {/* Alert Message */}
          {roomAlert && (
            <div className="p-3 bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300 rounded-xl text-xs flex items-center justify-center gap-2">
              <span className="material-symbols-outlined text-[18px]">info</span>
              <span>{roomAlert}</span>
            </div>
          )}

          {/* Players Comparison Arena */}
          <div className="grid grid-cols-2 gap-4 my-6">
            {/* Player 1 (You) */}
            <div className="p-4 rounded-xl border-2 border-primary bg-surface-container-low/60 space-y-3">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-tiu-soft text-sky-brand flex items-center justify-center">
                <span className="material-symbols-outlined text-[30px]">{selectedAvatar}</span>
              </div>
              <div>
                <span className="font-bold text-xs sm:text-sm text-on-surface block truncate">{playerName}</span>
                <span className="text-[10px] text-primary font-bold inline-flex items-center gap-1">
                  {isHost && <span className="material-symbols-outlined text-[13px]">workspace_premium</span>}
                  <span>{isHost ? 'HOST RUANG' : 'PESERTA'}</span>
                </span>
              </div>
              <div>
                <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                  isLocalReady ? 'bg-status-success text-white' : 'bg-secondary/20 text-secondary'
                }`}>
                  {isLocalReady ? 'SIAP BERTANDING' : 'BELUM SIAP'}
                </span>
              </div>
            </div>

            {/* Player 2 (Opponent) */}
            <div className={`p-4 rounded-xl border-2 ${
              opponentInLobby ? 'border-secondary bg-surface-container-low/60' : 'border-dashed border-surface-border bg-surface-container-lowest'
            } space-y-3 flex flex-col justify-center items-center`}>
              {opponentInLobby ? (
                <>
                  <div className="w-14 h-14 mx-auto rounded-2xl bg-surface-container text-on-surface-variant flex items-center justify-center">
                    <span className="material-symbols-outlined text-[30px]">{opponentInLobby.avatar || 'target'}</span>
                  </div>
                  <div>
                    <span className="font-bold text-xs sm:text-sm text-on-surface block truncate">
                      {opponentInLobby.name}
                    </span>
                    <span className="text-[10px] text-secondary font-bold inline-flex items-center gap-1">
                      {opponentInLobby.isHost && <span className="material-symbols-outlined text-[13px]">workspace_premium</span>}
                      <span>{opponentInLobby.isHost ? 'HOST RUANG' : 'LAWAN'}</span>
                    </span>
                  </div>
                  <div>
                    <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                      opponentInLobby.isReady ? 'bg-status-success text-white' : 'bg-secondary/20 text-secondary'
                    }`}>
                      {opponentInLobby.isReady ? 'SIAP BERTANDING' : 'BELUM SIAP'}
                    </span>
                  </div>
                </>
              ) : (
                <div className="space-y-2 text-center py-4">
                  <div className="w-10 h-10 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
                  <p className="text-xs text-secondary font-medium">Menunggu lawan bergabung...</p>
                </div>
              )}
            </div>
          </div>

          {/* Control Buttons */}
          <div className="flex items-center gap-3 pt-2">
            <button
              type="button"
              onClick={onLeaveRoom}
              className="flex-1 py-3 border border-surface-border text-on-surface rounded-xl font-bold text-xs sm:text-sm hover:bg-surface-container transition-colors"
            >
              Tinggalkan Ruang
            </button>

            {isHost ? (
              <button
                type="button"
                disabled={!opponentInLobby}
                onClick={onStartRoomMatch}
                className="flex-1 py-3 bg-primary text-on-primary rounded-xl font-bold text-xs sm:text-sm hover:bg-surface-tint transition-all shadow-md shadow-primary/20 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Mulai Pertandingan
              </button>
            ) : (
              <button
                type="button"
                onClick={onToggleReady}
                className={`flex-1 py-3 rounded-xl font-bold text-xs sm:text-sm transition-all shadow-md ${
                  isLocalReady
                    ? 'bg-status-success text-white'
                    : 'bg-primary text-on-primary hover:bg-surface-tint'
                }`}
              >
                {isLocalReady ? 'Batalkan Siap' : 'Saya Siap!'}
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Header Banner */}
      <div className="card-academic p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-tiu-soft text-sky-brand flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[22px]">sports_esports</span>
            </span>
            <h1 className="text-xl sm:text-2xl font-extrabold text-on-surface">
              Arena Duel CAT 1 vs 1
            </h1>
          </div>
          <p className="text-xs text-secondary leading-relaxed max-w-lg">
            Uji refleks dan ketepatan materi SKD serta SKB formasi dalam duel adu cepat real-time!
          </p>
        </div>

        {/* MMR Badge */}
        <div className="flex items-center gap-3 bg-surface-container-low px-4 py-2.5 rounded-xl border border-surface-border shrink-0">
          <span className="w-9 h-9 rounded-xl bg-sun-soft text-[#5A3A00] flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[20px]">{mmrTier.badge}</span>
          </span>
          <div>
            <span className="text-[10px] font-bold text-secondary uppercase tracking-wider block">
              Peringkat MMR
            </span>
            <div className="flex items-center gap-1.5">
              <span className="font-bold text-xs text-on-surface">{mmrTier.name}</span>
              <span className="font-data-mono text-xs font-extrabold text-primary tabular-nums">({userMMR} pts)</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Duel Setup Card */}
      <div className="card-academic p-6 sm:p-8 space-y-6">
        {/* Game Mode Selector */}
        <div>
          <label className="block text-xs font-bold text-on-surface mb-2 uppercase tracking-wider">
            Pilih Mode Duel
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setGameMode('BOT')}
              className={`p-4 rounded-xl border text-left flex items-start gap-3 transition-all cursor-pointer ${
                gameMode === 'BOT'
                  ? 'border-primary bg-tiu-soft/60 ring-2 ring-primary/30'
                  : 'border-surface-border bg-surface-container-low hover:bg-surface-container'
              }`}
            >
              <span className="w-10 h-10 rounded-xl bg-surface-container-lowest border border-surface-border text-sky-brand flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[22px]">smart_toy</span>
              </span>
              <div>
                <span className="font-bold text-xs sm:text-sm text-on-surface block">Lawan Bot Simulasi</span>
                <span className="text-[11px] text-secondary leading-tight mt-0.5 block">
                  Latihan instan kapan saja melawan AI dengan berbagai level keahlian
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setGameMode('ROOM')}
              className={`p-4 rounded-xl border text-left flex items-start gap-3 transition-all cursor-pointer ${
                gameMode === 'ROOM'
                  ? 'border-primary bg-tiu-soft/60 ring-2 ring-primary/30'
                  : 'border-surface-border bg-surface-container-low hover:bg-surface-container'
              }`}
            >
              <span className="w-10 h-10 rounded-xl bg-surface-container-lowest border border-surface-border text-tkp flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[22px]">public</span>
              </span>
              <div>
                <span className="font-bold text-xs sm:text-sm text-on-surface block">Multiplayer Realtime</span>
                <span className="text-[11px] text-secondary leading-tight mt-0.5 block">
                  Adu cepat langsung bersama teman secara real-time melalui Kode Ruang
                </span>
              </div>
            </button>
          </div>
        </div>

        {/* Player Profile Customizer */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-surface-border pt-5">
          <div>
            <label className="block text-xs font-bold text-on-surface mb-1.5">
              Nama Peserta Duel
            </label>
            <input
              type="text"
              value={playerName}
              onChange={(e) => setPlayerName(e.target.value)}
              placeholder="Masukkan nama alias..."
              className="w-full px-3.5 py-2.5 border border-surface-border rounded-xl text-xs bg-surface-container-lowest text-on-surface focus:outline-none focus:border-primary font-medium"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-on-surface mb-1.5">
              Pilih Ikon Avatar
            </label>
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {avatarOptions.map((av) => (
                <button
                  key={av}
                  type="button"
                  onClick={() => setSelectedAvatar(av)}
                  className={`w-9 h-9 rounded-xl flex items-center justify-center border transition-all shrink-0 cursor-pointer ${
                    selectedAvatar === av
                      ? 'border-primary bg-tiu-soft text-sky-brand ring-2 ring-primary/30 scale-105'
                      : 'border-surface-border bg-surface-container-low text-secondary hover:bg-surface-container'
                  }`}
                >
                  <span className="material-symbols-outlined text-[19px]">{av}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* BOT MODE SETTINGS */}
        {gameMode === 'BOT' && (
          <div className="space-y-4 border-t border-surface-border pt-5">
            <div>
              <label className="block text-xs font-bold text-on-surface mb-2 uppercase tracking-wider">
                Tingkat Kesulitan Bot
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {(['EASY', 'MEDIUM', 'HARD'] as const).map((diff) => {
                  const botInfo = BOT_PROFILES.find((b) => b.difficulty === diff) || BOT_PROFILES[1];
                  return (
                    <button
                      key={diff}
                      type="button"
                      onClick={() => setBotDifficulty(diff)}
                      className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                        botDifficulty === diff
                          ? 'border-primary bg-tiu-soft/60 ring-2 ring-primary/30'
                          : 'border-surface-border bg-surface-container-low hover:bg-surface-container'
                      }`}
                    >
                      <div className="flex items-center gap-2 mb-1">
                        <span className="w-7 h-7 rounded-lg bg-surface-container-lowest border border-surface-border text-sky-brand flex items-center justify-center shrink-0">
                          <span className="material-symbols-outlined text-[16px]">{botInfo.avatar}</span>
                        </span>
                        <span className="font-bold text-xs text-on-surface truncate">{botInfo.name}</span>
                      </div>
                      <span className="text-[10px] text-secondary block font-data-mono">
                        Akurasi: {Math.round(botInfo.accuracy * 100)}%
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Category & Rounds */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-on-surface mb-1.5">
                  Materi Soal
                </label>
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value as any)}
                  className="w-full px-3.5 py-2.5 border border-surface-border rounded-xl text-xs bg-surface-container-lowest text-on-surface focus:outline-none focus:border-primary font-medium"
                >
                  <option value="MIX">Acak Campuran (Semua Materi)</option>
                  <option value="TWK">Tes Wawasan Kebangsaan (TWK)</option>
                  <option value="TIU">Tes Inteligensia Umum (TIU)</option>
                  <option value="TKP">Tes Karakteristik Pribadi (TKP)</option>
                  <option value="SKB">SKB Formasi (Statistisi BPS &amp; Umum)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-on-surface mb-1.5">
                  Jumlah Ronde
                </label>
                <select
                  value={questionCount}
                  onChange={(e) => setQuestionCount(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 border border-surface-border rounded-xl text-xs bg-surface-bright text-on-surface focus:outline-none focus:border-primary font-medium"
                >
                  <option value={5}>5 Soal (Kilat ~2 Menit)</option>
                  <option value={10}>10 Soal (Standar ~4 Menit)</option>
                  <option value={15}>15 Soal (Maraton ~6 Menit)</option>
                </select>
              </div>
            </div>

            <button
              type="button"
              onClick={onStartBotDuel}
              className="w-full py-3.5 bg-primary text-on-primary rounded-xl font-bold text-sm hover:bg-surface-tint transition-all shadow-lg shadow-primary/20 flex items-center justify-center gap-2 mt-2"
            >
              <span className="material-symbols-outlined text-[20px]">sports_esports</span>
              <span>Mulai Duel Lawan Bot</span>
            </button>
          </div>
        )}

        {/* ROOM MODE SETTINGS */}
        {gameMode === 'ROOM' && (
          <div className="space-y-4 border-t border-surface-border pt-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Host Room Option */}
              <div className="p-4 rounded-xl border border-surface-border bg-surface-container-low space-y-3">
                <span className="font-bold text-xs sm:text-sm text-on-surface block">
                  1. Buat Ruang Pertandingan Baru
                </span>
                <p className="text-[11px] text-secondary leading-relaxed">
                  Buat ruang duel baru, tentukan kategori materi, dan undang teman dengan membagikan kode ruang.
                </p>
                <button
                  type="button"
                  onClick={onCreateRoom}
                  className="w-full py-2.5 bg-primary text-on-primary rounded-xl font-bold text-xs hover:bg-surface-tint transition-colors flex items-center justify-center gap-1.5"
                >
                  <span className="material-symbols-outlined text-[16px]">add_circle</span>
                  <span>Buat Ruang Baru</span>
                </button>
              </div>

              {/* Join Room Option */}
              <div className="p-4 rounded-xl border border-surface-border bg-surface-container-low space-y-3">
                <span className="font-bold text-xs sm:text-sm text-on-surface block">
                  2. Gabung dengan Kode Ruang
                </span>
                <p className="text-[11px] text-secondary leading-relaxed">
                  Masukkan 6 karakter kode ruang yang diberikan oleh Host duel Anda.
                </p>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={inputRoomCode}
                    onChange={(e) => setInputRoomCode(e.target.value.toUpperCase())}
                    placeholder="Contoh: CAT-99"
                    maxLength={10}
                    className="flex-1 px-3 py-2 border border-surface-border rounded-xl text-xs bg-surface-bright text-on-surface focus:outline-none focus:border-primary font-data-mono font-bold uppercase text-center"
                  />
                  <button
                    type="button"
                    disabled={!inputRoomCode.trim()}
                    onClick={onJoinRoom}
                    className="px-4 py-2 bg-primary text-on-primary rounded-xl font-bold text-xs hover:bg-surface-tint transition-colors disabled:opacity-50"
                  >
                    Gabung
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
