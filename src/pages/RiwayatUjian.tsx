import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { ExamResult } from '../types';

export const RiwayatUjian: React.FC = () => {
  const { results, packages, setActivePackage, userRole, clearAllResultsAndLeaderboard, deleteResult } = useApp();
  const navigate = useNavigate();

  const [showClearModal, setShowClearModal] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<ExamResult | null>(null);
  const [selectedResultDetail, setSelectedResultDetail] = useState<ExamResult | null>(null);
  const [isActionLoading, setIsActionLoading] = useState(false);

  // Performance Analytics
  const stats = useMemo(() => {
    if (results.length === 0) return null;
    const total = results.length;
    const passed = results.filter((r) => r.is_passed).length;
    const avgScore = Math.round(results.reduce((a, r) => a + r.total_score, 0) / total);
    const maxScore = Math.max(...results.map((r) => r.total_score));
    const avgTwk = Math.round(results.reduce((a, r) => a + r.score_twk, 0) / total);
    const avgTiu = Math.round(results.reduce((a, r) => a + r.score_tiu, 0) / total);
    const avgTkp = Math.round(results.reduce((a, r) => a + r.score_tkp, 0) / total);

    return {
      total,
      passed,
      passRate: Math.round((passed / total) * 100),
      avgScore,
      maxScore,
      avgTwk,
      avgTiu,
      avgTkp,
    };
  }, [results]);

  const handleClearAll = async () => {
    setIsActionLoading(true);
    try {
      await clearAllResultsAndLeaderboard();
      setShowClearModal(false);
    } catch (err) {
      console.error('Failed to clear exam history:', err);
    } finally {
      setIsActionLoading(false);
    }
  };

  const handleDeleteItem = async () => {
    if (!itemToDelete) return;
    setIsActionLoading(true);
    try {
      await deleteResult(itemToDelete.id);
      setItemToDelete(null);
    } catch (err) {
      console.error('Failed to delete exam result:', err);
    } finally {
      setIsActionLoading(false);
    }
  };

  return (
    <div className="p-4 md:p-container-padding max-w-max-width-content mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-surface-border pb-4">
        <div>
          <h2 className="font-display-lg text-2xl md:text-3xl font-bold text-on-surface">
            Riwayat Simulasi &amp; Evaluasi
          </h2>
          <p className="font-body-md text-secondary text-sm">
            Arsip seluruh pengerjaan simulasi CAT BKN, perolehan nilai, dan evaluasi passing grade
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {userRole === 'ADMIN' && results.length > 0 && (
            <button
              onClick={() => setShowClearModal(true)}
              className="px-3.5 py-2 border border-status-danger/30 bg-red-500/10 hover:bg-red-500/20 text-status-danger rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer"
              title="Bersihkan Semua Riwayat Ujian"
            >
              <span className="material-symbols-outlined text-[16px]">delete_sweep</span>
              <span>Bersihkan Riwayat (Admin)</span>
            </button>
          )}

          <button
            onClick={() => {
              if (packages.length > 0) {
                setActivePackage(packages[0]);
                navigate('/simulasi-cat');
              }
            }}
            className="px-4 py-2 bg-primary text-on-primary font-bold text-xs rounded-xl hover:bg-surface-tint flex items-center gap-1.5 cursor-pointer shadow-sm"
          >
            <span className="material-symbols-outlined text-[16px]">play_arrow</span>
            <span>Simulasi Baru</span>
          </button>
        </div>
      </div>

      {/* Analytics Summary Cards */}
      {stats && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="card-util p-4 bg-surface-container-lowest rounded-2xl border border-surface-border shadow-sm">
            <span className="text-[10px] font-bold text-secondary font-label-caps uppercase block">TOTAL SIMULASI</span>
            <div className="font-data-mono text-2xl font-bold text-on-surface mt-1">{stats.total} Sesi</div>
            <span className="text-[11px] text-status-success font-semibold">{stats.passed} Lolos PG</span>
          </div>

          <div className="card-util p-4 bg-surface-container-lowest rounded-2xl border border-surface-border shadow-sm">
            <span className="text-[10px] font-bold text-secondary font-label-caps uppercase block">RATA-RATA SKOR</span>
            <div className="font-data-mono text-2xl font-bold text-primary mt-1">{stats.avgScore}</div>
            <span className="text-[11px] text-secondary">Target: &ge; 400</span>
          </div>

          <div className="card-util p-4 bg-surface-container-lowest rounded-2xl border border-surface-border shadow-sm">
            <span className="text-[10px] font-bold text-secondary font-label-caps uppercase block">SKOR TERTINGGI</span>
            <div className="font-data-mono text-2xl font-bold text-status-success mt-1">{stats.maxScore}</div>
            <span className="text-[11px] text-secondary">Maksimum SKD: 550</span>
          </div>

          <div className="card-util p-4 bg-surface-container-lowest rounded-2xl border border-surface-border shadow-sm">
            <span className="text-[10px] font-bold text-secondary font-label-caps uppercase block">PASSING GRADE RATE</span>
            <div className="font-data-mono text-2xl font-bold text-on-surface mt-1">{stats.passRate}%</div>
            <span className="text-[11px] text-secondary font-data-mono">TWK:{stats.avgTwk} TIU:{stats.avgTiu} TKP:{stats.avgTkp}</span>
          </div>
        </div>
      )}

      {/* Results Table */}
      <div className="card-util bg-surface-container-lowest rounded-2xl border border-surface-border overflow-hidden shadow-sm">
        {results.length === 0 ? (
          <div className="p-12 text-center text-secondary text-xs space-y-2">
            <span className="material-symbols-outlined text-4xl text-secondary">history_toggle_off</span>
            <p className="font-bold text-on-surface">Belum ada riwayat ujian yang tersimpan.</p>
            <p className="text-secondary text-[11px]">Selesaikan simulasi CAT untuk melihat riwayat skor dan evaluasi kelulusan di sini.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="table-util w-full text-xs">
              <thead>
                <tr>
                  <th>Tanggal &amp; Waktu</th>
                  <th>Paket Simulasi</th>
                  <th className="text-center">TWK</th>
                  <th className="text-center">TIU</th>
                  <th className="text-center">TKP</th>
                  <th className="text-center font-bold">Total Skor</th>
                  <th>Status Passing Grade</th>
                  <th className="text-right">Durasi</th>
                  <th className="text-center w-28">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {results.map((res) => (
                  <tr key={res.id} className="hover:bg-surface-container-low/60 transition-colors">
                    <td className="text-xs font-data-mono">
                      {new Date(res.completed_at).toLocaleDateString('id-ID', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                    <td className="font-semibold text-xs text-on-surface">
                      {res.package_title}
                    </td>
                    <td className="text-center font-data-mono text-xs">
                      {res.score_twk}
                    </td>
                    <td className="text-center font-data-mono text-xs">
                      {res.score_tiu}
                    </td>
                    <td className="text-center font-data-mono text-xs">
                      {res.score_tkp}
                    </td>
                    <td className="text-center font-data-mono font-bold text-sm text-on-surface">
                      {res.total_score}
                    </td>
                    <td>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full border inline-flex items-center gap-1 ${
                          res.is_passed
                            ? 'bg-green-50 text-status-success border-green-200'
                            : 'bg-red-50 text-status-danger border-red-200'
                        }`}
                      >
                        <span className="material-symbols-outlined text-[12px]">
                          {res.is_passed ? 'check' : 'close'}
                        </span>
                        <span>{res.is_passed ? 'Lolos PG' : 'Belum Lolos'}</span>
                      </span>
                    </td>
                    <td className="text-right text-xs font-data-mono text-secondary">
                      {Math.round(res.time_spent_seconds / 60)} Menit
                    </td>
                    <td className="text-center">
                      <div className="flex items-center justify-center gap-1">
                        <button
                          onClick={() => setSelectedResultDetail(res)}
                          className="px-2 py-1 bg-surface-container hover:bg-surface-container-high border border-surface-border text-on-surface rounded-lg text-xs font-bold transition-colors cursor-pointer"
                          title="Lihat Detail Evaluasi"
                        >
                          Detail
                        </button>
                        {userRole === 'ADMIN' && (
                          <button
                            onClick={() => setItemToDelete(res)}
                            className="p-1 text-secondary hover:text-status-danger rounded hover:bg-surface-container transition-colors cursor-pointer"
                            title="Hapus Riwayat Ini"
                          >
                            <span className="material-symbols-outlined text-[16px]">delete</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ============================================================= */}
      {/* MODAL: DETAIL & BREAKDOWN HASIL UJIAN */}
      {/* ============================================================= */}
      {selectedResultDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 animate-in fade-in duration-150">
          <div className="bg-surface-container-lowest border border-surface-border rounded-2xl max-w-xl w-full p-6 shadow-2xl space-y-4 max-h-[85vh] flex flex-col animate-in zoom-in-95">
            <div className="flex justify-between items-start border-b border-surface-border pb-3">
              <div>
                <h3 className="font-headline-md text-base font-bold text-on-surface">
                  Rincian Evaluasi Hasil Simulasi
                </h3>
                <p className="text-xs text-secondary">{selectedResultDetail.package_title}</p>
              </div>
              <button
                onClick={() => setSelectedResultDetail(null)}
                className="text-secondary hover:text-on-surface p-1 cursor-pointer"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-4 pr-1 text-xs">
              <div className="grid grid-cols-3 gap-2.5 text-center">
                <div className="p-3 bg-surface-container-low rounded-xl border border-surface-border">
                  <span className="font-bold text-secondary font-label-caps block text-[10px]">TWK</span>
                  <span className="font-data-mono text-lg font-bold text-on-surface">{selectedResultDetail.score_twk}</span>
                  <span className="block text-[9px] text-secondary">PG: 65</span>
                </div>
                <div className="p-3 bg-surface-container-low rounded-xl border border-surface-border">
                  <span className="font-bold text-secondary font-label-caps block text-[10px]">TIU</span>
                  <span className="font-data-mono text-lg font-bold text-on-surface">{selectedResultDetail.score_tiu}</span>
                  <span className="block text-[9px] text-secondary">PG: 80</span>
                </div>
                <div className="p-3 bg-surface-container-low rounded-xl border border-surface-border">
                  <span className="font-bold text-secondary font-label-caps block text-[10px]">TKP</span>
                  <span className="font-data-mono text-lg font-bold text-on-surface">{selectedResultDetail.score_tkp}</span>
                  <span className="block text-[9px] text-secondary">PG: 166</span>
                </div>
              </div>

              {selectedResultDetail.breakdown?.weak_subtopics && selectedResultDetail.breakdown.weak_subtopics.length > 0 && (
                <div className="space-y-2">
                  <span className="font-bold text-on-surface uppercase text-[10px] font-label-caps tracking-wider block">
                    Subtopik yang Perlu Diperdalam:
                  </span>
                  <div className="space-y-1.5">
                    {selectedResultDetail.breakdown.weak_subtopics.map((st, idx) => (
                      <div key={idx} className="flex justify-between p-2.5 bg-surface-container-low rounded-lg border border-surface-border items-center">
                        <span className="font-semibold">{st.category} — {st.name}</span>
                        <span className="font-data-mono text-status-warning font-bold">{st.accuracy}% akurasi</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="flex justify-end pt-2 border-t border-surface-border">
              <button
                onClick={() => setSelectedResultDetail(null)}
                className="px-4 py-2 bg-primary text-on-primary rounded-xl text-xs font-bold hover:bg-surface-tint cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================= */}
      {/* MODAL: KONFIRMASI RESET TOTAL RIWAYAT UJIAN */}
      {/* ============================================================= */}
      {showClearModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 animate-in fade-in duration-200">
          <div className="bg-surface-container-lowest border border-surface-border rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4 animate-in zoom-in-95">
            <div className="flex items-center gap-3 text-status-danger">
              <div className="w-10 h-10 rounded-full bg-status-danger/10 flex items-center justify-center">
                <span className="material-symbols-outlined text-2xl">warning</span>
              </div>
              <div>
                <h3 className="font-headline-md text-base font-bold text-on-surface">
                  Bersihkan Semua Riwayat Ujian?
                </h3>
                <p className="text-xs text-secondary">Tindakan Khusus Administrator</p>
              </div>
            </div>

            <p className="text-xs text-secondary leading-relaxed bg-surface-container-low p-3 rounded-xl border border-surface-border">
              Seluruh riwayat pengerjaan simulasi ujian beserta skor leaderboard akan <b>dihapus permanen</b>.
            </p>

            <div className="flex justify-end gap-2.5 pt-2">
              <button
                onClick={() => setShowClearModal(false)}
                disabled={isActionLoading}
                className="px-4 py-2 text-xs font-bold text-secondary hover:text-on-surface hover:bg-surface-container rounded-xl transition-colors cursor-pointer"
              >
                Batal
              </button>
              <button
                onClick={handleClearAll}
                disabled={isActionLoading}
                className="px-4 py-2 bg-status-danger hover:bg-red-700 text-white text-xs font-bold rounded-xl transition-colors flex items-center gap-1.5 shadow-sm cursor-pointer"
              >
                {isActionLoading ? (
                  <>
                    <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Membersihkan...</span>
                  </>
                ) : (
                  <>
                    <span className="material-symbols-outlined text-[16px]">delete_forever</span>
                    <span>Ya, Bersihkan Riwayat</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================= */}
      {/* MODAL: KONFIRMASI HAPUS SINGLE RIWAYAT */}
      {/* ============================================================= */}
      {itemToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 animate-in fade-in duration-200">
          <div className="bg-surface-container-lowest border border-surface-border rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4 animate-in zoom-in-95">
            <div className="flex items-center gap-3 text-status-danger">
              <div className="w-10 h-10 rounded-full bg-status-danger/10 flex items-center justify-center">
                <span className="material-symbols-outlined text-2xl">delete</span>
              </div>
              <div>
                <h3 className="font-headline-md text-base font-bold text-on-surface">
                  Hapus Riwayat Ujian Ini?
                </h3>
                <p className="text-xs text-secondary">{itemToDelete.package_title}</p>
              </div>
            </div>

            <p className="text-xs text-secondary leading-relaxed bg-surface-container-low p-3 rounded-xl border border-surface-border">
              Pengerjaan tanggal <b>{new Date(itemToDelete.completed_at).toLocaleString('id-ID')}</b> dengan skor <b>{itemToDelete.total_score}</b> akan dihapus permanen.
            </p>

            <div className="flex justify-end gap-2.5 pt-2">
              <button
                onClick={() => setItemToDelete(null)}
                disabled={isActionLoading}
                className="px-4 py-2 text-xs font-bold text-secondary hover:text-on-surface hover:bg-surface-container rounded-xl transition-colors cursor-pointer"
              >
                Batal
              </button>
              <button
                onClick={handleDeleteItem}
                disabled={isActionLoading}
                className="px-4 py-2 bg-status-danger hover:bg-red-700 text-white text-xs font-bold rounded-xl transition-colors flex items-center gap-1.5 shadow-sm cursor-pointer"
              >
                {isActionLoading ? (
                  <>
                    <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Menghapus...</span>
                  </>
                ) : (
                  <>
                    <span className="material-symbols-outlined text-[16px]">delete</span>
                    <span>Hapus Riwayat</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
