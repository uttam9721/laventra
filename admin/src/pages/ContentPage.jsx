import { useEffect, useState } from 'react';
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

  return (
    <AdminLayout
      title="Content"
      actionLabel="+ New banner"
      onAction={() => setEditing({ item: '', type: 'Banner', body: '' })}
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
                      className="text-[#b51e5e] font-medium hover:underline cursor-pointer"
                    >
                      Edit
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
