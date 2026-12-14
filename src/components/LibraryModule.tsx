import React, { useState } from 'react';
import { BookOpen, Plus, RotateCcw } from 'lucide-react';
import { BookBorrowRecord, LibraryBook, Student, UserRole } from '../types';
import { formatDateDMY } from '../utils/eduflowLogic';

interface LibraryModuleProps {
  userRole: UserRole;
  library: LibraryBook[];
  setLibrary: React.Dispatch<React.SetStateAction<LibraryBook[]>>;
  borrows: BookBorrowRecord[];
  setBorrows: React.Dispatch<React.SetStateAction<BookBorrowRecord[]>>;
  students: Student[];
  onToast: (msg: string) => void;
  darkMode: boolean;
}

export const LibraryModule: React.FC<LibraryModuleProps> = ({
  userRole,
  library,
  setLibrary,
  borrows,
  setBorrows,
  students,
  onToast,
  darkMode,
}) => {
  const canManage = userRole === 'librarian' || userRole === 'admin';
  const [subTab, setSubTab] = useState<'catalogue' | 'issue' | 'overdue'>('catalogue');
  const [search, setSearch] = useState('');

  // Add book
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [isbn, setIsbn] = useState('');
  const [copies, setCopies] = useState('20');

  // Issue book
  const [issueBookId, setIssueBookId] = useState(library[0]?.id || '');
  const [issueStudentId, setIssueStudentId] = useState(students[0]?.id || '');
  const [issueDue, setIssueDue] = useState('2026-12-23');

  const handleIssueBook = () => {
    const book = library.find((b) => b.id === issueBookId);
    if (!book || book.availableCopies <= 0) {
      onToast('No available copies for this book');
      return;
    }
    const record: BookBorrowRecord = {
      id: `br-${Date.now()}`,
      bookId: book.id,
      studentId: issueStudentId,
      issuedDate: new Date().toISOString().split('T')[0],
      dueDate: issueDue,
      status: 'Issued',
    };
    setBorrows((prev) => [record, ...prev]);
    setLibrary((prev) =>
      prev.map((b) =>
        b.id === book.id ? { ...b, availableCopies: Math.max(0, b.availableCopies - 1) } : b
      )
    );
    onToast(`Issued "${book.title}"`);
  };

  const handleReturnBook = (rec: BookBorrowRecord) => {
    setBorrows((prev) =>
      prev.map((r) =>
        r.id === rec.id
          ? { ...r, status: 'Returned', returnedDate: new Date().toISOString().split('T')[0] }
          : r
      )
    );
    setLibrary((prev) =>
      prev.map((b) =>
        b.id === rec.bookId
          ? { ...b, availableCopies: Math.min(b.totalCopies, b.availableCopies + 1) }
          : b
      )
    );
    onToast('Book marked returned');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSubTab('catalogue')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold ${
              subTab === 'catalogue'
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
            }`}
          >
            Book Catalogue ({library.length})
          </button>
          {canManage && (
            <>
              <button
                type="button"
                onClick={() => setSubTab('issue')}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold ${
                  subTab === 'issue'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                }`}
              >
                Issue &amp; Return ({borrows.filter((b) => b.status !== 'Returned').length})
              </button>
              <button
                type="button"
                onClick={() => setSubTab('overdue')}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold ${
                  subTab === 'overdue'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                }`}
              >
                Overdue ({borrows.filter((b) => b.status === 'Overdue').length})
              </button>
            </>
          )}
        </div>
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search book title or author..."
          className={`px-3 py-1.5 rounded-xl border text-xs w-64 ${
            darkMode ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-300'
          }`}
        />
      </div>

      {subTab === 'catalogue' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {canManage && (
            <div
              className={`lg:col-span-4 rounded-2xl border p-5 space-y-3 ${
                darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
              }`}
            >
              <h3 className="font-semibold text-base flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-emerald-500" />
                Add Book to Catalogue
              </h3>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Book Title"
                className={`w-full px-3 py-2 rounded-xl border text-xs ${
                  darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                }`}
              />
              <input
                type="text"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                placeholder="Author"
                className={`w-full px-3 py-2 rounded-xl border text-xs ${
                  darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                }`}
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={isbn}
                  onChange={(e) => setIsbn(e.target.value)}
                  placeholder="ISBN"
                  className={`px-3 py-2 rounded-xl border text-xs ${
                    darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                  }`}
                />
                <input
                  type="number"
                  value={copies}
                  onChange={(e) => setCopies(e.target.value)}
                  placeholder="Copies"
                  className={`px-3 py-2 rounded-xl border text-xs tabular-nums ${
                    darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                  }`}
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  if (!title.trim()) return;
                  const count = Math.max(1, Number(copies) || 1);
                  setLibrary((prev) => [
                    {
                      id: `b-${Date.now()}`,
                      title: title.trim(),
                      author: author.trim() || 'School Press',
                      isbn: isbn.trim() || '978-9970-001',
                      category: 'Textbooks',
                      totalCopies: count,
                      availableCopies: count,
                    },
                    ...prev,
                  ]);
                  setTitle('');
                  setAuthor('');
                  setIsbn('');
                  onToast('Book added to catalogue');
                }}
                className="w-full py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold flex items-center justify-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                Add Book
              </button>
            </div>
          )}

          <div
            className={`${canManage ? 'lg:col-span-8' : 'lg:col-span-12'} rounded-2xl border p-5 ${
              darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
            }`}
          >
            <h3 className="font-semibold text-base mb-3">School Library Books</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {library
                .filter(
                  (b) =>
                    b.title.toLowerCase().includes(search.toLowerCase()) ||
                    b.author.toLowerCase().includes(search.toLowerCase())
                )
                .map((b) => (
                  <div
                    key={b.id}
                    className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1 text-xs"
                  >
                    <div className="font-bold text-sm">{b.title}</div>
                    <div className="text-slate-500">
                      {b.author} &bull; {b.category}
                    </div>
                    <div className="font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums pt-1">
                      {b.availableCopies} of {b.totalCopies} copies available
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}

      {(subTab === 'issue' || subTab === 'overdue') && canManage && (
        <div className="space-y-6">
          {subTab === 'issue' && (
            <div
              className={`rounded-2xl border p-5 flex flex-wrap items-end gap-3 ${
                darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
              }`}
            >
              <div className="flex-1 min-w-[200px]">
                <label className="block text-xs text-slate-500 mb-1">Book</label>
                <select
                  value={issueBookId}
                  onChange={(e) => setIssueBookId(e.target.value)}
                  className={`w-full px-3 py-2 rounded-xl border text-xs ${
                    darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                  }`}
                >
                  {library.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.title} ({b.availableCopies} free)
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex-1 min-w-[200px]">
                <label className="block text-xs text-slate-500 mb-1">Student</label>
                <select
                  value={issueStudentId}
                  onChange={(e) => setIssueStudentId(e.target.value)}
                  className={`w-full px-3 py-2 rounded-xl border text-xs ${
                    darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                  }`}
                >
                  {students.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.fullName} ({s.admissionNo})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-500 mb-1">Due Date</label>
                <input
                  type="date"
                  value={issueDue}
                  onChange={(e) => setIssueDue(e.target.value)}
                  className={`px-3 py-2 rounded-xl border text-xs ${
                    darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                  }`}
                />
              </div>
              <button
                type="button"
                onClick={handleIssueBook}
                className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold"
              >
                Issue Book
              </button>
            </div>
          )}

          <div
            className={`rounded-2xl border p-5 space-y-3 ${
              darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
            }`}
          >
            <h3 className="font-semibold text-base">
              {subTab === 'overdue' ? 'Overdue Library Books' : 'Borrowed Books Register'}
            </h3>
            {borrows
              .filter((b) => (subTab === 'overdue' ? b.status === 'Overdue' : true))
              .map((rec) => {
                const bk = library.find((b) => b.id === rec.bookId);
                const stu = students.find((s) => s.id === rec.studentId);
                return (
                  <div
                    key={rec.id}
                    className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <div className="font-bold text-sm">{bk?.title || rec.bookId}</div>
                      <div className="text-slate-500">
                        {stu?.fullName || rec.studentId} &bull; Due: {formatDateDMY(rec.dueDate)} &bull;{' '}
                        <span
                          className={`font-semibold ${
                            rec.status === 'Overdue'
                              ? 'text-rose-500'
                              : rec.status === 'Returned'
                              ? 'text-emerald-600'
                              : 'text-amber-600'
                          }`}
                        >
                          {rec.status}
                        </span>
                      </div>
                    </div>
                    {rec.status !== 'Returned' && (
                      <button
                        type="button"
                        onClick={() => handleReturnBook(rec)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Return Book
                      </button>
                    )}
                  </div>
                );
              })}
          </div>
        </div>
      )}
    </div>
  );
};
