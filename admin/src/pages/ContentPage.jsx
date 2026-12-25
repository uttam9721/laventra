import { useEffect, useState } from 'react';
import { ImagePlus, Pencil, Trash2 } from 'lucide-react';
import AdminLayout from '../components/AdminLayout';
import PageLoader from '../components/PageLoader';
import { adminApi } from '../api/adminApi';
import { useAdmin } from '../context/AdminContext';

export default function ContentPage() {
  const { searchQuery, showToast } = useAdmin();
  const [contentItems, setContentItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);

  useEffect(() => {
    let active = true;
    adminApi
      .getConfig()
      .then((cfg) => {
        if (active) setContentItems(cfg?.contentItems || []);
      })
      .catch((err) => showToast(err.message))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [showToast]);

  const q = searchQuery.trim().toLowerCase();
  const list = contentItems.filter(
    (c) => !q || `${c.item} ${c.type}`.toLowerCase().includes(q),
  );

  const handleSave = async (e) => {
    e.preventDefault();
    if (!editing?.item.trim()) return;
    try {
      const updated = await adminApi.saveContent(editing);
      setContentItems(updated || []);
      showToast(`Saved "${editing.item}"`);
      setEditing(null);
    } catch (err) {
      showToast(err.message);
    }
  };

  const handleImageFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') return;
      const img = new Image();
      img.onload = () => {
        const maxW = 1600;
        const scale = img.width > maxW ? maxW / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          const compressed = canvas.toDataURL('image/jpeg', 0.85);
          setEditing((prev) => (prev ? { ...prev, imageUrl: compressed } : prev));
        } else {
          setEditing((prev) => (prev ? { ...prev, imageUrl: reader.result } : prev));
        }
      };
      img.onerror = () => {
        setEditing((prev) => (prev ? { ...prev, imageUrl: reader.result } : prev));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  };

  return (
    <AdminLayout
      title="Content"
      actionLabel="+ New banner"
      onAction={() => setEditing({ item: '', type: 'Banner', body: '', imageUrl: '' })}
    >
      <div className="bg-white border border-[#eedde4] rounded-[14px] overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[600px]">
          <thead>
            <tr className="border-b border-[#eedde4] text-[12px] font-bold text-[#6b5963]">
              <th className="py-4 px-5">Item</th>
              <th className="py-4 px-5">Type</th>
              <th className="py-4 px-5">Last updated</th>
              <th className="py-4 px-5">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#eedde4] text-[13px]">
            {loading ? (
              <tr>
                <td colSpan={4} className="p-0">
                  <PageLoader label="Loading content items..." />
                </td>
              </tr>
            ) : (
              list.map((c) => (
                <tr key={c.id} className="hover:bg-[#fcf8fa] transition">
                  <td className="py-4 px-5 text-[#2a0f1e]">{c.item}</td>
                  <td className="py-4 px-5 text-[#2a0f1e]">{c.type}</td>
                  <td className="py-4 px-5 text-[#2a0f1e]">{c.updated}</td>
                  <td className="py-4 px-5">
                    <button
                      type="button"
                      onClick={() => setEditing({ ...c })}
                      className="inline-flex items-center gap-1.5 text-[#b51e5e] font-medium hover:underline cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <form
            onSubmit={handleSave}
            className="bg-white border border-[#eedde4] rounded-[14px] p-6 w-full max-w-md space-y-4 animate-fade-in"
          >
            <h2 className="text-[18px] font-bold text-[#2a0f1e]">
              {editing.id ? `Edit ${editing.item}` : 'New banner / item'}
            </h2>
            <input
              type="text"
              placeholder="Title"
              value={editing.item}
              onChange={(e) => setEditing({ ...editing, item: e.target.value })}
              className="w-full h-10 px-3 rounded-[10px] border border-[#eedde4] text-[13px]"
              required
            />
            <select
              value={editing.type}
              onChange={(e) => setEditing({ ...editing, type: e.target.value })}
              className="w-full h-10 px-3 rounded-[10px] border border-[#eedde4] text-[13px]"
            >
              <option value="Banner">Banner</option>
              <option value="Page">Page</option>
              <option value="Legal">Legal</option>
              <option value="Template">Template</option>
            </select>
            <textarea
              rows={3}
              placeholder="Content copy..."
              value={editing.body || ''}
              onChange={(e) => setEditing({ ...editing, body: e.target.value })}
              className="w-full p-3 rounded-[10px] border border-[#eedde4] text-[13px]"
            />
            <div className="space-y-2 border border-[#eedde4] rounded-[10px] p-3 bg-[#fcf8fa]">
              <div className="text-[12px] font-semibold text-[#2a0f1e]">
                Background Image (Hero / Banner)
              </div>
              {editing.imageUrl ? (
                <div className="relative rounded-[8px] overflow-hidden border border-[#eedde4]">
                  <img
                    src={editing.imageUrl}
                    alt="Banner preview"
                    className="w-full h-32 object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => setEditing({ ...editing, imageUrl: '' })}
                    className="absolute top-2 right-2 p-1.5 rounded-full bg-black/65 text-white hover:bg-black cursor-pointer"
                    title="Remove image"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : null}
              <div className="flex flex-col sm:flex-row gap-2">
                <label className="inline-flex items-center justify-center gap-1.5 h-9 px-3 rounded-[8px] border border-[#eedde4] bg-white text-[12px] font-medium text-[#b51e5e] hover:border-[#b51e5e] cursor-pointer shrink-0">
                  <ImagePlus className="w-3.5 h-3.5" />
                  <span>Upload image</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageFile}
                    className="hidden"
                  />
                </label>
                <input
                  type="text"
                  placeholder="Or paste image URL (https://...)"
                  value={editing.imageUrl || ''}
                  onChange={(e) => setEditing({ ...editing, imageUrl: e.target.value })}
                  className="flex-1 h-9 px-3 rounded-[8px] border border-[#eedde4] bg-white text-[12px]"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="h-10 px-4 rounded-[10px] border border-[#eedde4] text-[13px]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="h-10 px-5 rounded-[10px] bg-[#b51e5e] text-white text-[13px] font-medium"
              >
                Save
              </button>
            </div>
          </form>
        </div>
      )}
    </AdminLayout>
  );
}
