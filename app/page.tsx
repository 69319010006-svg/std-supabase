'use client';

import { useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase, Student } from '@/lib/supabase';
import { compressImageToBlob } from '@/lib/image';
import { printStudentCard } from '@/lib/printCard';

export default function Home() {
  // Auth state
  const [session, setSession] = useState<Session | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authMessage, setAuthMessage] = useState<string | null>(null);
  const [authSubmitting, setAuthSubmitting] = useState(false);

  // Student CRUD state
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [error, setError] = useState<string | null>(null);

  // Modal / Form state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [sname, setSname] = useState('');
  const [phone, setPhone] = useState('');
  const [image, setImage] = useState<string | null>(null);
  const [imageBlob, setImageBlob] = useState<Blob | null>(null);
  const [compressing, setCompressing] = useState(false);
  const [saving, setSaving] = useState(false);

  const fetchStudents = async () => {
    setLoading(true);
    setError(null);
    const { data, error } = await supabase
      .from('student')
      .select('*')
      .order('sid', { ascending: true });

    if (error) {
      setError(error.message);
    } else {
      setStudents(data || []);
    }
    setLoading(false);
  };

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setAuthLoading(false);
      if (session) {
        fetchStudents();
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      if (session) {
        fetchStudents();
      } else {
        setStudents([]);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthMessage(null);
    setAuthSubmitting(true);

    if (isSignUp) {
      const { error } = await supabase.auth.signUp({ email, password });
      if (error) {
        setAuthError(error.message);
      } else {
        setAuthMessage('สมัครสมาชิกสำเร็จ! กรุณาตรวจสอบอีเมลเพื่อยืนยัน (หากเปิดยืนยันอีเมลไว้) หรือลองเข้าสู่ระบบ');
      }
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        setAuthError(error.message);
      }
    }

    setAuthSubmitting(false);
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
  };

  const openCreateModal = () => {
    setEditingStudent(null);
    setSname('');
    setPhone('');
    setImage(null);
    setImageBlob(null);
    setIsModalOpen(true);
  };

  const openEditModal = (student: Student) => {
    setEditingStudent(student);
    setSname(student.sname);
    setPhone(student.phone?.trim() || '');
    setImage(student.image || null);
    setImageBlob(null);
    setIsModalOpen(true);
  };

  const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setCompressing(true);
    setError(null);
    try {
      const compressed = await compressImageToBlob(file);
      setImageBlob(compressed);
      setImage(URL.createObjectURL(compressed));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'เกิดข้อผิดพลาดในการย่อรูปภาพ');
    } finally {
      setCompressing(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sname.trim()) return;

    setSaving(true);
    setError(null);

    let imageUrl = image;

    if (imageBlob) {
      const fileName = `student_${Date.now()}_${Math.random().toString(36).slice(2, 8)}.jpg`;
      const { error: uploadError } = await supabase.storage
        .from('student-images')
        .upload(fileName, imageBlob, {
          contentType: 'image/jpeg',
          upsert: true,
        });

      if (uploadError) {
        setError(`อัปโหลดรูปไม่สำเร็จ: ${uploadError.message}`);
        setSaving(false);
        return;
      }

      const { data: publicUrlData } = supabase.storage
        .from('student-images')
        .getPublicUrl(fileName);
      imageUrl = publicUrlData.publicUrl;
    }

    if (editingStudent) {
      const { error } = await supabase
        .from('student')
        .update({ sname: sname.trim(), phone: phone.trim(), image: imageUrl })
        .eq('sid', editingStudent.sid);

      if (error) setError(error.message);
    } else {
      const { error } = await supabase
        .from('student')
        .insert([{ sname: sname.trim(), phone: phone.trim(), image: imageUrl }]);

      if (error) setError(error.message);
    }

    setSaving(false);
    setIsModalOpen(false);
    fetchStudents();
  };

  const handleDelete = async (sid: number, name: string) => {
    if (!confirm(`ต้องการลบข้อมูล "${name}" (รหัส ${sid}) ใช่หรือไม่?`)) return;

    setError(null);
    const { error } = await supabase.from('student').delete().eq('sid', sid);
    if (error) {
      setError(error.message);
    } else {
      fetchStudents();
    }
  };

  const filteredStudents = students.filter(
    (s) =>
      s.sname.toLowerCase().includes(search.toLowerCase()) ||
      (s.phone && s.phone.includes(search)) ||
      String(s.sid).includes(search)
  );

  if (authLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center text-slate-500 text-sm">
        กำลังตรวจสอบสถานะการเข้าสู่ระบบ...
      </div>
    );
  }

  if (!session) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4">
        <div className="bg-white rounded-xl shadow-md border border-slate-200 max-w-md w-full p-8">
          <div className="mb-6 text-center">
            <h1 className="text-xl font-bold text-slate-900">
              ระบบจัดการข้อมูลนักเรียน
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              {isSignUp ? 'สมัครสมาชิกเพื่อเข้าใช้งาน' : 'กรุณาเข้าสู่ระบบก่อนใช้งาน'}
            </p>
          </div>

          {authError && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-xs">
              {authError}
            </div>
          )}
          {authMessage && (
            <div className="mb-4 p-3 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-lg text-xs">
              {authMessage}
            </div>
          )}

          <form onSubmit={handleAuthSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                อีเมล
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                รหัสผ่าน
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="อย่างน้อย 6 ตัวอักษร"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <button
              type="submit"
              disabled={authSubmitting}
              className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium rounded-lg transition disabled:opacity-50 cursor-pointer"
            >
              {authSubmitting
                ? 'กำลังดำเนินการ...'
                : isSignUp
                  ? 'สมัครสมาชิก'
                  : 'เข้าสู่ระบบ'}
            </button>
          </form>

          <div className="mt-5 text-center text-xs text-slate-500">
            {isSignUp ? 'มีบัญชีอยู่แล้ว?' : 'ยังไม่มีบัญชี?'}{' '}
            <button
              type="button"
              onClick={() => {
                setIsSignUp(!isSignUp);
                setAuthError(null);
                setAuthMessage(null);
              }}
              className="text-indigo-600 font-medium hover:underline cursor-pointer"
            >
              {isSignUp ? 'เข้าสู่ระบบ' : 'สมัครสมาชิก'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              ระบบจัดการข้อมูลนักเรียน (Student CRUD)
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              เข้าสู่ระบบโดย <span className="font-medium text-slate-700">{session.user.email}</span>
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={openCreateModal}
              className="inline-flex items-center justify-center px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium rounded-lg shadow-sm transition cursor-pointer"
            >
              + เพิ่มนักเรียนใหม่
            </button>
            <button
              onClick={handleLogout}
              className="inline-flex items-center justify-center px-4 py-2.5 bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 text-sm font-medium rounded-lg shadow-sm transition cursor-pointer"
            >
              ออกจากระบบ
            </button>
          </div>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
            เกิดข้อผิดพลาด: {error}
          </div>
        )}

        {/* Search */}
        <div className="mb-6">
          <input
            type="text"
            placeholder="ค้นหาด้วยรหัส, ชื่อ หรือเบอร์โทร..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full sm:w-80 px-4 py-2 bg-white border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        {/* Table */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
          {loading ? (
            <div className="p-8 text-center text-slate-500 text-sm">กำลังโหลดข้อมูล...</div>
          ) : filteredStudents.length === 0 ? (
            <div className="p-8 text-center text-slate-500 text-sm">ไม่พบข้อมูลนักเรียน</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-100 border-b border-slate-200 text-xs font-semibold text-slate-600 uppercase">
                    <th className="py-3.5 px-4">SID</th>
                    <th className="py-3.5 px-4">รูปภาพ</th>
                    <th className="py-3.5 px-4">ชื่อ-นามสกุล</th>
                    <th className="py-3.5 px-4">เบอร์โทรศัพท์</th>
                    <th className="py-3.5 px-4">วันที่สร้าง</th>
                    <th className="py-3.5 px-4 text-right">จัดการ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-sm">
                  {filteredStudents.map((student) => (
                    <tr key={student.sid} className="hover:bg-slate-50 transition">
                      <td className="py-3.5 px-4 font-medium text-slate-700">{student.sid}</td>
                      <td className="py-3.5 px-4">
                        {student.image ? (
                          <img
                            src={student.image}
                            alt={student.sname}
                            className="w-10 h-10 rounded-full object-cover border border-slate-200"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-full bg-slate-200 flex items-center justify-center text-slate-400 text-xs">
                            ไม่มี
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 font-medium text-slate-900">{student.sname}</td>
                      <td className="py-3.5 px-4 text-slate-600">{student.phone?.trim() || '-'}</td>
                      <td className="py-3.5 px-4 text-slate-500 text-xs">
                        {new Date(student.created_at).toLocaleString('th-TH')}
                      </td>
                      <td className="py-3.5 px-4 text-right space-x-2">
                        <button
                          onClick={() => openEditModal(student)}
                          className="px-3 py-1.5 text-xs font-medium text-indigo-600 bg-indigo-50 hover:bg-indigo-100 rounded-md transition cursor-pointer"
                        >
                          แก้ไข
                        </button>
                        <button
                          onClick={() => handleDelete(student.sid, student.sname)}
                          className="px-3 py-1.5 text-xs font-medium text-red-600 bg-red-50 hover:bg-red-100 rounded-md transition cursor-pointer"
                        >
                          ลบ
                        </button>
                        <button
                          onClick={() => printStudentCard(student)}
                          title="พิมพ์บัตรนักเรียน"
                          aria-label="พิมพ์บัตรนักเรียน"
                          className="inline-flex items-center justify-center p-1.5 text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition cursor-pointer align-middle"
                        >
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            className="w-4 h-4"
                          >
                            <polyline points="6 9 6 2 18 2 18 9" />
                            <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
                            <rect x="6" y="14" width="12" height="8" />
                          </svg>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6">
            <h2 className="text-lg font-bold text-slate-900 mb-4">
              {editingStudent ? 'แก้ไขข้อมูลนักเรียน' : 'เพิ่มนักเรียนใหม่'}
            </h2>
            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  ชื่อ-นามสกุล <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={sname}
                  onChange={(e) => setSname(e.target.value)}
                  placeholder="เช่น นาย สมชาย ใจดี"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  เบอร์โทรศัพท์
                </label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="เช่น 0812345678"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  รูปภาพ (ย่อขนาดอัตโนมัติไม่เกิน 800 KB)
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageChange}
                  disabled={compressing}
                  className="w-full text-sm text-slate-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-medium file:bg-indigo-50 file:text-indigo-600 hover:file:bg-indigo-100 cursor-pointer"
                />
                {compressing && (
                  <p className="text-xs text-indigo-600 mt-1">กำลังลดขนาดรูปภาพ...</p>
                )}
                {image && !compressing && (
                  <div className="mt-2 flex items-center gap-3">
                    <img
                      src={image}
                      alt="Preview"
                      className="w-16 h-16 rounded-lg object-cover border border-slate-200"
                    />
                    <div className="text-xs text-slate-500 space-y-1">
                      {imageBlob && (
                        <p>ขนาด: {(imageBlob.size / 1024).toFixed(1)} KB</p>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setImage(null);
                          setImageBlob(null);
                        }}
                        className="text-red-600 hover:underline cursor-pointer"
                      >
                        ลบรูปภาพ
                      </button>
                    </div>
                  </div>
                )}
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition cursor-pointer"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition disabled:opacity-50 cursor-pointer"
                >
                  {saving ? 'กำลังบันทึก...' : 'บันทึก'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
