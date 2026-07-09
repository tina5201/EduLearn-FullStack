// =============================================================================
// ADMIN USERS PAGE – Full user management with real API
// =============================================================================
import React, { useEffect, useState } from 'react';
import { Users, Search, Edit2, Trash2, Loader2, X } from 'lucide-react';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { usersApi } from '../../lib/api';
import { cn } from '../../utils/cn';
import { format } from 'date-fns';
import toast from 'react-hot-toast';

const roleColors: Record<string, string> = {
  admin:      'bg-red-100 text-red-700',
  instructor: 'bg-violet-100 text-violet-700',
  student:    'bg-sky-100 text-sky-700',
};

export const AdminUsersPage: React.FC = () => {
  const [users, setUsers]       = useState<any[]>([]);
  const [loading, setLoading]   = useState(true);
  const [search, setSearch]     = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [editingUser, setEditingUser]   = useState<any>(null);
  const [editRole, setEditRole]         = useState('');
  const [editActive, setEditActive]     = useState(true);
  const [saving, setSaving]             = useState(false);

  const load = () => {
    usersApi.getAll()
      .then(setUsers)
      .catch(e => toast.error(e.message))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const openEdit = (u: any) => {
    setEditingUser(u); setEditRole(u.role); setEditActive(!!(u.isActive ?? u.is_active));
  };

  const handleSave = async () => {
    if (!editingUser) return;
    setSaving(true);
    try {
      const updated = await usersApi.update(editingUser.id, { role: editRole, is_active: editActive ? 1 : 0 });
      setUsers(us => us.map(u => u.id === editingUser.id ? updated : u));
      setEditingUser(null);
      toast.success('User updated!');
    } catch (e: any) { toast.error(e.message); }
    finally { setSaving(false); }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this user permanently?')) return;
    try {
      await usersApi.delete(id);
      setUsers(us => us.filter(u => u.id !== id));
      toast.success('User deleted');
    } catch (e: any) { toast.error(e.message); }
  };

  const filtered = users.filter(u => {
    const matchSearch = !search || u.name.toLowerCase().includes(search.toLowerCase()) || u.email.toLowerCase().includes(search.toLowerCase());
    const matchRole   = roleFilter === 'all' || u.role === roleFilter;
    return matchSearch && matchRole;
  });

  return (
    <DashboardLayout role="admin">
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">User Management</h1>
          <p className="text-slate-500 text-sm mt-1">{users.length} total users</p>
        </div>

        {/* Edit Modal */}
        {editingUser && (
          <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 px-4">
            <div className="bg-white rounded-2xl w-full max-w-sm shadow-xl p-5">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-bold text-slate-900">Edit User</h2>
                <button onClick={() => setEditingUser(null)}><X className="w-5 h-5 text-slate-400" /></button>
              </div>
              <div className="space-y-3">
                <div>
                  <p className="text-sm font-medium text-slate-900">{editingUser.name}</p>
                  <p className="text-xs text-slate-400">{editingUser.email}</p>
                </div>
                <div>
                  <label className="text-xs text-slate-500 mb-1 block">Role</label>
                  <select value={editRole} onChange={e => setEditRole(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500">
                    <option value="student">Student</option>
                    <option value="instructor">Instructor</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
                <div className="flex items-center gap-3">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={editActive} onChange={e => setEditActive(e.target.checked)}
                      className="w-4 h-4 text-indigo-600 rounded" />
                    <span className="text-sm text-slate-700">Account Active</span>
                  </label>
                </div>
              </div>
              <div className="flex gap-2 mt-4">
                <button onClick={handleSave} disabled={saving}
                  className="flex-1 py-2.5 bg-indigo-600 text-white text-sm font-medium rounded-xl hover:bg-indigo-700 disabled:opacity-60">
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
                <button onClick={() => setEditingUser(null)}
                  className="px-4 py-2.5 border border-slate-200 text-slate-600 text-sm rounded-xl">Cancel</button>
              </div>
            </div>
          </div>
        )}

        {/* Filters */}
        <div className="flex flex-wrap gap-3 items-center">
          <div className="flex-1 min-w-48 relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input value={search} onChange={e => setSearch(e.target.value)}
              placeholder="Search users..." className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white" />
          </div>
          {['all','student','instructor','admin'].map(r => (
            <button key={r} onClick={() => setRoleFilter(r)}
              className={cn('px-3 py-2 text-sm font-medium rounded-xl transition-colors capitalize',
                roleFilter === r ? 'bg-indigo-600 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              )}>
              {r === 'all' ? 'All Roles' : r}
            </button>
          ))}
        </div>

        {/* Table */}
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          {loading ? (
            <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-indigo-600" /></div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-12 text-slate-400">
              <Users className="w-10 h-10 mx-auto mb-2 opacity-30" />
              <p>No users found</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50">
                    <th className="text-left text-xs font-semibold text-slate-500 px-4 py-3">User</th>
                    <th className="text-left text-xs font-semibold text-slate-500 px-4 py-3">Role</th>
                    <th className="text-left text-xs font-semibold text-slate-500 px-4 py-3">Status</th>
                    <th className="text-left text-xs font-semibold text-slate-500 px-4 py-3">Joined</th>
                    <th className="text-right text-xs font-semibold text-slate-500 px-4 py-3">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {filtered.map(u => (
                    <tr key={u.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 bg-gradient-to-br from-indigo-400 to-violet-500 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                            {u.name?.[0]?.toUpperCase()}
                          </div>
                          <div>
                            <p className="text-sm font-medium text-slate-900">{u.name}</p>
                            <p className="text-xs text-slate-400">{u.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className={cn('text-xs px-2 py-1 rounded-full font-medium', roleColors[u.role] || 'bg-slate-100 text-slate-600')}>
                          {u.role}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className={cn('text-xs px-2 py-1 rounded-full font-medium',
                          (u.isActive || u.is_active) ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'
                        )}>
                          {(u.isActive || u.is_active) ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-400">
                        {format(new Date(u.created_at || u.createdAt), 'MMM d, yyyy')}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-2">
                          <button onClick={() => openEdit(u)} className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors">
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button onClick={() => handleDelete(u.id)} className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
};
