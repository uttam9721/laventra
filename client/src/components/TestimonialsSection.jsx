import { useEffect, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ImagePlus, MessageSquarePlus, Pencil, RefreshCw, Star, Trash2, X } from 'lucide-react';
import { testimonialsApi } from '../api';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';

function initialsOf(name) {
  return (
    String(name || 'U')
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() || '')
      .join('') || 'U'
  );
}

function compressImageToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read selected image'));
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        reject(new Error('Invalid image file'));
        return;
      }
      const img = new Image();
      img.onerror = () => reject(new Error('Unsupported image format'));
      img.onload = () => {
        const maxSide = 320;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function SubmitTestimonialModalInner({
  onClose,
  defaultName = '',
  existingTestimonial = null,
  onMutated,
}) {
  const isEditing = Boolean(existingTestimonial?.id);
  const [name, setName] = useState(existingTestimonial?.name || defaultName);
  const [rating, setRating] = useState(existingTestimonial?.rating || 5);
  const [hoverRating, setHoverRating] = useState(0);
  const [profileImage, setProfileImage] = useState(existingTestimonial?.profileImage || '');
  const [message, setMessage] = useState(existingTestimonial?.message || '');
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const fileRef = useRef(null);

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please select a valid PNG, JPG, or WebP image.');
      return;
    }
    setError('');
    try {
      const dataUrl = await compressImageToDataUrl(file);
      setProfileImage(dataUrl);
    } catch (err) {
      setError(err.message || 'Could not process image.');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    const cleanName = name.trim();
    const cleanMsg = message.trim();

    if (cleanName.length < 2) {
      setError('Please enter your name (at least 2 characters).');
      return;
    }
    if (rating < 1 || rating > 5) {
      setError('Please select a star rating between 1 and 5.');
      return;
    }
    if (cleanMsg.length < 10) {
      setError('Please write at least 10 characters about your experience.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        name: cleanName,
        profileImage: profileImage.trim(),
        rating,
        message: cleanMsg,
      };
      const res = isEditing
        ? await testimonialsApi.updateMine(payload)
        : await testimonialsApi.submit(payload);
      await onMutated?.(res?.data?.testimonial ?? null);
      setSuccessMsg(
        res?.message ||
          (isEditing
            ? 'Your review has been updated and is pending admin approval.'
            : 'Thank you for sharing your experience! Your testimonial is pending admin approval.'),
      );
      if (!isEditing) {
        setMessage('');
        setProfileImage('');
        setRating(5);
      }
    } catch (err) {
      setError(err.message || 'Unable to submit your review. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!isEditing || deleting || submitting) return;
    setError('');
    setSuccessMsg('');
    setDeleting(true);
    try {
      const res = await testimonialsApi.deleteMine();
      await onMutated?.(null);
      setName(defaultName);
      setRating(5);
      setProfileImage('');
      setMessage('');
      setSuccessMsg(res?.message || 'Your review has been deleted.');
    } catch (err) {
      setError(err.message || 'Unable to delete your review. Please try again.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="testimonial-modal-title"
    >
      <div className="w-full max-w-lg surface-card rounded-3xl p-6 sm:p-7 shadow-2xl space-y-5 relative animate-fade-up">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3
                id="testimonial-modal-title"
                className="font-serif-brand text-2xl font-bold"
                style={{ color: 'var(--text-primary)' }}
              >
                {isEditing ? 'Edit Your Review' : 'Share Your Experience'}
              </h3>
              {isEditing && existingTestimonial?.status ? (
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold capitalize bg-pink-600/10 text-pink-600">
                  {existingTestimonial.status}
                </span>
              ) : null}
            </div>
            <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
              {isEditing
                ? 'Update your rating and review, or delete it to submit a fresh one.'
                : 'Your review helps others discover genuine connections on Laventra.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close review modal"
            className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-black/10 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-600 text-xs font-medium">
            {error}
          </div>
        )}

        {successMsg ? (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 text-emerald-700 text-sm font-medium leading-relaxed">
              {successMsg}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-full py-2.5 rounded-xl btn-primary text-sm font-bold"
            >
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="text-xs font-semibold block mb-1.5" style={{ color: 'var(--text-primary)' }}>
                Your Name <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                maxLength={80}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Aarav & Meera"
                className="w-full px-4 py-2.5 rounded-xl border text-sm outline-none focus:border-pink-600"
                style={{
                  background: 'var(--bg-surface)',
                  borderColor: 'var(--border-soft)',
                  color: 'var(--text-primary)',
                }}
                required
              />
            </div>

            <div>
              <label className="text-xs font-semibold block mb-1.5" style={{ color: 'var(--text-primary)' }}>
                Rating <span className="text-rose-500">*</span>
              </label>
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((star) => {
                  const filled = star <= (hoverRating || rating);
                  return (
                    <button
                      key={star}
                      type="button"
                      onMouseEnter={() => setHoverRating(star)}
                      onMouseLeave={() => setHoverRating(0)}
                      onClick={() => setRating(star)}
                      aria-label={`Rate ${star} stars`}
                      className="p-1 transition-transform hover:scale-110"
                    >
                      <Star
                        className={`w-6 h-6 ${
                          filled ? 'text-amber-500 fill-amber-400' : 'text-slate-300'
                        }`}
                      />
                    </button>
                  );
                })}
                <span className="text-xs font-semibold ml-2" style={{ color: 'var(--text-muted)' }}>
                  {rating} / 5
                </span>
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold block mb-1.5" style={{ color: 'var(--text-primary)' }}>
                Profile Photo <span className="font-normal opacity-70">(optional)</span>
              </label>
              <div className="flex items-center gap-3">
                {profileImage ? (
                  <div className="relative shrink-0">
                    <img
                      src={profileImage}
                      alt="Preview"
                      className="w-12 h-12 rounded-full object-cover border"
                      style={{ borderColor: 'var(--border-soft)' }}
                    />
                    <button
                      type="button"
                      onClick={() => setProfileImage('')}
                      aria-label="Remove photo"
                      className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-rose-600 text-white flex items-center justify-center"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ) : null}
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-semibold hover:opacity-85 transition"
                  style={{
                    borderColor: 'var(--border-soft)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <ImagePlus className="w-4 h-4" />
                  <span>{profileImage ? 'Change Photo' : 'Upload Photo'}</span>
                </button>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                  Your Review <span className="text-rose-500">*</span>
                </label>
                <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  {message.trim().length}/1000
                </span>
              </div>
              <textarea
                rows={4}
                maxLength={1000}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Tell us about your experience meeting people on Laventra..."
                className="w-full px-4 py-2.5 rounded-xl border text-sm outline-none focus:border-pink-600 resize-none"
                style={{
                  background: 'var(--bg-surface)',
                  borderColor: 'var(--border-soft)',
                  color: 'var(--text-primary)',
                }}
                required
              />
            </div>

            <div className="flex items-center justify-between gap-2.5 pt-2">
              {isEditing ? (
                <button
                  type="button"
                  onClick={handleDelete}
                  disabled={deleting || submitting}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-rose-500/30 text-rose-600 text-xs font-semibold hover:bg-rose-500/10 transition disabled:opacity-60"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{deleting ? 'Deleting...' : 'Delete Review'}</span>
                </button>
              ) : (
                <span />
              )}
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2.5 rounded-xl btn-secondary text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting || deleting}
                  className="px-5 py-2.5 rounded-xl btn-primary text-xs font-bold disabled:opacity-60"
                >
                  {submitting
                    ? isEditing
                      ? 'Updating...'
                      : 'Submitting...'
                    : isEditing
                      ? 'Update Review'
                      : 'Submit Review'}
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

export function SubmitTestimonialModal({ open, onClose, defaultName = '', onChanged }) {
  const { isAuthenticated } = useAuth();
  const queryClient = useQueryClient();
  const { data: myTestimonial = null } = useQuery({
    queryKey: ['my-testimonial'],
    enabled: isAuthenticated,
    queryFn: async () => {
      const res = await testimonialsApi.getMine();
      return res?.data?.testimonial || null;
    },
  });

  if (!open) return null;

  const handleMutated = async (nextTestimonial) => {
    queryClient.setQueryData(['my-testimonial'], nextTestimonial);
    await onChanged?.();
  };

  return (
    <SubmitTestimonialModalInner
      key={myTestimonial?.id || 'new'}
      onClose={onClose}
      defaultName={defaultName}
      existingTestimonial={myTestimonial}
      onMutated={handleMutated}
    />
  );
}

export default function TestimonialsSection({ title }) {
  const { isAuthenticated } = useAuth();
  const { t } = useLanguage();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  const { data: myTestimonial = null } = useQuery({
    queryKey: ['my-testimonial'],
    enabled: isAuthenticated,
    queryFn: async () => {
      const res = await testimonialsApi.getMine();
      return res?.data?.testimonial || null;
    },
  });

  useEffect(() => {
    let active = true;
    testimonialsApi
      .getPublic(12)
      .then((res) => {
        if (!active) return;
        setItems(res?.data?.items || []);
        setError('');
      })
      .catch((err) => {
        if (active) setError(err.message || 'Unable to load testimonials right now.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [reloadKey]);

  const handleRetry = () => {
    setLoading(true);
    setError('');
    setReloadKey((k) => k + 1);
  };

  return (
    <section
      id="stories"
      className="py-16 border-t"
      style={{
        background: 'var(--bg-subtle)',
        borderColor: 'var(--border-soft)',
      }}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div className="max-w-2xl">
            <h2 className="font-serif-brand text-3xl sm:text-4xl font-bold">
              {title}
            </h2>
            <p className="text-sm mt-2" style={{ color: 'var(--text-muted)' }}>
              {t('storiesSubtitle')}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full btn-primary text-xs sm:text-sm font-semibold shrink-0 self-start sm:self-auto"
          >
            {myTestimonial ? (
              <>
                <Pencil className="w-4 h-4" />
                <span>{t('editYourReview')}</span>
              </>
            ) : (
              <>
                <MessageSquarePlus className="w-4 h-4" />
                <span>{t('shareYourReview')}</span>
              </>
            )}
          </button>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="surface-card rounded-3xl p-6 space-y-4 animate-pulse"
              >
                <div className="h-4 w-24 rounded bg-slate-200/70" />
                <div className="space-y-2">
                  <div className="h-3 w-full rounded bg-slate-200/70" />
                  <div className="h-3 w-5/6 rounded bg-slate-200/70" />
                </div>
                <div className="flex items-center gap-3 pt-2">
                  <div className="w-10 h-10 rounded-full bg-slate-200/70" />
                  <div className="h-3.5 w-32 rounded bg-slate-200/70" />
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="surface-card rounded-3xl p-8 text-center space-y-3 max-w-lg mx-auto">
            <p className="text-sm text-rose-600 font-medium">{error}</p>
            <button
              type="button"
              onClick={handleRetry}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full btn-secondary text-xs font-semibold"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Retry</span>
            </button>
          </div>
        ) : items.length === 0 ? (
          <div className="surface-card rounded-3xl p-10 text-center space-y-3 max-w-xl mx-auto">
            <h3 className="font-serif-brand text-xl font-bold">
              No approved reviews yet
            </h3>
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
              Be the first to share your experience on Laventra!
            </p>
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full btn-primary text-xs font-semibold mt-1"
            >
              <MessageSquarePlus className="w-4 h-4" />
              <span>Write a Review</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {items.map((item) => (
              <div
                key={item.id}
                className="surface-card rounded-3xl p-6 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div
                    className="flex items-center gap-1"
                    aria-label={`${item.rating} out of 5 stars`}
                  >
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        className={`w-4 h-4 ${
                          star <= item.rating
                            ? 'text-amber-500 fill-amber-400'
                            : 'text-slate-300'
                        }`}
                      />
                    ))}
                  </div>
                  <p className="text-sm leading-relaxed">
                    &ldquo;{item.message}&rdquo;
                  </p>
                </div>

                <div className="flex items-center gap-3 pt-2">
                  {item.profileImage ? (
                    <img
                      src={item.profileImage}
                      alt={item.name}
                      className="w-10 h-10 rounded-full object-cover border shrink-0"
                      style={{ borderColor: 'var(--border-soft)' }}
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-pink-600/15 text-pink-600 font-bold text-xs flex items-center justify-center shrink-0">
                      {initialsOf(item.name)}
                    </div>
                  )}
                  <div className="font-serif-brand font-bold text-sm truncate">
                    {item.name}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <SubmitTestimonialModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onChanged={() => setReloadKey((k) => k + 1)}
      />
    </section>
  );
}
