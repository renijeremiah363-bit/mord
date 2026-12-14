import React, { useEffect, useState } from 'react';
import { Bell, Calendar, MessageSquare, Plus, Send, Smartphone } from 'lucide-react';
import {
  Announcement,
  AppSettings,
  AuditEntry,
  ParentMessage,
  SchoolClass,
  SchoolEvent,
  SmsLogEntry,
  Student,
  UserRole,
} from '../types';
import { canRoleViewStudentFees, formatDateDMY, formatUGX, generateSchoolPayCode } from '../utils/eduflowLogic';

interface CommunicationModuleProps {
  userRole: UserRole;
  announcements: Announcement[];
  setAnnouncements: React.Dispatch<React.SetStateAction<Announcement[]>>;
  events: SchoolEvent[];
  setEvents: React.Dispatch<React.SetStateAction<SchoolEvent[]>>;
  parentMessages: ParentMessage[];
  setParentMessages: React.Dispatch<React.SetStateAction<ParentMessage[]>>;
  smsLogs: SmsLogEntry[];
  onQueueSms: (entries: Omit<SmsLogEntry, 'id' | 'date' | 'status' | 'costUgx'>[]) => void;
  classes: SchoolClass[];
  students: Student[];
  settings: AppSettings;
  onAddAudit?: (action: string, details: string, category?: AuditEntry['category']) => void;
  onToast: (msg: string) => void;
  initialSubTab?: 'notices' | 'events' | 'messages' | 'sms';
  subTabTrigger?: number;
  darkMode: boolean;
}

