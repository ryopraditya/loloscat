import React, { useState, useRef, useCallback, useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { Question, ExamCategory } from '../types';
import { SANG_TUTOR_SYLLABUS, getAllSubChapters, SubChapter, getSubChapterTemplateData } from '../lib/syllabus';
import { validateQuestionsJSON, extractJSONMetadata, JSONFileMetadata } from '../lib/jsonValidator';
import { parseAndValidateCsv, generateCsvTemplate, CsvValidationError } from '../lib/csvImporter';
import { auditQuestionPackageQuality } from '../lib/questionQuality';

/* ─── Category badge colours ─── */
const CAT_COLOUR: Record<string, string> = {
  TWK: 'bg-blue-100 text-blue-700 border-blue-200',
  TIU: 'bg-purple-100 text-purple-700 border-purple-200',
  TKP: 'bg-emerald-100 text-emerald-700 border-emerald-200',
  SKB_ARSIPARIS: 'bg-amber-100 text-amber-700 border-amber-200',
  SKB: 'bg-amber-100 text-amber-700 border-amber-200',
};
const getCatColour = (cat: string) =>
  CAT_COLOUR[cat?.toUpperCase()] ?? 'bg-surface-container text-secondary border-surface-border';

export const ImportQuestions: React.FC = () => {
  const { importPackage, userRole } = useApp();
  const navigate = useNavigate();
  const location = useLocation();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Tab mode: JSON vs CSV
  const [importFormat, setImportFormat] = useState<'JSON' | 'CSV'>('JSON');

  const allSubChapters = getAllSubChapters();
  const prefillFromState = (location.state as any)?.prefillSubChapter as SubChapter | undefined;
  const [selectedSubChapterId, setSelectedSubChapterId] = useState<string>(
    prefillFromState?.id || 'tiu-deret-bilangan'
  );
  const selectedSubChapter = allSubChapters.find((s) => s.id === selectedSubChapterId);

  /* ── Auto-detected metadata ── */
  const [detectedMeta, setDetectedMeta] = useState<JSONFileMetadata | null>(null);
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);

  /* ── Editable package fields ── */
  const [packageTitle, setPackageTitle] = useState(
    prefillFromState
      ? `Sang Tutor — ${prefillFromState.code} ${prefillFromState.name}`
      : 'Sang Tutor — II.B.1 Kemampuan Numerik: Deret Bilangan'
  );
  const [category, setCategory] = useState<ExamCategory>(
    prefillFromState ? (prefillFromState.category === 'SKB' ? 'SKB_ARSIPARIS' : 'SKD') : 'SKD'
  );
  const [description, setDescription] = useState(
    prefillFromState?.description || 'Paket latihan soal dan pembahasan hasil digitasi buku cetak Sang Tutor.'
  );
  const [timeLimit, setTimeLimit] = useState(25);

  /* ── Questions + validation ── */
  const [parsedQuestions, setParsedQuestions] = useState<Omit<Question, 'id' | 'package_id'>[]>([]);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const [csvRowErrors, setCsvRowErrors] = useState<CsvValidationError[]>([]);
  const [validationWarnings, setValidationWarnings] = useState<string[]>([]);
  const [duplicateCount, setDuplicateCount] = useState<number>(0);
  const [isImporting, setIsImporting] = useState(false);
  const [importSuccess, setImportSuccess] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  // CSV Raw paste state
  const [rawCsvText, setRawCsvText] = useState<string>('');
  const [isRawCsvMode, setIsRawCsvMode] = useState<boolean>(false);

  /* ── Process JSON data ── */
  const processRawJson = useCallback((json: any, filename?: string) => {
    const meta = extractJSONMetadata(json);
    setDetectedMeta(meta);
    if (filename) setUploadedFileName(filename);

    if (meta) {
      setPackageTitle(meta.packageTitle);
      setDescription(meta.description);
      setTimeLimit(meta.timeLimitMinutes);
      if (meta.allCategories.includes('SKB')) setCategory('SKB_ARSIPARIS');
      else if (meta.topLevelCategory === 'DRILL') setCategory('DRILL');
      else setCategory('SKD');
    }

    const defaultSub = meta?.allSubtopics[0] || 'Umum';
    const result = validateQuestionsJSON(json, defaultSub);
    setValidationErrors(result.errors);
    setCsvRowErrors([]);
    setValidationWarnings(result.warnings);
    setParsedQuestions(result.isValid ? result.questions : []);
    setDuplicateCount(0);
    setImportSuccess(false);
  }, []);

  /* ── Process CSV data ── */
  const processRawCsv = useCallback((csvText: string, filename?: string) => {
    if (filename) setUploadedFileName(filename);
    const res = parseAndValidateCsv(csvText);

    setCsvRowErrors(res.errors);
    setValidationErrors(res.errors.map((e) => `Baris ${e.row}: ${e.message}`));
    setValidationWarnings(
      res.duplicateCount > 0
        ? [`Terdeteksi ${res.duplicateCount} butir soal dengan teks duplikat dalam berkas CSV.`]
        : []
    );
    setDuplicateCount(res.duplicateCount);
    setParsedQuestions(res.validQuestions);

    if (res.validQuestions.length > 0) {
      const topCat = res.validQuestions[0].category;
      if (topCat === 'SKB') setCategory('SKB_ARSIPARIS');
      else setCategory('SKD');
      setPackageTitle((prev) => (filename ? `Import CSV — ${filename.replace(/\.csv$/i, '')}` : prev));
    }
    setImportSuccess(false);
  }, []);

  const readFile = useCallback((file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const content = e.target?.result as string;
      if (file.name.toLowerCase().endsWith('.csv') || importFormat === 'CSV') {
        processRawCsv(content, file.name);
      } else {
        try {
          const json = JSON.parse(content);
          processRawJson(json, file.name);
        } catch (err: any) {
          setValidationErrors([`File JSON tidak valid: ${err.message}`]);
          setParsedQuestions([]);
          setDetectedMeta(null);
        }
      }
    };
    reader.readAsText(file);
  }, [importFormat, processRawCsv, processRawJson]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) readFile(file);
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) readFile(file);
  }, [readFile]);

  const handleDragOver = (e: React.DragEvent) => { e.preventDefault(); setIsDragging(true); };
  const handleDragLeave = () => setIsDragging(false);

  const handleClearFile = () => {
    setDetectedMeta(null);
    setParsedQuestions([]);
    setValidationErrors([]);
    setCsvRowErrors([]);
    setValidationWarnings([]);
    setDuplicateCount(0);
    setUploadedFileName(null);
    setImportSuccess(false);
    setRawCsvText('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSubChapterChange = (subId: string) => {
    setSelectedSubChapterId(subId);
    const sub = allSubChapters.find((s) => s.id === subId);
    if (sub) {
      setPackageTitle(`Sang Tutor — ${sub.code} ${sub.name}${sub.pageStart ? ` (Hal. ${sub.pageStart})` : ''}`);
      setCategory(sub.category === 'SKB' ? 'SKB_ARSIPARIS' : 'SKD');
      setDescription(sub.description);
    }
  };

  const handleDownloadJsonTemplate = () => {
    const templateContent = {
      package_title: packageTitle,
      category,
      chapter_code: selectedSubChapter?.code || 'II.B.1',
      subtopic: selectedSubChapter?.name || 'Deret Bilangan',
      book_reference: 'Sang Tutor CPNS & PPPK',
      description,
      time_limit_minutes: timeLimit,
      questions: getSubChapterTemplateData(selectedSubChapter),
    };
    const blob = new Blob([JSON.stringify(templateContent, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `template_sang_tutor_${(selectedSubChapter?.code || 'subtopic').replace(/\./g, '_').toLowerCase()}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadCsvTemplate = () => {
    const csvData = generateCsvTemplate();
    const blob = new Blob([csvData], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `template_loloscat_soal.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleSampleJSON = () => {
    processRawJson(getSubChapterTemplateData(selectedSubChapter));
  };

  const handleImportSubmit = async () => {
    if (parsedQuestions.length === 0 || validationErrors.length > 0) return;
    setIsImporting(true);
    try {
      await importPackage(
        {
          title: packageTitle,
          category,
          description,
          total_questions: parsedQuestions.length,
          time_limit_minutes: timeLimit,
          passing_grade_twk: 65,
          passing_grade_tiu: 80,
          passing_grade_tkp: 166,
        },
        parsedQuestions
      );
      setImportSuccess(true);
    } catch (err: any) {
      setValidationErrors([`Gagal mengimpor paket ke Insforge: ${err.message}`]);
    } finally {
      setIsImporting(false);
    }
  };

  if (userRole !== 'ADMIN') {
    return (
      <div className="p-4 md:p-container-padding max-w-xl mx-auto my-12 space-y-6">
        <div className="card-util p-8 bg-surface-container-lowest text-center space-y-4 border-2 border-surface-border shadow-md">
          <div className="w-14 h-14 rounded-2xl bg-amber-50 text-amber-600 border border-amber-200 flex items-center justify-center mx-auto shadow-sm">
            <span className="material-symbols-outlined text-3xl">admin_panel_settings</span>
          </div>

          <div className="space-y-1">
            <span className="font-label-caps text-[10px] font-bold px-2.5 py-0.5 rounded bg-amber-100 text-amber-800 border border-amber-300 uppercase">
              Akses Dibatasi Khusus Administrator
            </span>
            <h3 className="font-display-lg text-xl font-bold text-on-surface mt-2">
              Import Soal Hanya untuk Admin
            </h3>
            <p className="font-body-md text-xs text-secondary leading-relaxed max-w-md mx-auto">
              Fitur impor paket soal dari berkas JSON/CSV dan modifikasi bank soal utama hanya dapat diakses oleh akun <b>Administrator</b> untuk menjaga integritas database soal CPNS.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row justify-center gap-2.5 pt-2">
            <button
              onClick={() => navigate('/bank-soal')}
              className="px-4 py-2 border border-surface-border bg-surface-container hover:bg-surface-container-high rounded text-xs font-bold text-on-surface transition-colors"
            >
              Kembali ke Bank Soal
            </button>
            <button
              onClick={() => navigate('/login')}
              className="px-4 py-2 bg-primary text-on-primary rounded text-xs font-bold hover:bg-surface-tint transition-colors flex items-center justify-center gap-1.5 shadow-sm"
            >
              <span className="material-symbols-outlined text-[16px]">login</span>
              <span>Masuk Sebagai Admin</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-container-padding max-w-max-width-content mx-auto space-y-6">
      {/* ── Top Banner ── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-surface-border pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-label-caps text-[11px] font-bold text-primary uppercase bg-primary/10 px-2 py-0.5 rounded border border-primary/20">
              Bank Soal
            </span>
            <span className="font-data-mono text-xs text-secondary">JSON &amp; CSV Importer</span>
          </div>
          <h2 className="font-display-lg text-2xl md:text-3xl font-bold text-on-surface mt-1">
            Import Paket Soal (JSON / CSV)
          </h2>
          <p className="font-body-md text-secondary text-sm">
            Unggah file JSON atau CSV (Excel). Validasi skema butir soal, kunci jawaban, dan pembahasan otomatis.
          </p>
        </div>

        {/* Action Template Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleDownloadCsvTemplate}
            className="px-3.5 py-2 border border-surface-border bg-surface-container text-xs font-bold rounded-lg hover:bg-surface-container-high flex items-center gap-1.5 transition-colors shadow-sm"
          >
            <span className="material-symbols-outlined text-[16px]">table_view</span>
            <span>Template CSV</span>
          </button>
          <button
            onClick={handleDownloadJsonTemplate}
            className="px-3.5 py-2 border border-primary bg-primary text-on-primary text-xs font-bold rounded-lg hover:bg-surface-tint flex items-center gap-1.5 transition-colors shadow-sm"
          >
            <span className="material-symbols-outlined text-[16px]">download</span>
            <span>Template JSON</span>
          </button>
          <button
            onClick={handleSampleJSON}
            className="px-3.5 py-2 border border-surface-border bg-surface-container-low text-xs font-bold rounded-lg hover:bg-surface-container transition-colors flex items-center gap-1.5"
          >
            <span className="material-symbols-outlined text-[16px]">preview</span>
            <span>Muat Contoh</span>
          </button>
        </div>
      </div>

      {/* ── Format Switcher Tabs ── */}
      <div className="flex border-b border-surface-border gap-6 text-xs font-bold">
        <button
          onClick={() => {
            setImportFormat('JSON');
            handleClearFile();
          }}
          className={`pb-2.5 flex items-center gap-2 transition-all border-b-2 ${
            importFormat === 'JSON'
              ? 'border-primary text-primary font-extrabold'
              : 'border-transparent text-secondary hover:text-on-surface'
          }`}
        >
          <span className="material-symbols-outlined text-[18px]">data_object</span>
          <span>Import Format JSON (Hierarkis / Sang Tutor)</span>
        </button>

        <button
          onClick={() => {
            setImportFormat('CSV');
            handleClearFile();
          }}
          className={`pb-2.5 flex items-center gap-2 transition-all border-b-2 ${
            importFormat === 'CSV'
              ? 'border-primary text-primary font-extrabold'
              : 'border-transparent text-secondary hover:text-on-surface'
          }`}
        >
          <span className="material-symbols-outlined text-[18px]">grid_on</span>
          <span>Import Format CSV (Excel / Spreadsheet)</span>
        </button>
      </div>

      {/* ── Import Success Banner ── */}
      {importSuccess && (
        <div className="p-4 bg-green-50 dark:bg-green-950/30 text-status-success rounded-xl border border-green-200 dark:border-green-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-in zoom-in-95 shadow-sm">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[24px]">check_circle</span>
            <div>
              <p className="font-bold text-sm">Import Berhasil!</p>
              <p className="text-xs">
                Paket <b>{packageTitle}</b> ({parsedQuestions.length} soal) berhasil disimpan ke Insforge Database.
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            <button onClick={() => navigate('/bank-soal')} className="px-3.5 py-1.5 border border-green-300 bg-surface-container rounded-lg text-xs font-bold hover:bg-surface-container-high">
              Bank Soal
            </button>
            <button onClick={() => navigate('/simulasi-cat')} className="px-3.5 py-1.5 bg-status-success text-white rounded-lg text-xs font-bold hover:bg-green-800">
              Mulai Latihan
            </button>
          </div>
        </div>
      )}

      {/* ── CSV Raw Textarea Paste Mode Toggle ── */}
      {importFormat === 'CSV' && !uploadedFileName && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => setIsRawCsvMode(!isRawCsvMode)}
            className="text-xs text-primary font-bold hover:underline flex items-center gap-1"
          >
            <span className="material-symbols-outlined text-[16px]">edit_note</span>
            <span>{isRawCsvMode ? 'Beralih ke Unggah File CSV' : 'Tempel Teks CSV Langsung'}</span>
          </button>
        </div>
      )}

      {/* ── UPLOAD DROP ZONE / TEXTAREA ── */}
      {!detectedMeta && !uploadedFileName && (
        <>
          {importFormat === 'CSV' && isRawCsvMode ? (
            <div className="card-util p-5 bg-surface-container-lowest border border-surface-border rounded-2xl space-y-3">
              <label className="block text-xs font-bold text-on-surface">
                Tempel Data CSV Soal:
              </label>
              <textarea
                rows={8}
                value={rawCsvText}
                onChange={(e) => setRawCsvText(e.target.value)}
                placeholder="number,category,subtopic,question_text,option_a,option_b,option_c,option_d,option_e,correct_answer..."
                className="w-full p-3 border border-surface-border rounded-xl text-xs bg-surface-bright text-on-surface font-data-mono focus:outline-none focus:border-primary"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => processRawCsv(rawCsvText, 'direct_input.csv')}
                  disabled={!rawCsvText.trim()}
                  className="px-4 py-2 bg-primary text-on-primary rounded-xl font-bold text-xs hover:bg-surface-tint disabled:opacity-40"
                >
                  Proses &amp; Validasi CSV
                </button>
              </div>
            </div>
          ) : (
            <div
              onDrop={handleDrop}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onClick={() => fileInputRef.current?.click()}
              className={`card-util p-10 bg-surface-container-lowest border-2 border-dashed rounded-2xl transition-all cursor-pointer text-center select-none ${
                isDragging ? 'border-primary bg-primary/5 scale-[1.005]' : 'border-surface-border hover:border-primary hover:bg-primary/3'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept={importFormat === 'JSON' ? '.json' : '.csv'}
                onChange={handleFileUpload}
                className="hidden"
              />
              <div className="flex flex-col items-center gap-3 pointer-events-none">
                <div className={`w-14 h-14 rounded-2xl flex items-center justify-center transition-colors ${isDragging ? 'bg-primary text-on-primary' : 'bg-surface-container text-primary'}`}>
                  <span className="material-symbols-outlined text-4xl">
                    {importFormat === 'JSON' ? 'upload_file' : 'grid_on'}
                  </span>
                </div>
                <div>
                  <p className="font-semibold text-base text-on-surface">
                    {isDragging
                      ? `Lepaskan file ${importFormat} di sini`
                      : `Pilih atau seret file ${importFormat} ke sini`}
                  </p>
                  <p className="text-xs text-secondary mt-1">
                    Format: {importFormat === 'JSON' ? 'JSON (Array / Object Sang Tutor)' : 'CSV (Koma atau Titik Koma)'}
                  </p>
                </div>
                <div className="mt-1 px-4 py-1.5 border border-primary/40 bg-primary/8 text-primary text-xs font-bold rounded-full">
                  Pilih File {importFormat}
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* ── FILE SUMMARY & EDITABLE METADATA ── */}
      {uploadedFileName && (
        <div className="card-util bg-surface-container-lowest rounded-2xl overflow-hidden border border-surface-border shadow-sm">
          <div className="px-5 py-3.5 border-b border-surface-border flex items-center justify-between bg-primary/5">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-primary/15 text-primary flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[20px]">check_box</span>
              </div>
              <div>
                <p className="text-sm font-bold text-primary leading-tight">Berkas Terbaca: {uploadedFileName}</p>
                <p className="text-[11px] text-secondary font-data-mono">
                  {parsedQuestions.length} butir soal valid ditemukan
                </p>
              </div>
            </div>
            <button
              onClick={handleClearFile}
              className="flex items-center gap-1 text-xs text-secondary hover:text-status-danger transition-colors px-2.5 py-1 rounded hover:bg-red-50"
            >
              <span className="material-symbols-outlined text-[16px]">delete</span>
              <span>Ganti File</span>
            </button>
          </div>

          <div className="p-5 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              <div className="md:col-span-2">
                <label className="block text-xs font-bold text-on-surface mb-1">Judul Paket Soal</label>
                <input
                  type="text"
                  value={packageTitle}
                  onChange={(e) => setPackageTitle(e.target.value)}
                  className="w-full px-3 py-2 border border-surface-border rounded-lg text-xs bg-surface-bright text-on-surface font-medium"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-on-surface mb-1">Kategori Ujian</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as ExamCategory)}
                  className="w-full px-3 py-2 border border-surface-border rounded-lg text-xs bg-surface-bright text-on-surface"
                >
                  <option value="SKD">SKD (Standar CAT BKN)</option>
                  <option value="SKB_ARSIPARIS">SKB Formasi Arsiparis Ahli Pertama</option>
                  <option value="DRILL">Drill Soal Per Sub-bab</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-on-surface mb-1">Batas Waktu (menit)</label>
                <input
                  type="number"
                  value={timeLimit}
                  onChange={(e) => setTimeLimit(Number(e.target.value))}
                  min={5}
                  max={300}
                  className="w-full px-3 py-2 border border-surface-border rounded-lg text-xs bg-surface-bright text-on-surface font-data-mono"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-bold text-on-surface mb-1">Deskripsi Paket</label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={2}
                  className="w-full px-3 py-2 border border-surface-border rounded-lg text-xs bg-surface-bright text-on-surface resize-none"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Validation Summary & Quality Audit ── */}
      {(validationErrors.length > 0 || validationWarnings.length > 0 || parsedQuestions.length > 0) && (
        <div className="card-util p-5 bg-surface-container-lowest rounded-2xl border border-surface-border space-y-4 shadow-sm">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-amber-500 text-lg">fact_check</span>
              <h3 className="font-headline-sm text-sm font-bold text-on-surface uppercase tracking-wider font-label-caps">
                AUDIT KUALITAS &amp; VALIDASI SKEMA
              </h3>
            </div>
            {duplicateCount > 0 && (
              <span className="text-[11px] font-bold px-2.5 py-0.5 bg-amber-100 text-amber-800 rounded-full border border-amber-200">
                {duplicateCount} Duplikat Terdeteksi
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
            <div className="p-3 bg-surface-container-low border border-surface-border rounded-xl">
              <span className="text-secondary block">Total Soal Valid</span>
              <span className="font-data-mono text-lg font-bold text-on-surface">{parsedQuestions.length}</span>
            </div>
            <div className="p-3 bg-surface-container-low border border-surface-border rounded-xl">
              <span className="text-secondary block">Kunci Valid</span>
              <span className="font-data-mono text-lg font-bold text-status-success">
                {parsedQuestions.filter((q) => Boolean(q.correct_answer)).length}
              </span>
            </div>
            <div className="p-3 bg-surface-container-low border border-surface-border rounded-xl">
              <span className="text-secondary block">Ada Pembahasan</span>
              <span className="font-data-mono text-lg font-bold text-primary">
                {parsedQuestions.filter((q) => Boolean(q.discussion_text)).length}
              </span>
            </div>
            <div className="p-3 bg-surface-container-low border border-surface-border rounded-xl">
              <span className="text-secondary block">Soal Bergambar</span>
              <span className="font-data-mono text-lg font-bold text-on-surface">
                {parsedQuestions.filter((q) => Boolean(q.image_url)).length}
              </span>
            </div>
          </div>

          {/* Duplicate pairs warning */}
          {parsedQuestions.length > 1 && (
            (() => {
              const qa = auditQuestionPackageQuality(parsedQuestions);
              if (qa.duplicatePairs.length > 0) {
                return (
                  <div className="p-3.5 bg-purple-50 text-purple-900 border border-purple-200 rounded-xl text-xs space-y-1.5">
                    <div className="flex items-center gap-1.5 font-bold">
                      <span className="material-symbols-outlined text-base text-purple-700">content_copy</span>
                      <span>Ditemukan {qa.duplicatePairs.length} Pasang Potensi Soal Duplikat (&gt;85% Mirip):</span>
                    </div>
                    <ul className="list-disc pl-5 space-y-1 text-purple-800">
                      {qa.duplicatePairs.slice(0, 5).map((p, idx) => (
                        <li key={idx}>
                          Soal #{p.q1Index + 1} &amp; Soal #{p.q2Index + 1} ({p.similarity}% kemiripan) — <i>"{p.sampleText}"</i>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              }
              return null;
            })()
          )}

          {validationErrors.length > 0 && (
            <div className="p-3 bg-red-50 text-status-danger border border-red-200 rounded-xl text-xs space-y-1">
              <span className="font-bold block">Kesalahan Skema ({validationErrors.length} baris):</span>
              <ul className="list-disc pl-4 space-y-0.5 max-h-40 overflow-y-auto font-data-mono">
                {validationErrors.map((err, idx) => <li key={idx}>{err}</li>)}
              </ul>
            </div>
          )}
          {validationWarnings.length > 0 && (
            <div className="p-3 bg-yellow-50 text-status-warning border border-yellow-200 rounded-xl text-xs space-y-1">
              <span className="font-bold block">Peringatan:</span>
              <ul className="list-disc pl-4 space-y-0.5">
                {validationWarnings.map((warn, idx) => <li key={idx}>{warn}</li>)}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* ── Preview Table ── */}
      {parsedQuestions.length > 0 && (
        <div className="card-util bg-surface-container-lowest rounded-2xl border border-surface-border overflow-hidden shadow-sm">
          <div className="p-4 border-b border-surface-border flex items-center justify-between">
            <h3 className="font-headline-sm text-sm font-bold text-on-surface uppercase tracking-wider font-label-caps">
              PRATINJAU ({parsedQuestions.length} SOAL)
            </h3>
            <button
              disabled={isImporting || validationErrors.length > 0}
              onClick={handleImportSubmit}
              className="px-5 py-2.5 bg-primary text-on-primary font-bold text-xs rounded-xl hover:bg-surface-tint disabled:opacity-40 shadow-sm flex items-center gap-2 cursor-pointer"
            >
              {isImporting ? (
                <>
                  <span className="material-symbols-outlined animate-spin text-[16px]">progress_activity</span>
                  <span>Menyimpan...</span>
                </>
              ) : (
                <>
                  <span className="material-symbols-outlined text-[16px]">cloud_upload</span>
                  <span>Simpan ke Insforge DB</span>
                </>
              )}
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="table-util w-full text-xs">
              <thead>
                <tr>
                  <th className="w-12 text-center">No</th>
                  <th className="w-16">Kat.</th>
                  <th className="w-28">Sub-bab</th>
                  <th>Teks Soal</th>
                  <th className="w-20 text-center">Opsi</th>
                  <th className="w-16 text-center">Kunci</th>
                </tr>
              </thead>
              <tbody>
                {parsedQuestions.map((q, idx) => (
                  <tr key={idx} className="hover:bg-surface-container-low/50">
                    <td className="text-center font-data-mono font-bold">{q.question_number}</td>
                    <td>
                      <span className={`font-label-caps text-[10px] font-bold px-1.5 py-0.5 rounded border ${getCatColour(q.category)}`}>
                        {q.category}
                      </span>
                    </td>
                    <td className="text-[11px] text-secondary max-w-[7rem]">
                      <p className="line-clamp-1">{q.subtopic}</p>
                    </td>
                    <td className="max-w-md">
                      <p className="line-clamp-2">{q.text}</p>
                      {q.image_url && (
                        <span className="text-[10px] text-primary flex items-center gap-0.5 mt-0.5">
                          <span className="material-symbols-outlined text-[12px]">image</span>
                          <span>Ada Gambar</span>
                        </span>
                      )}
                    </td>
                    <td className="text-center font-data-mono">{q.options?.length || 0} Opsi</td>
                    <td className="text-center font-data-mono font-bold text-status-success">{q.correct_answer}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
