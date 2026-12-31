import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  ChevronDown,
  Download,
  FileImage,
  Lock,
  RotateCcw,
  Sparkles,
  Trash2,
  Upload,
  User,
} from 'lucide-react';
import SeoHead from './SeoHead';
import { useLanguage } from '../context/LanguageContext';
import {
  BIODATA_GROUPS,
  BIODATA_HEIGHT,
  BIODATA_SAMPLE,
  BIODATA_STORAGE_KEY,
  BIODATA_THEMES,
  BIODATA_WIDTH,
  buildBiodataPdfBlob,
  getBiodataFilename,
  renderBiodataCanvas,
} from '../utils/biodataRenderer';

function readDraft() {
  try {
    const raw = localStorage.getItem(BIODATA_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export default function MarriageBiodataPage({
  isAuthenticated = false,
  onRequireAuth,
  onShowToast,
}) {
  const { t } = useLanguage();
  const [data, setData] = useState(
    () => readDraft()?.data || {}
  );
  const [view, setView] = useState(
    () => readDraft()?.view || 'templates'
  );
  const [selectedTheme, setSelectedTheme] = useState(
    () => readDraft()?.selectedTheme ?? 0
  );
  const [photoDataUrl, setPhotoDataUrl] = useState(
    () => readDraft()?.photoDataUrl || ''
  );
  const hasUserInput =
    Boolean(photoDataUrl) ||
    Object.values(data).some((v) => String(v || '').trim().length > 0);
  const [photoImg, setPhotoImg] = useState(null);
  const [showPrayer, setShowPrayer] = useState(
    () => readDraft()?.showPrayer ?? true
  );
  const [hideEmpty, setHideEmpty] = useState(
    () => readDraft()?.hideEmpty ?? true
  );
  const [openGroups, setOpenGroups] = useState(() =>
    BIODATA_GROUPS.map((_, idx) => idx === 0 || idx === 1)
  );
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const mainCanvasRef = useRef(null);
  const thumbRefs = useRef([]);
  const photoInputRef = useRef(null);

  // Load Image element whenever photoDataUrl changes
  useEffect(() => {
    if (!photoDataUrl) return;
    let active = true;
    const img = new Image();
    img.onload = () => {
      if (active) setPhotoImg(img);
    };
    img.onerror = () => {
      if (active) setPhotoImg(null);
    };
    img.src = photoDataUrl;
    return () => {
      active = false;
    };
  }, [photoDataUrl]);

  // Persist draft automatically to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(
        BIODATA_STORAGE_KEY,
        JSON.stringify({
          view,
          data,
          selectedTheme,
          photoDataUrl,
          showPrayer,
          hideEmpty,
        })
      );
    } catch {
      // Ignore quota exceeded if photo is large
      try {
        localStorage.setItem(
          BIODATA_STORAGE_KEY,
          JSON.stringify({
            view,
            data,
            selectedTheme,
            photoDataUrl: '',
            showPrayer,
            hideEmpty,
          })
        );
      } catch {
        // ignore
      }
    }
  }, [view, data, selectedTheme, photoDataUrl, showPrayer, hideEmpty]);

  // Render template thumbnails whenever template gallery is shown
  useEffect(() => {
    if (view !== 'templates') return;
    BIODATA_THEMES.forEach((theme, idx) => {
      const canvas = thumbRefs.current[idx];
      if (canvas) {
        renderBiodataCanvas(canvas, theme, BIODATA_SAMPLE, null, {
          prayer: true,
          hide: true,
        });
      }
    });
  }, [view]);

  // Re-render main live A4 preview whenever state changes in editor view
  useEffect(() => {
    if (view !== 'editor') return;
    const theme = BIODATA_THEMES[selectedTheme] || BIODATA_THEMES[0];
    const previewData = hasUserInput ? data : BIODATA_SAMPLE;
    renderBiodataCanvas(mainCanvasRef.current, theme, previewData, photoDataUrl ? photoImg : null, {
      prayer: showPrayer,
      hide: hideEmpty,
    });
  }, [view, data, hasUserInput, selectedTheme, photoDataUrl, photoImg, showPrayer, hideEmpty]);

  const handleFieldChange = (key, value) => {
    setData((prev) => ({ ...prev, [key]: value }));
  };

  const handlePhotoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      onShowToast?.('Please choose a JPG, PNG, or WebP photo.', 'alert-circle');
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      onShowToast?.('Please choose a photo smaller than 15 MB.', 'alert-circle');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setPhotoDataUrl(String(reader.result || ''));
      onShowToast?.('Profile photo updated.', 'check-circle-2');
    };
    reader.onerror = () => {
      onShowToast?.('Unable to read the selected image.', 'alert-circle');
    };
    reader.readAsDataURL(file);
  };

  const handleRemovePhoto = () => {
    setPhotoDataUrl('');
    setPhotoImg(null);
    if (photoInputRef.current) photoInputRef.current.value = '';
  };

  const handleLoadSample = () => {
    setData({ ...BIODATA_SAMPLE });
    onShowToast?.('Sample biodata details loaded.', 'sparkles');
  };

  const handleReset = () => {
    setData({});
    handleRemovePhoto();
    onShowToast?.('Cleared! Ready for your details.', 'info');
  };

  const triggerBlobDownload = (blob, filename) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  };

  const handleDownload = (format) => {
    if (!hasUserInput) {
      onShowToast?.('Please enter your details (or click "Use sample") before downloading.', 'alert-circle');
      return;
    }
    if (!isAuthenticated) {
      setAuthModalOpen(true);
      return;
    }
    const canvas = mainCanvasRef.current;
    if (!canvas) return;
    const theme = BIODATA_THEMES[selectedTheme] || BIODATA_THEMES[0];
    renderBiodataCanvas(canvas, theme, data, photoDataUrl ? photoImg : null, {
      prayer: showPrayer,
      hide: hideEmpty,
    });

    if (format === 'pdf') {
      try {
        const blob = buildBiodataPdfBlob(canvas);
        triggerBlobDownload(blob, getBiodataFilename(data.name, 'pdf'));
        onShowToast?.('Your Dating Bio Card PDF is ready!', 'check-circle-2');
      } catch {
        onShowToast?.('Could not export PDF. Please try again.', 'alert-circle');
      }
      return;
    }

    canvas.toBlob((blob) => {
      if (blob) {
        triggerBlobDownload(blob, getBiodataFilename(data.name, 'png'));
        onShowToast?.('Your Dating Bio Card PNG is ready!', 'check-circle-2');
      } else {
        onShowToast?.('Could not export PNG. Please try again.', 'alert-circle');
      }
    }, 'image/png');
  };

  const activeThemeObj = BIODATA_THEMES[selectedTheme] || BIODATA_THEMES[0];

  return (
    <div className="flex-1 flex flex-col">
      <SeoHead
        pathname="/marriage-biodata"
        override={{
          title: 'Free Dating Bio Card Maker Online | TheLaventra',
          description:
            'Create a stylish dating profile & bio card in minutes. Choose from 5 A4 templates, customize your vibe & prompts with live preview, and download in PDF or PNG.',
        }}
      />

      <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-8 animate-fade-up">
        {view === 'templates' ? (
          <>
            {/* Intro Header */}
            <section className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b" style={{ borderColor: 'var(--border-soft)' }}>
              <div className="space-y-2">
                <span className="px-3 py-1 rounded-full text-xs font-bold badge-verified inline-flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                  {t('bioCardBadge')}
                </span>
                <h1 className="font-serif-brand text-3xl sm:text-5xl font-bold tracking-tight">
                  {t('bioCardHeading')} <span style={{ color: 'var(--brand-primary)' }}>{t('bioCardHeadingAccent')}</span>
                </h1>
                <p className="text-sm max-w-xl" style={{ color: 'var(--text-muted)' }}>
                  {t('bioCardSubheading')}
                </p>
              </div>
              <span className="px-3.5 py-1.5 rounded-full surface-subtle text-xs font-semibold self-start md:self-auto" style={{ color: 'var(--text-muted)' }}>
                5 templates · Click any design to start
              </span>
            </section>

            {/* 5 Selectable Template Preview Cards */}
            <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-5">
              {BIODATA_THEMES.map((theme, idx) => {
                const isSelected = selectedTheme === idx;
                return (
                  <button
                    key={theme.id}
                    type="button"
                    onClick={() => {
                      setSelectedTheme(idx);
                      setView('editor');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    aria-pressed={isSelected}
                    className={`text-left surface-card rounded-2xl overflow-hidden transition-all duration-200 hover:-translate-y-1 hover:shadow-xl group ${
                      isSelected ? 'ring-2 shadow-md' : 'shadow-sm'
                    }`}
                    style={isSelected ? { '--tw-ring-color': 'var(--brand-primary)' } : undefined}
                  >
                    <div className="p-4 surface-subtle flex items-center justify-center aspect-[4/4.6] overflow-hidden">
                      <canvas
                        ref={(el) => {
                          thumbRefs.current[idx] = el;
                        }}
                        width={BIODATA_WIDTH}
                        height={BIODATA_HEIGHT}
                        aria-hidden="true"
                        className="h-full w-auto max-w-full object-contain shadow-md rounded-[2px] group-hover:scale-[1.02] transition-transform"
                      />
                    </div>
                    <div className="p-3.5 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-sm font-bold truncate">{theme.name}</div>
                        <div className="text-[11px] truncate" style={{ color: 'var(--text-muted)' }}>
                          {theme.short}
                        </div>
                      </div>
                      <span
                        className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 border ${
                          isSelected ? 'btn-primary border-transparent' : ''
                        }`}
                        style={!isSelected ? { borderColor: 'var(--border-soft)' } : undefined}
                      >
                        {isSelected && <Check className="w-3.5 h-3.5" />}
                      </span>
                    </div>
                  </button>
                );
              })}
            </section>
          </>
        ) : (
          <>
            {/* Full-Page Editor Header with Back Button */}
            <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b" style={{ borderColor: 'var(--border-soft)' }}>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setView('templates')}
                  className="px-3.5 py-2.5 rounded-xl btn-secondary text-xs font-bold inline-flex items-center gap-1.5 shrink-0"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>{t('backToTemplates')}</span>
                </button>
                <div>
                  <h1 className="font-serif-brand text-xl sm:text-2xl font-bold">
                    {activeThemeObj.name} Template
                  </h1>
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    {activeThemeObj.desc}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={handleReset}
                  className="px-4 py-2.5 rounded-xl btn-secondary text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{t('startFresh')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDownload('pdf')}
                  className="px-5 py-2.5 rounded-xl btn-primary text-xs font-bold inline-flex items-center gap-2 shadow-sm"
                >
                  <Download className="w-4 h-4" />
                  <span>{t('downloadPdf')}</span>
                </button>
              </div>
            </section>

            {/* Form + Live A4 Preview */}
            <section className="grid lg:grid-cols-12 gap-6 items-start">
          {/* Left: Details Form */}
          <div className="lg:col-span-6 surface-card rounded-3xl p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-serif-brand text-xl font-bold">Make it yours</h2>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  Your progress is auto-saved in this browser.
                </p>
              </div>
              <div className="flex items-center gap-3 text-xs font-bold">
                <button
                  type="button"
                  onClick={handleLoadSample}
                  className="hover:underline"
                  style={{ color: 'var(--brand-primary)' }}
                >
                  Use sample
                </button>
                <button
                  type="button"
                  onClick={handleReset}
                  className="text-rose-500 hover:underline"
                >
                  Clear all
                </button>
              </div>
            </div>

            {/* Profile Photo Upload */}
            <div
              className="rounded-2xl p-3.5 border border-dashed flex items-center gap-3.5 surface-subtle"
              style={{ borderColor: 'var(--border-soft)' }}
            >
              <div className="w-14 h-14 rounded-full overflow-hidden surface-card flex items-center justify-center shrink-0 border" style={{ borderColor: 'var(--border-soft)' }}>
                {photoDataUrl ? (
                  <img src={photoDataUrl} alt="Biodata profile" className="w-full h-full object-cover" />
                ) : (
                  <User className="w-6 h-6 opacity-45" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-xs font-bold">
                  Profile photo <span className="font-normal opacity-60">(Optional)</span>
                </div>
                <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  JPG, PNG or WebP (max 15 MB)
                </div>
                {photoDataUrl && (
                  <button
                    type="button"
                    onClick={handleRemovePhoto}
                    className="mt-1 text-[11px] font-semibold text-rose-500 inline-flex items-center gap-1 hover:underline"
                  >
                    <Trash2 className="w-3 h-3" /> Remove photo
                  </button>
                )}
              </div>
              <label className="px-3.5 py-2 rounded-xl btn-secondary text-xs font-bold cursor-pointer inline-flex items-center gap-1.5 shrink-0">
                <Upload className="w-3.5 h-3.5" />
                <span>{photoDataUrl ? 'Replace' : 'Upload'}</span>
                <input
                  ref={photoInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handlePhotoUpload}
                  className="hidden"
                />
              </label>
            </div>

            {/* Collapsible Sections */}
            <div className="divide-y" style={{ borderColor: 'var(--border-soft)' }}>
              {BIODATA_GROUPS.map((group, gIdx) => {
                const isOpen = openGroups[gIdx];
                return (
                  <div key={group.title} className="py-4 first:pt-1">
                    <button
                      type="button"
                      onClick={() =>
                        setOpenGroups((prev) =>
                          prev.map((v, i) => (i === gIdx ? !v : v))
                        )
                      }
                      aria-expanded={isOpen}
                      className="w-full flex items-center justify-between text-left font-bold text-sm"
                    >
                      <span>{group.title}</span>
                      <ChevronDown
                        className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                      />
                    </button>
                    {isOpen && (
                      <div className="grid sm:grid-cols-2 gap-3.5 mt-4">
                        {group.fields.map((field) => (
                          <div
                            key={field.key}
                            className={`space-y-1 ${field.wide ? 'sm:col-span-2' : ''}`}
                          >
                            <label
                              htmlFor={`biodata-${field.key}`}
                              className="text-xs font-semibold block"
                              style={{ color: 'var(--text-muted)' }}
                            >
                              {field.label}
                            </label>
                            {field.type === 'textarea' ? (
                              <textarea
                                id={`biodata-${field.key}`}
                                rows={3}
                                maxLength={field.max || 250}
                                placeholder={field.placeholder}
                                value={data[field.key] || ''}
                                onChange={(e) => handleFieldChange(field.key, e.target.value)}
                                className="w-full px-3.5 py-2.5 rounded-xl input-surface text-xs sm:text-sm"
                              />
                            ) : field.type === 'select' ? (
                              <select
                                id={`biodata-${field.key}`}
                                value={data[field.key] || ''}
                                onChange={(e) => handleFieldChange(field.key, e.target.value)}
                                className="w-full px-3.5 py-2.5 rounded-xl input-surface text-xs sm:text-sm"
                              >
                                {field.options.map((opt) => (
                                  <option key={opt || 'blank'} value={opt}>
                                    {opt || field.placeholder || 'Select / leave blank'}
                                  </option>
                                ))}
                              </select>
                            ) : (
                              <input
                                id={`biodata-${field.key}`}
                                type={field.type}
                                maxLength={field.max || 100}
                                placeholder={field.placeholder}
                                value={data[field.key] || ''}
                                onChange={(e) => handleFieldChange(field.key, e.target.value)}
                                className="w-full px-3.5 py-2.5 rounded-xl input-surface text-xs sm:text-sm"
                              />
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Settings & Bottom Download */}
            <div className="pt-4 border-t space-y-4" style={{ borderColor: 'var(--border-soft)' }}>
              <div className="flex flex-wrap gap-4 text-xs">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showPrayer}
                    onChange={(e) => setShowPrayer(e.target.checked)}
                    className="accent-pink-600 w-4 h-4"
                  />
                  <span>Include tagline / vibe</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={hideEmpty}
                    onChange={(e) => setHideEmpty(e.target.checked)}
                    className="accent-pink-600 w-4 h-4"
                  />
                  <span>Hide empty fields</span>
                </label>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => handleDownload('png')}
                  className="px-4 py-2.5 rounded-xl btn-secondary text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <FileImage className="w-4 h-4" />
                  <span>Download PNG</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDownload('pdf')}
                  className="px-5 py-2.5 rounded-xl btn-primary text-xs font-bold inline-flex items-center gap-2"
                >
                  <Download className="w-4 h-4" />
                  <span>Download A4 PDF</span>
                </button>
              </div>
            </div>
          </div>

          {/* Right: Sticky Live A4 Preview */}
          <div className="lg:col-span-6 lg:sticky lg:top-20 surface-card rounded-3xl overflow-hidden">
            <div className="px-5 py-4 border-b flex items-center justify-between gap-2" style={{ borderColor: 'var(--border-soft)' }}>
              <div>
                <h2 className="font-serif-brand text-lg font-bold">{t('livePreview')}</h2>
                <p className="text-xs flex items-center gap-1.5" style={{ color: 'var(--text-muted)' }}>
                  <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" />
                  {t('livePreviewSub')}
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-lg surface-subtle text-[11px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                A4 portrait
              </span>
            </div>

            <div className="p-4 sm:p-6 surface-subtle flex items-center justify-center">
              <canvas
                ref={mainCanvasRef}
                width={BIODATA_WIDTH}
                height={BIODATA_HEIGHT}
                aria-label="Live preview of your marriage biodata"
                className="w-full max-w-[500px] h-auto shadow-xl rounded-[2px]"
              />
            </div>

            <div className="px-5 py-4 border-t flex flex-wrap items-center justify-between gap-3" style={{ borderColor: 'var(--border-soft)' }}>
              <div>
                <div className="text-sm font-bold">{activeThemeObj.name}</div>
                <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  {activeThemeObj.desc}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleDownload('png')}
                  className="px-3.5 py-2 rounded-xl btn-secondary text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <FileImage className="w-3.5 h-3.5" />
                  <span>PNG</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDownload('pdf')}
                  className="px-4 py-2 rounded-xl btn-primary text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>PDF</span>
                </button>
              </div>
            </div>
          </div>
        </section>
          </>
        )}
      </div>

      {/* Sign In / Register Required Before Download Modal */}
      {authModalOpen && (
        <div
          onClick={() => setAuthModalOpen(false)}
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm surface-card rounded-3xl p-6 space-y-4 shadow-2xl"
          >
            
            <div className="w-11 h-11 rounded-2xl surface-subtle flex items-center justify-center" style={{ color: 'var(--brand-primary)' }}>
              <Lock className="w-5 h-5" />
            </div>
            <div className="space-y-1.5">
              <h3 className="font-serif-brand text-xl font-bold">
                Sign in to download your biodata
              </h3>
              <p className="text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                Your biodata details and photo are safely saved in your browser. Create a free account or sign in to download your high-resolution A4 PDF/PNG.
              </p>
            </div>
            <div className="flex flex-col gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setAuthModalOpen(false);
                  onRequireAuth?.('register');
                }}
                className="w-full py-2.5 px-4 rounded-xl btn-primary text-xs font-bold"
              >
                Create Free Account
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthModalOpen(false);
                  onRequireAuth?.('login');
                }}
                className="w-full py-2.5 px-4 rounded-xl btn-secondary text-xs font-bold"
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => setAuthModalOpen(false)}
                className="w-full py-2 px-4 rounded-xl text-xs font-semibold opacity-70 hover:opacity-100"
              >
                Continue editing
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