export const CommunicationModule: React.FC<CommunicationModuleProps> = ({
  userRole,
  announcements,
  setAnnouncements,
  events,
  setEvents,
  parentMessages,
  setParentMessages,
  smsLogs,
  onQueueSms,
  classes,
  students,
  settings,
  onAddAudit,
  onToast,
  initialSubTab,
  subTabTrigger,
  darkMode,
}) => {
  const canPost =
    userRole === 'head_teacher' ||
    userRole === 'deputy_head' ||
    userRole === 'admin' ||
    userRole === 'hr_officer';
  const isStaffMember = userRole !== 'student' && userRole !== 'parent';
  const canViewFeeSms = canRoleViewStudentFees(userRole);
  const visibleSmsLogs = canViewFeeSms ? smsLogs : smsLogs.filter((l) => l.category !== 'Fee Reminder');
  const [subTab, setSubTab] = useState<'notices' | 'events' | 'messages' | 'sms'>(initialSubTab || 'notices');

  useEffect(() => {
    if (initialSubTab) setSubTab(initialSubTab);
  }, [initialSubTab, subTabTrigger]);

  const [noticeTitle, setNoticeTitle] = useState('');
  const [noticeBody, setNoticeBody] = useState('');
  const [noticeTarget, setNoticeTarget] = useState('All Parents & Students');

  const [eventTitle, setEventTitle] = useState('');
  const [eventDesc, setEventDesc] = useState('');
  const [eventDate, setEventDate] = useState('2026-12-19');
  const [eventCat, setEventCat] = useState<SchoolEvent['category']>('Meeting');
  const [eventAudience, setEventAudience] = useState('All School');

  const [msgSubject, setMsgSubject] = useState('');
  const [msgBody, setMsgBody] = useState('');
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  // SMS & WhatsApp Broadcast State
  const [smsClassFilter, setSmsClassFilter] = useState<string>('all');
  const [smsCategory, setSmsCategory] = useState<SmsLogEntry['category']>('Results');
  const [smsChannel, setSmsChannel] = useState<SmsLogEntry['channel']>('SMS');
  const [smsMessageDraft, setSmsMessageDraft] = useState(
    `${settings.schoolName}: Term results and digital report cards are now published. Check your Parent Portal or contact the class teacher.`
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setSubTab('notices')}
          className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 ${
            subTab === 'notices'
              ? 'bg-emerald-600 text-white'
              : 'bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
          }`}
        >
          School Notices ({announcements.length})
        </button>
        <button
          type="button"
          onClick={() => setSubTab('events')}
          className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 ${
            subTab === 'events'
              ? 'bg-emerald-600 text-white'
              : 'bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
          }`}
        >
          Events Calendar ({events.length})
        </button>
        <button
          type="button"
          onClick={() => setSubTab('messages')}
          className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 ${
            subTab === 'messages'
              ? 'bg-emerald-600 text-white'
              : 'bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
          }`}
        >
          Parent-Teacher Messages ({parentMessages.length})
        </button>
        {isStaffMember && (
          <button
            type="button"
            onClick={() => setSubTab('sms')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 ${
              subTab === 'sms'
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
            }`}
          >
            SMS &amp; WhatsApp Center ({visibleSmsLogs.length})
          </button>
        )}
      </div>

      {subTab === 'notices' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {canPost && (
            <div
              className={`lg:col-span-4 rounded-2xl border p-5 space-y-3 ${
                darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
              }`}
            >
              <h3 className="font-semibold text-base flex items-center gap-2">
                <Bell className="w-4 h-4 text-emerald-500" />
                Post School Notice
              </h3>
              <input
                type="text"
                value={noticeTitle}
                onChange={(e) => setNoticeTitle(e.target.value)}
                placeholder="Notice Headline"
                className={`w-full px-3 py-2 rounded-xl border text-xs ${
                  darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                }`}
              />
              <select
                value={noticeTarget}
                onChange={(e) => setNoticeTarget(e.target.value)}
                className={`w-full px-3 py-2 rounded-xl border text-xs ${
                  darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                }`}
              >
                <option value="All Parents & Students">All Parents &amp; Students</option>
                <option value="Teachers & Staff">Teachers &amp; Staff</option>
                <option value="Boarding Section">Boarding Section</option>
              </select>
              <textarea
                rows={3}
                value={noticeBody}
                onChange={(e) => setNoticeBody(e.target.value)}
                placeholder="Write clear message in simple English..."
                className={`w-full px-3 py-2 rounded-xl border text-xs ${
                  darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                }`}
              />
              <button
                type="button"
                onClick={() => {
                  if (!noticeTitle.trim() || !noticeBody.trim()) return;
                  setAnnouncements((prev) => [
                    {
                      id: `ann-${Date.now()}`,
                      title: noticeTitle.trim(),
                      message: noticeBody.trim(),
                      targetRole: noticeTarget,
                      date: new Date().toISOString().split('T')[0],
                      author: userRole === 'deputy_head' ? 'Daniel Okello' : 'Sarah Namutebi',
                    },
                    ...prev,
                  ]);
                  setNoticeTitle('');
                  setNoticeBody('');
                  onToast('Notice published');
                }}
                className="w-full py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold flex items-center justify-center gap-1.5"
              >
                <Send className="w-3.5 h-3.5" />
                Publish Notice
              </button>
            </div>
          )}

          <div
            className={`${canPost ? 'lg:col-span-8' : 'lg:col-span-12'} space-y-3`}
          >
            {announcements.map((a) => (
              <div
                key={a.id}
                className={`rounded-2xl border p-5 ${
                  darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="font-bold text-base">{a.title}</h4>
                  <span className="text-xs text-slate-500 tabular-nums">{formatDateDMY(a.date)}</span>
                </div>
                <p className="text-sm text-slate-600 dark:text-slate-300 mt-1.5">{a.message}</p>
                <div className="text-xs text-emerald-600 dark:text-emerald-400 mt-2 font-medium">
                  Audience: {a.targetRole} &bull; By {a.author}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {subTab === 'events' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {canPost && (
            <div
              className={`lg:col-span-4 rounded-2xl border p-5 space-y-3 h-fit ${
                darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
              }`}
            >
              <h3 className="font-semibold text-base flex items-center gap-2">
                <Calendar className="w-4 h-4 text-emerald-500" />
                Add School Event
              </h3>
              <input
                type="text"
                value={eventTitle}
                onChange={(e) => setEventTitle(e.target.value)}
                placeholder="Event title (e.g. Science Fair)"
                className={`w-full px-3 py-2 rounded-xl border text-xs ${
                  darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                }`}
              />
              <textarea
                rows={2}
                value={eventDesc}
                onChange={(e) => setEventDesc(e.target.value)}
                placeholder="Short event details..."
                className={`w-full px-3 py-2 rounded-xl border text-xs ${
                  darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                }`}
              />
              <input
                type="date"
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
                className={`w-full px-3 py-2 rounded-xl border text-xs ${
                  darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                }`}
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={eventCat}
                  onChange={(e) => setEventCat(e.target.value as SchoolEvent['category'])}
                  className={`w-full px-3 py-2 rounded-xl border text-xs ${
                    darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                  }`}
                >
                  <option value="Meeting">Meeting</option>
                  <option value="Academic">Academic</option>
                  <option value="Sports">Sports</option>
                  <option value="Holiday">Holiday</option>
                </select>
                <select
                  value={eventAudience}
                  onChange={(e) => setEventAudience(e.target.value)}
                  className={`w-full px-3 py-2 rounded-xl border text-xs ${
                    darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                  }`}
                >
                  <option value="All School">All School</option>
                  <option value="Parents & Students">Parents &amp; Students</option>
                  <option value="Staff Only">Staff Only</option>
                </select>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (!eventTitle.trim()) return;
                  const created: SchoolEvent = {
                    id: `ev-${Date.now()}`,
                    title: eventTitle.trim(),
                    description: eventDesc.trim() || 'School calendar event',
                    startDate: eventDate,
                    audience: eventAudience,
                    category: eventCat,
                    status: 'Published',
                  };
                  setEvents((prev) => [created, ...prev]);
                  onAddAudit?.('Event scheduled', `${created.title} (${formatDateDMY(created.startDate)})`, 'Settings');
                  setEventTitle('');
                  setEventDesc('');
                  onToast('Event added to calendar');
                }}
                className="w-full py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold flex items-center justify-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                Add Event
              </button>

              {settings.termOpeningDate && settings.termClosingDate && (
                <button
                  type="button"
                  onClick={() => {
                    const openTitle = `${settings.currentTerm} Opening Day`;
                    const closeTitle = `${settings.currentTerm} Closing Day`;
                    setEvents((prev) => {
                      const filtered = prev.filter(
                        (e) => e.title !== openTitle && e.title !== closeTitle
                      );
                      return [
                        {
                          id: `ev-open-${Date.now()}`,
                          title: openTitle,
                          description: 'Reporting day for boarding & day scholars',
                          startDate: settings.termOpeningDate!,
                          audience: 'All School',
                          category: 'Academic',
                          status: 'Published',
                        },
                        {
                          id: `ev-close-${Date.now() + 1}`,
                          title: closeTitle,
                          description: 'Official end of term & report card pickup',
                          startDate: settings.termClosingDate!,
                          audience: 'All School',
                          category: 'Holiday',
                          status: 'Published',
                        },
                        ...filtered,
                      ];
                    });
                    onAddAudit?.(
                      'Term dates published',
                      `Opening ${formatDateDMY(settings.termOpeningDate)} · Closing ${formatDateDMY(settings.termClosingDate)}`,
                      'Settings'
                    );
                    onToast('Published Opening & Closing Day events');
                  }}
                  className="w-full py-2 rounded-xl border border-emerald-600 text-emerald-700 dark:text-emerald-300 text-xs font-semibold"
                >
                  Publish Term Opening &amp; Closing Days
                </button>
              )}
            </div>
          )}

          <div className={`${canPost ? 'lg:col-span-8' : 'lg:col-span-12'} space-y-3`}>
            {events.map((ev) => (
              <div
                key={ev.id}
                className={`rounded-2xl border p-4 flex items-center justify-between gap-3 ${
                  darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
                }`}
              >
                <div>
                  <div className="font-bold text-sm">{ev.title}</div>
                  {ev.description && (
                    <div className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">{ev.description}</div>
                  )}
                  <div className="text-xs text-slate-500 mt-0.5">
                    {ev.category} &bull; {ev.audience}
                  </div>
                </div>
                <span className="px-3 py-1 rounded-xl bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 text-xs font-semibold tabular-nums shrink-0">
                  {formatDateDMY(ev.startDate)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {subTab === 'messages' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div
            className={`lg:col-span-4 rounded-2xl border p-5 space-y-3 ${
              darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
            }`}
          >
            <h3 className="font-semibold text-base flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-emerald-500" />
              Send Message to Teacher
            </h3>
            <input
              type="text"
              value={msgSubject}
              onChange={(e) => setMsgSubject(e.target.value)}
              placeholder="Subject (e.g. Homework question)"
              className={`w-full px-3 py-2 rounded-xl border text-xs ${
                darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
              }`}
            />
            <textarea
              rows={3}
              value={msgBody}
              onChange={(e) => setMsgBody(e.target.value)}
              placeholder="Write your message..."
              className={`w-full px-3 py-2 rounded-xl border text-xs ${
                darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
              }`}
            />
            <button
              type="button"
              onClick={() => {
                if (!msgSubject.trim() || !msgBody.trim()) return;
                setParentMessages((prev) => [
                  {
                    id: `pm-${Date.now()}`,
                    parentName: settings.activeParentName,
                    studentId: settings.activeStudentId,
                    subject: msgSubject.trim(),
                    body: msgBody.trim(),
                    date: new Date().toISOString().split('T')[0],
                  },
                  ...prev,
                ]);
                setMsgSubject('');
                setMsgBody('');
                onToast('Message sent');
              }}
              className="w-full py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold"
            >
              Send Message
            </button>
          </div>

          <div className="lg:col-span-8 space-y-3">
            {parentMessages.map((pm) => {
              const stu = students.find((s) => s.id === pm.studentId);
              return (
                <div
                  key={pm.id}
                  className={`rounded-2xl border p-4 space-y-2 text-xs ${
                    darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
                  }`}
                >
                  <div className="flex justify-between">
                    <strong className="text-sm">{pm.subject}</strong>
                    <span className="text-slate-500 tabular-nums">{formatDateDMY(pm.date)}</span>
                  </div>
                  <div className="text-slate-500">
                    From {pm.parentName} (regarding {stu?.fullName || pm.studentId})
                  </div>
                  <p className="text-sm">{pm.body}</p>
                  {pm.reply ? (
                    <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">
                      <strong>Staff Reply:</strong> {pm.reply}
                    </div>
                  ) : (
                    userRole !== 'parent' && (
                      <div className="flex gap-2 pt-1">
                        <input
                          type="text"
                          value={replyDrafts[pm.id] || ''}
                          onChange={(e) =>
                            setReplyDrafts((prev) => ({ ...prev, [pm.id]: e.target.value }))
                          }
                          placeholder="Write reply..."
                          className={`flex-1 px-3 py-1.5 rounded-xl border ${
                            darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                          }`}
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const r = replyDrafts[pm.id]?.trim();
                            if (!r) return;
                            setParentMessages((prev) =>
                              prev.map((x) => (x.id === pm.id ? { ...x, reply: r } : x))
                            );
                            onToast('Reply sent to parent');
                          }}
                          className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white font-semibold"
                        >
                          Reply
                        </button>
                      </div>
                    )
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
      {subTab === 'sms' && isStaffMember && (() => {
        const activeLearners = students.filter((s) => s.status === 'Active');
        const targetStudents =
          smsClassFilter === 'all'
            ? activeLearners
            : activeLearners.filter((s) => s.classId === smsClassFilter);
        const debtors = canViewFeeSms ? targetStudents.filter((s) => s.feesBalance > 0) : [];

        const handleSendFeeBlast = () => {
          if (!canViewFeeSms || debtors.length === 0) return;
          onQueueSms(
            debtors.map((stu) => {
              const prn = stu.schoolPayCode || generateSchoolPayCode(settings.schoolCode, stu.admissionNo);
              return {
                recipientName: stu.parentName,
                phone: stu.parentPhone,
                studentId: stu.id,
                channel: smsChannel,
                message: `${settings.schoolName}: Dear ${stu.parentName}, ${stu.fullName} has a balance of ${formatUGX(stu.feesBalance)}. Pay via SchoolPay PRN ${prn}. Thank you.`,
                category: 'Fee Reminder',
              };
            })
          );
          onAddAudit?.(
            'Fee reminder SMS blast sent',
            `Dispatched ${debtors.length} fee reminders via SMS Center`,
            'Finance'
          );
          onToast(`Dispatched ${debtors.length} Fee Reminder ${smsChannel} alerts`);
        };

        const handleSendBroadcast = (e: React.FormEvent) => {
          e.preventDefault();
          if (!smsMessageDraft.trim() || targetStudents.length === 0) return;
          onQueueSms(
            targetStudents.map((stu) => ({
              recipientName: stu.parentName,
              phone: stu.parentPhone,
              studentId: stu.id,
              channel: smsChannel,
              message: smsMessageDraft.trim(),
              category: smsCategory,
            }))
          );
          onAddAudit?.(
            'Guardian SMS broadcast sent',
            `${smsCategory}: Sent to ${targetStudents.length} guardians`,
            'Settings'
          );
          onToast(`Queued ${smsCategory} ${smsChannel} for ${targetStudents.length} guardian(s)`);
        };

        return (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 space-y-5">
              {canViewFeeSms && (
                <div
                  className={`rounded-2xl border p-5 space-y-3 ${
                    darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
                  }`}
                >
                  <h3 className="font-semibold text-base flex items-center gap-2">
                    <Smartphone className="w-4 h-4 text-emerald-500" />
                    Fee Balance Reminder Blast
                  </h3>
                  <p className="text-xs text-slate-500">
                    Automatically personalizes each message with the learner&rsquo;s balance and unique SchoolPay PRN code.
                  </p>
                  <div className="text-xs font-semibold tabular-nums text-amber-600 dark:text-amber-400">
                    {debtors.length} learner(s) in selected scope owe fees
                  </div>
                  <button
                    type="button"
                    disabled={debtors.length === 0}
                    onClick={handleSendFeeBlast}
                    className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold disabled:opacity-50"
                  >
                    Send Fee Reminder {smsChannel} to {debtors.length} Parents
                  </button>
                </div>
              )}

              <form
                onSubmit={handleSendBroadcast}
                className={`rounded-2xl border p-5 space-y-3 ${
                  darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
                }`}
              >
                <h3 className="font-semibold text-base flex items-center gap-2">
                  <Send className="w-4 h-4 text-emerald-500" />
                  Academic &amp; General Parent Messaging
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <select
                    value={smsClassFilter}
                    onChange={(e) => setSmsClassFilter(e.target.value)}
                    aria-label="Select SMS target class"
                    className={`px-3 py-2 rounded-xl border ${
                      darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                    }`}
                  >
                    <option value="all">All Classes ({activeLearners.length})</option>
                    {classes.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                  <select
                    value={smsCategory}
                    onChange={(e) => setSmsCategory(e.target.value as SmsLogEntry['category'])}
                    aria-label="Select SMS category"
                    className={`px-3 py-2 rounded-xl border ${
                      darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                    }`}
                  >
                    <option value="Results">Results Release Notice</option>
                    <option value="Broadcast">General School Broadcast</option>
                  </select>
                </div>
                <select
                  value={smsChannel}
                  onChange={(e) => setSmsChannel(e.target.value as SmsLogEntry['channel'])}
                  aria-label="Select messaging channel"
                  className={`w-full px-3 py-2 rounded-xl border text-xs ${
                    darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                  }`}
                >
                  <option value="SMS">SMS Gateway (UGX 35 / message)</option>
                  <option value="WhatsApp">WhatsApp Business (UGX 15 / message)</option>
                </select>
                <textarea
                  rows={3}
                  value={smsMessageDraft}
                  onChange={(e) => setSmsMessageDraft(e.target.value)}
                  className={`w-full px-3 py-2 rounded-xl border text-xs ${
                    darkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'
                  }`}
                />
                <button
                  type="submit"
                  disabled={targetStudents.length === 0}
                  className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold disabled:opacity-50"
                >
                  Send {smsChannel} Broadcast ({targetStudents.length} Guardians)
                </button>
              </form>
            </div>

            <div
              className={`lg:col-span-7 rounded-2xl border p-5 space-y-3 ${
                darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
              }`}
            >
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-base">SMS &amp; WhatsApp Outbox Log</h3>
                <span className="text-xs text-slate-500 tabular-nums">{visibleSmsLogs.length} Sent</span>
              </div>
              <div className="space-y-2.5 max-h-[540px] overflow-y-auto pr-1">
                {visibleSmsLogs.map((log) => (
                  <div
                    key={log.id}
                    className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="font-semibold text-sm">{log.recipientName}</span>{' '}
                        <span className="font-mono text-slate-500">{log.phone}</span>
                      </div>
                      <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                        {log.channel} &middot; {log.category} &middot; {log.status}
                      </span>
                    </div>
                    <p className="text-slate-600 dark:text-slate-300 leading-relaxed">{log.message}</p>
                    <div className="text-[11px] text-slate-400 tabular-nums">
                      {formatDateDMY(log.date)} &middot; Cost: {formatUGX(log.costUgx)}
                    </div>
                  </div>
                ))}
                {visibleSmsLogs.length === 0 && (
                  <p className="text-xs text-slate-500 py-6 text-center">
                    No SMS dispatches yet. Absentee alerts, Sickbay updates, Exeat permits, and broadcasts appear here automatically.
                  </p>
                )}
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
