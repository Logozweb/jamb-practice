import React, { useRef, useState, useEffect } from 'react';
import { useExam } from '../../context/ExamContext';
import { AVAILABLE_SUBJECTS } from '../../data/subjects';
import { ChoicesModal } from '../modals/ChoicesModal';
import { PaymentModal } from '../modals/PaymentModal';
import { AppealModal } from '../modals/AppealModal';
import { LicenseReceiptModal } from '../modals/LicenseReceiptModal';
import { SupportDeskModal } from '../modals/SupportDeskModal';
import {
  FileText,
  Award,
  GraduationCap,
  Clock,
  Printer,
  LogOut,
  Calendar,
  Building,
  CheckCircle2,
  ArrowRight,
  Sparkles,
  BookOpen,
  ShieldCheck,
  UserCheck,
  Globe,
  Camera,
  Upload,
  AlertTriangle,
  XCircle,
  ShieldAlert,
  Edit3,
  Lock,
  Info,
  CreditCard,
  Send,
  X,
  Target,
  Zap,
  Check,
  HelpCircle
} from 'lucide-react';

export const DashboardView = () => {
  const {
    currentUser,
    logout,
    setPhase,
    startExam,
    setExamMode,
    setExamLength,
    updateCandidatePhoto,
    examSettings,
    setIsDisclaimerOpen,
    finalResult,
    setFinalResult,
    paymentSettings,
    refreshPaymentSettings
  } = useExam();

  useEffect(() => {
    if (refreshPaymentSettings) {
      refreshPaymentSettings();
    }
  }, []);

  const accessFee = paymentSettings?.accessFeeNaira ?? 50;
  const concessionFee = Math.round(accessFee / 2);

  const fileInputRef = useRef(null);
  const [photoError, setPhotoError] = useState('');
  const [photoSuccess, setPhotoSuccess] = useState(false);
  const [isChoicesModalOpen, setIsChoicesModalOpen] = useState(false);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [isAppealModalOpen, setIsAppealModalOpen] = useState(false);
  const [isReceiptModalOpen, setIsReceiptModalOpen] = useState(false);
  const [isSupportModalOpen, setIsSupportModalOpen] = useState(false);
  const [paymentTargetName, setPaymentTargetName] = useState('all portal services');
  const [mobileActiveMode, setMobileActiveMode] = useState('simulation_standard');
  const [noticeModal, setNoticeModal] = useState(null); // { title, message, actionLabel }

  if (!currentUser) return null;

  const status = currentUser.status || 'Pending';
  const isMalpracticeSanctioned = status === 'Suspended' || status === 'Disapproved' || status === 'Banned' || Boolean(currentUser.malpracticeBlocked);

  const subjectChangeCount = Number(currentUser.subjectChangeCount || 0);
  const isSubjectLimitReached = subjectChangeCount >= 2;
  const hasFreeQuickTrial = status !== 'Approved' && !isMalpracticeSanctioned && !currentUser.quickTrialUsed;

  const triggerPaymentPrompt = (featureName) => {
    setPaymentTargetName(featureName);
    setIsPaymentModalOpen(true);
  };

  const handleOpenSubjectCombination = () => {
    if (isMalpracticeSanctioned) {
      setIsAppealModalOpen(true);
      return;
    }

    if (isSubjectLimitReached) {
      setNoticeModal({
        title: 'Subject Modification Limit Reached (2/2)',
        message: 'Under official JAMB CBT examination policy, candidates are permitted a maximum of two (2) subject combination alterations. You have exhausted your allowed attempts. To request an exceptional administrative correction, please reach out to the Center Administrator through the Help Desk.',
        actionLabel: 'Contact Help Desk',
        onAction: () => {
          setNoticeModal(null);
          setIsSupportModalOpen(true);
        }
      });
      return;
    }

    setPhase('setup');
  };

  const handleStartExamMode = (mode, length) => {
    if (isMalpracticeSanctioned) {
      setIsAppealModalOpen(true);
      return;
    }

    const isQuickSprint = mode === 'simulation' && length === 'quick';
    const isFullMock = mode === 'simulation' && length === 'standard';

    if (status !== 'Approved') {
      if (isQuickSprint && hasFreeQuickTrial) {
        setExamMode(mode);
        setExamLength(length);
        setPhase('instructions');
        return;
      }

      if (isQuickSprint && currentUser.quickTrialUsed) {
        triggerPaymentPrompt('Quick Sprint & Full Mock CBT Access (Free Trial Expired)');
        return;
      }

      triggerPaymentPrompt('CBT Examinations & Mock Testing');
      return;
    }

    if (!isFullMock && !examSettings?.allowStudentPracticeMode) {
      setNoticeModal({
        title: 'CBT Schedule Advisory',
        message: 'Practice and self-paced drill modes are currently restricted by the Center Administrator under official CBT testing rules. Candidates are instructed to sit for the unified Full Mock Examination.',
        actionLabel: 'Understood'
      });
      return;
    }
    setExamMode(mode);
    setExamLength(length);
    setPhase('instructions');
  };

  const handleOpenSlip = () => {
    // Registration slip is available immediately upon registration!
    setPhase('registration-slip');
  };

  const handleOpenCaps = () => {
    if (isMalpracticeSanctioned) {
      setIsAppealModalOpen(true);
      return;
    }
    if (status !== 'Approved') {
      triggerPaymentPrompt('JAMB Central Admission Processing System (CAPS)');
      return;
    }
    setPhase('caps');
  };

  const handleOpenResults = () => {
    if (isMalpracticeSanctioned) {
      setIsAppealModalOpen(true);
      return;
    }
    if (status !== 'Approved') {
      triggerPaymentPrompt('Mock Results & Scoring Records');
      return;
    }
    const hasHistory = (currentUser.examHistory && currentUser.examHistory.length > 0) || finalResult;
    if (hasHistory) {
      if (!finalResult && currentUser.examHistory?.length > 0) {
        const latest = currentUser.examHistory[0];
        const sanitizedCandidateForSlip = currentUser ? {
          id: currentUser.id,
          name: currentUser.name || 'Candidate',
          regNumber: currentUser.regNumber || 'N/A',
          seatNumber: currentUser.seatNumber || 'N/A',
          center: currentUser.center || 'ONLINE JAMB CBT SIMULATION',
          passport: currentUser.passport || ''
        } : null;

        const reconstructed = {
          candidate: sanitizedCandidateForSlip,
          completedAt: latest.dateTaken || latest.date || new Date().toISOString(),
          timeSpentSeconds: latest.timeSpentSeconds || 0,
          aggregateScore: latest.aggregateScore || 0,
          subjectBreakdown: latest.subjectBreakdown || [],
          totalQuestionsCount: (latest.subjectBreakdown || []).reduce((sum, b) => sum + (b.totalQuestions || 0), 0),
          totalRawCorrect: (latest.subjectBreakdown || []).reduce((sum, b) => sum + (b.correctCount || 0), 0),
          examData: latest.examData || {}
        };
        setFinalResult(reconstructed);
        try {
          localStorage.setItem('jamb_final_result', JSON.stringify(reconstructed));
        } catch (e) {}
      }
      setPhase('result');
    } else {
      setNoticeModal({
        title: 'No Examination Records Available',
        message: 'No completed mock examination records were found for this registration number. Please complete a Full Mock Examination or Sprint Test to view your score breakdown and performance slip.',
        actionLabel: 'Return to Dashboard'
      });
    }
  };

  const handleOpenChoices = () => {
    // Choices and O'Level are available to all registered candidates immediately!
    setIsChoicesModalOpen(true);
  };

  const handlePhotoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 3 * 1024 * 1024) {
      setPhotoError('Image file is too large (max 3MB).');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      updateCandidatePhoto(event.target.result);
      setPhotoError('');
      setPhotoSuccess(true);
      setTimeout(() => setPhotoSuccess(false), 3000);
    };
    reader.readAsDataURL(file);
  };

  const latestScore = currentUser.examHistory?.[0]?.aggregateScore;

  return (
    <div className="min-h-screen bg-[#F0F2F5] flex flex-col">
      {/* Top Navbar */}
      <header className="bg-[#004d25] text-white border-b-4 border-amber-400 sticky top-0 z-20 shadow-md">
        <div className="max-w-7xl mx-auto px-3 sm:px-4 py-2 sm:py-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-white p-1 flex items-center justify-center border-2 border-amber-400 shadow flex-shrink-0">
              <svg viewBox="0 0 100 100" className="w-full h-full">
                <circle cx="50" cy="50" r="45" fill="#006633" stroke="#FFB800" strokeWidth="4" />
                <path d="M50 15 L58 35 L80 38 L63 52 L68 74 L50 62 L32 74 L37 52 L20 38 L42 35 Z" fill="#FFB800" />
                <circle cx="50" cy="50" r="14" fill="#FFFFFF" />
                <text x="50" y="55" fontSize="11" fontWeight="bold" textAnchor="middle" fill="#006633">CBT</text>
              </svg>
            </div>
            <div className="min-w-0">
              <div className="text-[9px] sm:text-[10px] uppercase font-bold tracking-widest text-amber-300 leading-none truncate">
                Independent UTME CBT Simulator
              </div>
              <div className="text-xs sm:text-base font-black tracking-tight uppercase leading-snug truncate">
                Candidate CBT Dashboard
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-3 flex-shrink-0">
            <button
              type="button"
              onClick={() => setIsSupportModalOpen(true)}
              className="flex items-center gap-1 sm:gap-1.5 px-2.5 py-1.5 sm:px-3 bg-amber-400 hover:bg-amber-300 text-slate-950 rounded-lg text-[11px] sm:text-xs font-black uppercase transition-all shadow-sm"
              title="Help Desk & Candidate Assistance"
            >
              <HelpCircle className="w-3.5 h-3.5 text-slate-900" />
              <span>Help Desk</span>
            </button>

            <div className="hidden sm:flex flex-col text-right">
              <span className="text-xs font-bold uppercase">{currentUser.name}</span>
              <span className="text-[10px] text-emerald-200 font-mono">
                {currentUser.practiceId || ('SIM-2026-' + (currentUser.regNumber ? currentUser.regNumber.slice(-4) : '7841'))} • Reg: {currentUser.regNumber}
              </span>
            </div>

            <button
              onClick={logout}
              className="flex items-center gap-1.5 px-2.5 py-1.5 sm:px-3 sm:py-1.5 bg-red-700/80 hover:bg-red-700 text-white rounded-lg text-[11px] sm:text-xs font-bold transition-all border border-red-500/50"
              title="Sign Out"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-7xl w-full mx-auto p-4 sm:p-6 space-y-6 flex-1">
        {/* Candidate Profile Hero Card */}
        <div className="bg-white rounded-2xl border border-slate-300 shadow-sm p-5 sm:p-6 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex flex-col sm:flex-row items-center gap-5 text-center sm:text-left">
            {/* Passport Photo with Direct Upload Trigger */}
            <div className="relative group flex-shrink-0">
              <img
                src={currentUser.passport}
                alt="Candidate Passport"
                className="w-24 h-28 object-cover rounded-xl border-2 border-[#006633] shadow-md bg-slate-100"
                onError={(e) => {
                  e.target.src = "https://ui-avatars.com/api/?name=Candidate&background=006633&color=fff";
                }}
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="absolute inset-0 bg-black/50 text-white rounded-xl opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-1 cursor-pointer"
                title="Click to update passport photo"
              >
                <Camera className="w-5 h-5 text-amber-300" />
                <span className="text-[10px] font-bold uppercase">Change Photo</span>
              </button>
              <div
                className={`absolute -bottom-1 -right-1 rounded-full p-1 border-2 border-white shadow ${
                  status === 'Approved' ? 'bg-green-600' : (status === 'Suspended' || currentUser.malpracticeBlocked) ? 'bg-red-600' : status === 'Pending' ? 'bg-amber-500' : 'bg-rose-600'
                }`}
                title={`Biometric Status: ${status === 'Suspended' || currentUser.malpracticeBlocked ? 'Suspended (Integrity Review)' : status}`}
              >
                {status === 'Approved' ? (
                  <ShieldCheck className="w-3.5 h-3.5 text-white" />
                ) : (status === 'Suspended' || currentUser.malpracticeBlocked) ? (
                  <ShieldAlert className="w-3.5 h-3.5 text-white" />
                ) : status === 'Pending' ? (
                  <Clock className="w-3.5 h-3.5 text-white" />
                ) : (
                  <XCircle className="w-3.5 h-3.5 text-white" />
                )}
              </div>
              <input
                type="file"
                ref={fileInputRef}
                onChange={handlePhotoUpload}
                accept="image/*"
                className="hidden"
              />
            </div>

            <div className="space-y-1">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-100 text-[#006633] text-[11px] font-bold">
                  <UserCheck className="w-3 h-3" />
                  <span>2026/2027 UTME Candidate</span>
                </div>

                {/* Candidate Approval Status Pill */}
                <span className={`inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full text-[11px] font-black uppercase tracking-wider border shadow-sm ${
                  (status === 'Suspended' || currentUser.malpracticeBlocked)
                    ? 'bg-rose-100 text-rose-950 border-rose-300'
                    : status === 'Approved'
                    ? 'bg-emerald-100 text-emerald-950 border-emerald-300'
                    : status === 'Pending'
                    ? (currentUser.appealStatus === 'require_payment' ? 'bg-amber-100 text-amber-950 border-amber-300' : 'bg-slate-100 text-slate-900 border-slate-300')
                    : 'bg-rose-50 text-rose-900 border-rose-300'
                }`}>
                  {(status === 'Suspended' || currentUser.malpracticeBlocked) && (
                    currentUser.status === 'Banned' ? 'Profile Restricted (Banned)' : 'Session Suspended (Integrity Hold)'
                  )}
                  {status === 'Approved' && !currentUser.malpracticeBlocked && 'Clearance Verified (Approved)'}
                  {status === 'Pending' && !currentUser.malpracticeBlocked && (
                    currentUser.appealStatus === 'require_payment' ? 'Concession Approved (Clearance Due)' : 'Registration Recorded (Clearance Due)'
                  )}
                  {status === 'Disapproved' && !currentUser.malpracticeBlocked && 'Biometric Review Required'}
                </span>
              </div>

              <h1 className="text-xl sm:text-2xl font-black text-slate-900 uppercase">
                {currentUser.name}
              </h1>
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-4 gap-y-1 text-xs text-slate-600">
                <span>Practice ID: <strong className="font-mono text-[#006633] font-bold">{currentUser.practiceId || ('SIM-2026-' + (currentUser.regNumber ? currentUser.regNumber.slice(-4) : '7841'))}</strong></span>
                <span>Reg No: <strong className="font-mono text-slate-900">{currentUser.regNumber}</strong></span>
                <span>Profile Code: <strong className="font-mono text-emerald-800">{currentUser.profileCode}</strong></span>
                <span>Desk: <strong className="font-mono text-slate-900">{currentUser.seatNumber || 'Virtual Desk 14'}</strong></span>
                <span>DOB: <strong className="text-slate-900">{currentUser.dob || 'Not Specified'}</strong></span>
                <span>Phone: <strong className="font-mono text-slate-900">{currentUser.phone || 'Not Specified'}</strong></span>
              </div>
              <div className="text-xs text-slate-500 pt-1">
                Assigned Center: <strong>{currentUser.center}</strong>
              </div>

              {/* Photo Upload Toast or feedback */}
              <div className="pt-1 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="text-[11px] font-bold text-[#006633] hover:underline inline-flex items-center gap-1"
                >
                  <Upload className="w-3 h-3" />
                  <span>Update Passport Photo</span>
                </button>
                {photoSuccess && (
                  <span className="text-[11px] text-emerald-700 font-bold inline-flex items-center gap-1">
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Photo updated successfully!</span>
                  </span>
                )}
                {photoError && (
                  <span className="text-[11px] text-rose-600 font-bold">{photoError}</span>
                )}
              </div>
            </div>
          </div>

          {/* Quick Exam Access Widget */}
          <div className="bg-emerald-50/70 border-2 border-emerald-300 rounded-xl p-4 w-full md:w-auto text-center flex flex-col items-center justify-center md:min-w-[220px]">
            <Calendar className="w-5 h-5 text-[#006633] mb-1" />
            <div className="text-[10px] uppercase font-bold text-emerald-800 tracking-wider">CBT Practice Access</div>
            <div className="text-sm font-black text-slate-900 mt-0.5">Flexible / Unlimited</div>
            <div className="text-xs text-emerald-700 font-bold mt-0.5">Take Exams Anytime • On-Demand</div>
          </div>
        </div>

        {/* ========================================================= */}
        {/* Unified Official Examination Clearance & Status Center    */}
        {/* ========================================================= */}
        {isMalpracticeSanctioned ? (
          <div className="bg-gradient-to-r from-rose-500/10 via-red-500/15 to-rose-500/10 border-2 border-rose-500 rounded-2xl p-4 sm:p-5 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4 animate-in fade-in">
            <div className="flex items-start sm:items-center gap-3.5">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-rose-700 to-red-800 text-white flex items-center justify-center flex-shrink-0 shadow-md">
                <ShieldAlert className="w-6 h-6" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-sm sm:text-base font-black text-rose-950 uppercase tracking-tight">
                    {currentUser.status === 'Banned'
                      ? 'Candidate Profile Restricted (Disciplinary Board Action)'
                      : currentUser.appealStatus === 'pending'
                      ? 'Official Representation Under Administrative Review'
                      : currentUser.status === 'Disapproved'
                      ? 'Profile Disapproved: Administrative / Biometric Review'
                      : 'Session Suspended: Security Integrity Protocol'}
                  </h2>
                  <span className="px-2.5 py-0.5 rounded-full bg-rose-700 text-white text-[10px] font-black uppercase tracking-wider">
                    {currentUser.status === 'Banned' ? 'Permanent Restriction' : currentUser.appealStatus === 'pending' ? 'Review In Progress' : 'Action Required'}
                  </span>
                </div>
                <p className="text-xs text-rose-900 mt-1 max-w-xl font-medium leading-relaxed">
                  {currentUser.status === 'Banned' ? (
                    <span>This candidate profile has been permanently restricted from the CBT Simulation Platform following formal administrative and disciplinary determination.</span>
                  ) : currentUser.appealStatus === 'pending' ? (
                    <span>
                      Your official statement of explanation was received on <strong>{currentUser.appealDate ? new Date(currentUser.appealDate).toLocaleDateString() : 'recent date'}</strong> and is currently assigned to the Board for disciplinary review.
                    </span>
                  ) : currentUser.status === 'Disapproved' ? (
                    <span>
                      {currentUser.disapprovalReason
                        ? <>Reason: <strong>{currentUser.disapprovalReason}</strong>. Please submit an appeal or contact the Examination Administrator for clearance.</>
                        : 'Your candidate profile requires administrative or biometric verification before examination access is enabled. Please submit a statement or contact the Examination Administrator.'}
                    </span>
                  ) : (
                    <span>
                      Active session terminated due to consecutive navigation infractions (window minimization, tab alternation, or full-screen exit). Standard portal fees cannot clear an integrity hold. You must submit an official statement to the Examination Administrator.
                    </span>
                  )}
                </p>
              </div>
            </div>

            {currentUser.status !== 'Banned' && (
              <button
                type="button"
                onClick={() => setIsAppealModalOpen(true)}
                className="w-full sm:w-auto px-5 py-2.5 bg-gradient-to-r from-rose-800 to-red-800 hover:from-rose-900 hover:to-red-900 text-white rounded-xl text-xs sm:text-sm font-black uppercase tracking-wider shadow hover:shadow-md transition-all flex items-center justify-center gap-2 flex-shrink-0"
              >
                <Send className="w-4 h-4 text-amber-300" />
                <span>{currentUser.appealStatus === 'pending' ? 'View Submitted Representation' : 'Submit Statement of Appeal'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        ) : currentUser.appealStatus === 'require_payment' ? (
          <div className="bg-gradient-to-r from-amber-500/10 via-emerald-500/15 to-amber-500/10 border-2 border-amber-500 rounded-2xl p-4 sm:p-5 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4 animate-in fade-in">
            <div className="flex items-start sm:items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-amber-600 text-white flex items-center justify-center flex-shrink-0 shadow-md">
                <CreditCard className="w-6 h-6 text-white" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-sm sm:text-base font-black text-slate-900 uppercase">
                    Disciplinary Review Determination: Concession Approved
                  </h2>
                  <span className="px-2.5 py-0.5 rounded-full bg-amber-600 text-white text-[10px] font-black uppercase tracking-wider">
                    50% Re-Activation Concession
                  </span>
                </div>
                <p className="text-xs text-slate-700 mt-1 max-w-xl leading-relaxed">
                  The Examination Administrator reviewed your representation and granted conditional re-activation. Complete the 50% concession clearance fee of <strong>₦{concessionFee}.00</strong> to restore full CBT examination testing access.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => triggerPaymentPrompt('Portal Re-Activation Clearance')}
              className="w-full sm:w-auto px-5 py-2.5 bg-[#006633] hover:bg-[#004d25] text-white rounded-xl text-xs sm:text-sm font-black uppercase tracking-wider shadow hover:shadow-md transition-all flex items-center justify-center gap-2 flex-shrink-0"
            >
              <CreditCard className="w-4 h-4 text-amber-300" />
              <span>Complete Re-Activation Clearance (₦{concessionFee}.00)</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        ) : status === 'Pending' ? (
          <div className="bg-gradient-to-r from-emerald-500/10 via-slate-500/10 to-emerald-500/10 border-2 border-emerald-600 rounded-2xl p-4 sm:p-5 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4 animate-in fade-in">
            <div className="flex items-start sm:items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-[#006633] text-white flex items-center justify-center flex-shrink-0 shadow-md">
                <ShieldCheck className="w-6 h-6 text-amber-300" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-sm sm:text-base font-black text-slate-900 uppercase">
                    Candidate Profile Registered — Examination Clearance Due
                  </h2>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#006633] text-white text-[10px] font-black uppercase tracking-wider">
                    Registration Verified
                  </span>
                </div>
                <p className="text-xs text-slate-700 mt-1 max-w-xl leading-relaxed">
                  Your candidate bio-data, 4-subject combination, and examination center are verified. Registration Slips and Subject Combinations are available. To enable unified timed CBT Mock Examinations and CAPS processing, complete standard candidate clearance (<strong>₦{accessFee}.00</strong>).
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => triggerPaymentPrompt('Candidate Examination Clearance')}
              className="w-full sm:w-auto px-5 py-2.5 bg-[#006633] hover:bg-[#004d25] text-white rounded-xl text-xs sm:text-sm font-black uppercase tracking-wider shadow hover:shadow-md transition-all flex items-center justify-center gap-2 flex-shrink-0"
            >
              <CreditCard className="w-4 h-4 text-amber-300" />
              <span>Complete Examination Clearance (₦{accessFee}.00)</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        ) : status === 'Disapproved' ? (
          <div className="bg-rose-50 border-2 border-rose-300 rounded-2xl p-4 sm:p-5 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4 animate-in fade-in">
            <div className="flex items-start sm:items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-rose-700 text-white flex items-center justify-center flex-shrink-0 shadow-md">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-sm sm:text-base font-black text-rose-950 uppercase">
                    Biometric Verification Notice: Correction Required
                  </h2>
                  <span className="px-2.5 py-0.5 rounded-full bg-rose-200 text-rose-900 text-[10px] font-black uppercase tracking-wider border border-rose-300">
                    Action Required
                  </span>
                </div>
                <p className="text-xs text-rose-900 mt-1 max-w-xl leading-relaxed">
                  Administrative verification noted: <strong>{currentUser.disapprovalReason || 'Candidate passport photograph resolution or biometric verification requires update.'}</strong> Please upload a clearer passport photograph below.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full sm:w-auto px-5 py-2.5 bg-rose-700 hover:bg-rose-800 text-white rounded-xl text-xs sm:text-sm font-black uppercase tracking-wider shadow hover:shadow-md transition-all flex items-center justify-center gap-2 flex-shrink-0"
            >
              <Upload className="w-4 h-4" />
              <span>Update Passport Photo</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        ) : status === 'Approved' ? (
          <div className="bg-emerald-50/90 border-2 border-emerald-500 rounded-2xl p-4 sm:p-5 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4 animate-in fade-in">
            <div className="flex items-start sm:items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-[#006633] text-white flex items-center justify-center flex-shrink-0 shadow-md">
                <ShieldCheck className="w-6 h-6 text-amber-300" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-sm sm:text-base font-black text-slate-900 uppercase">
                    CBT Practice Access License: Active &amp; Verified
                  </h2>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#006633] text-white text-[10px] font-black uppercase tracking-wider">
                    Full Simulation Access
                  </span>
                </div>
                <p className="text-xs text-slate-700 mt-1 max-w-xl leading-relaxed">
                  Your candidate practice license is active. Unlimited 180-question mock exams, CAPS admission processing, and score analytics are fully unlocked.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsReceiptModalOpen(true)}
              className="w-full sm:w-auto px-4 py-2.5 bg-white hover:bg-slate-50 text-[#006633] border-2 border-[#006633] rounded-xl text-xs sm:text-sm font-black uppercase tracking-wider shadow-sm hover:shadow transition-all flex items-center justify-center gap-2 flex-shrink-0 cursor-pointer"
            >
              <CreditCard className="w-4 h-4 text-[#006633]" />
              <span>View License Receipt</span>
            </button>
          </div>
        ) : null}

        {/* Primary Action Hero: 4 Examination & Practice Modes */}
        <div className="bg-gradient-to-r from-[#004d25] to-[#006633] rounded-2xl text-white p-6 sm:p-8 shadow-xl relative overflow-hidden flex flex-col gap-6 border-2 border-amber-400">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 z-10 border-b border-white/10 pb-4">
            <div className="space-y-1">
              <span className="text-[11px] font-bold tracking-widest uppercase text-amber-300 bg-white/10 px-3 py-1 rounded-full border border-white/20">
                JAMB UTME Simulation Engine
              </span>
              <h2 className="text-xl sm:text-2xl font-black uppercase tracking-tight text-white mt-1">
                Choose Examination or Practice Mode
              </h2>
              <p className="text-xs sm:text-sm text-emerald-100 max-w-2xl leading-relaxed">
                Select your preferred mode below. <strong>Official Notice:</strong> Only the <span className="text-amber-300 font-bold">Full Mock Exam (180 Qs)</span> is officially recorded in the platform's Central Admin Score Log.
              </p>
            </div>
          </div>

          {/* Mobile Mode Switcher Tabs (< md) - Clean 2x2 grid without horizontal overflow */}
          <div className="grid grid-cols-2 md:hidden gap-1.5 bg-black/25 p-1.5 rounded-xl border border-white/15 z-10">
            <button
              type="button"
              onClick={() => setMobileActiveMode('simulation_standard')}
              className={`py-2 px-2 rounded-lg text-[11px] font-black uppercase transition-all text-center flex items-center justify-center gap-1 ${
                mobileActiveMode === 'simulation_standard'
                  ? 'bg-amber-400 text-slate-950 shadow-md'
                  : 'text-emerald-100 hover:text-white'
              }`}
            >
              <Target className="w-3.5 h-3.5 flex-shrink-0" />
              <span className="truncate">Full Mock</span>
            </button>
            <button
              type="button"
              onClick={() => setMobileActiveMode('practice_standard')}
              className={`py-2 px-2 rounded-lg text-[11px] font-black uppercase transition-all text-center flex items-center justify-center gap-1 ${
                mobileActiveMode === 'practice_standard'
                  ? 'bg-blue-600 text-white shadow-md'
                  : 'text-emerald-100 hover:text-white'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5 flex-shrink-0" />
              <span className="truncate">Practice</span>
            </button>
            <button
              type="button"
              onClick={() => setMobileActiveMode('simulation_quick')}
              className={`py-2 px-2 rounded-lg text-[11px] font-black uppercase transition-all text-center flex items-center justify-center gap-1 ${
                mobileActiveMode === 'simulation_quick'
                  ? 'bg-emerald-600 text-white shadow-md'
                  : 'text-emerald-100 hover:text-white'
              }`}
            >
              <Clock className="w-3.5 h-3.5 flex-shrink-0" />
              <span className="truncate">Quick Test</span>
            </button>
            <button
              type="button"
              onClick={() => setMobileActiveMode('practice_quick')}
              className={`py-2 px-2 rounded-lg text-[11px] font-black uppercase transition-all text-center flex items-center justify-center gap-1 ${
                mobileActiveMode === 'practice_quick'
                  ? 'bg-purple-600 text-white shadow-md'
                  : 'text-emerald-100 hover:text-white'
              }`}
            >
              <Zap className="w-3.5 h-3.5 flex-shrink-0" />
              <span className="truncate">Drill</span>
            </button>
          </div>

          {/* 4 Exam Modes Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 z-10">
            {/* Mode 1: Full Mock Exam (180 Qs - Simulation) */}
            <div className={`bg-white text-slate-900 rounded-xl p-4 sm:p-5 flex-col justify-between border-2 border-amber-400 shadow-lg relative group hover:shadow-2xl transition-all ${
              mobileActiveMode === 'simulation_standard' ? 'flex' : 'hidden md:flex'
            }`}>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-black uppercase tracking-wider bg-amber-100 text-amber-900 px-2 py-0.5 rounded-full border border-amber-300">
                    Official UTME
                  </span>
                  <span className="text-[10px] font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                    Logged to Admin
                  </span>
                </div>
                <div>
                  <h3 className="text-base font-black uppercase text-[#006633] flex items-center gap-1.5">
                    <Target className="w-4 h-4 text-amber-500" />
                    <span>Full Mock Exam</span>
                  </h3>
                  <div className="text-[11px] font-mono font-bold text-slate-500">
                    180 Questions • 120 Mins
                  </div>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Strict 2-hour unified clock, authentic 8-key shortcuts, no answers revealed during exam. Scaled scoring out of 400 marks.
                </p>
              </div>

              <div className="pt-4 mt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => handleStartExamMode('simulation', 'standard')}
                  className={`w-full py-2.5 px-3 rounded-lg font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all ${
                    status !== 'Approved'
                      ? 'bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300'
                      : 'bg-amber-400 hover:bg-amber-300 text-slate-950 shadow hover:shadow-md active:scale-95'
                  }`}
                >
                  {status !== 'Approved' ? (
                    <>
                      <Lock className="w-3.5 h-3.5 text-slate-600" />
                      <span>
                        {isMalpracticeSanctioned
                          ? 'Access Restricted — View Status'
                          : currentUser.appealStatus === 'require_payment'
                          ? `Clearance Due (₦${concessionFee}.00)`
                          : status === 'Pending'
                          ? `Clearance Due (₦${accessFee}.00)`
                          : 'Correction Required'}
                      </span>
                    </>
                  ) : (
                    <>
                      <span>Full Mock Exam</span>
                      <ArrowRight className="w-3.5 h-3.5 stroke-[3]" />
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Mode 2: Practice & Study Mode (180 Qs) */}
            <div className={`rounded-xl p-4 sm:p-5 flex-col justify-between border transition-all ${
              !examSettings?.allowStudentPracticeMode || status !== 'Approved'
                ? 'bg-white/80 border-slate-300 opacity-90'
                : 'bg-white text-slate-900 border-white hover:shadow-xl'
            } ${mobileActiveMode === 'practice_standard' ? 'flex' : 'hidden md:flex'}`}>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-black uppercase tracking-wider bg-blue-100 text-blue-900 px-2 py-0.5 rounded-full">
                    Study Mode
                  </span>
                  <span className="text-[10px] font-bold text-slate-500">
                    Self-Paced
                  </span>
                </div>
                <div>
                  <h3 className="text-base font-black uppercase text-blue-800 flex items-center gap-1.5">
                    <BookOpen className="w-4 h-4 text-blue-600" />
                    <span>Full Practice</span>
                  </h3>
                  <div className="text-[11px] font-mono font-bold text-slate-500">
                    180 Questions • Self-Paced
                  </div>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Full 180 questions with instant answer reveal and comprehensive step-by-step solution explanations for every question.
                </p>
              </div>

              <div className="pt-4 mt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => handleStartExamMode('practice', 'standard')}
                  className={`w-full py-2.5 px-3 rounded-lg font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all ${
                    status !== 'Approved' || !examSettings?.allowStudentPracticeMode
                      ? 'bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300'
                      : 'bg-blue-600 hover:bg-blue-700 text-white shadow hover:shadow-md active:scale-95'
                  }`}
                >
                  {status !== 'Approved' ? (
                    <>
                      <Lock className="w-3.5 h-3.5 text-slate-600" />
                      <span>
                        {isMalpracticeSanctioned
                          ? 'Access Restricted — View Status'
                          : currentUser.appealStatus === 'require_payment'
                          ? `Clearance Due (₦${concessionFee}.00)`
                          : status === 'Pending'
                          ? `Clearance Due (₦${accessFee}.00)`
                          : 'Correction Required'}
                      </span>
                    </>
                  ) : !examSettings?.allowStudentPracticeMode ? (
                    <>
                      <Lock className="w-3.5 h-3.5 text-slate-500" />
                      <span>Scheduled by Center Administrator</span>
                    </>
                  ) : (
                    <>
                      <span>Launch Full Practice</span>
                      <ArrowRight className="w-3.5 h-3.5 stroke-[3]" />
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Mode 3: Quick Sprint Test (45 Qs - Timed Test) */}
            <div className={`rounded-xl p-4 sm:p-5 flex-col justify-between border transition-all ${
              hasFreeQuickTrial
                ? 'bg-white text-slate-900 border-amber-400 ring-2 ring-amber-400/40 shadow-lg hover:shadow-xl'
                : !examSettings?.allowStudentPracticeMode || status !== 'Approved'
                ? 'bg-white/80 border-slate-300 opacity-90'
                : 'bg-white text-slate-900 border-white hover:shadow-xl'
            } ${mobileActiveMode === 'simulation_quick' ? 'flex' : 'hidden md:flex'}`}>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-black uppercase tracking-wider bg-emerald-100 text-[#006633] px-2 py-0.5 rounded-full">
                    Sprint Drill
                  </span>
                  {hasFreeQuickTrial ? (
                    <span className="text-[10px] font-black uppercase tracking-wider bg-amber-400 text-slate-950 px-2 py-0.5 rounded-full flex items-center gap-1 shadow-sm">
                      <Sparkles className="w-3 h-3 text-slate-950" />
                      <span>1 Free Trial</span>
                    </span>
                  ) : status !== 'Approved' ? (
                    <span className="text-[10px] font-bold uppercase tracking-wider bg-slate-200 text-slate-600 px-2 py-0.5 rounded-full">
                      Free Trial Used
                    </span>
                  ) : (
                    <span className="text-[10px] font-bold text-slate-500">
                      Timed Drill
                    </span>
                  )}
                </div>
                <div>
                  <h3 className="text-base font-black uppercase text-slate-900 flex items-center gap-1.5">
                    <Clock className="w-4 h-4 text-emerald-600" />
                    <span>Quick Sprint Test</span>
                  </h3>
                  <div className="text-[11px] font-mono font-bold text-slate-500">
                    45 Questions • 45 Mins
                  </div>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Fast 45-question timed simulation (15 English + 10 × 3 electives). Ideal for speed and quick exam-day testing drills.
                </p>
              </div>

              <div className="pt-4 mt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => handleStartExamMode('simulation', 'quick')}
                  className={`w-full py-2.5 px-3 rounded-lg font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all ${
                    hasFreeQuickTrial
                      ? 'bg-[#006633] hover:bg-[#004d25] text-white shadow-md hover:shadow-lg active:scale-95'
                      : status !== 'Approved' || !examSettings?.allowStudentPracticeMode
                      ? 'bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300'
                      : 'bg-emerald-700 hover:bg-emerald-800 text-white shadow hover:shadow-md active:scale-95'
                  }`}
                >
                  {hasFreeQuickTrial ? (
                    <>
                      <span>Begin Free Trial</span>
                      <ArrowRight className="w-3.5 h-3.5 stroke-[3]" />
                    </>
                  ) : status !== 'Approved' ? (
                    <>
                      <Lock className="w-3.5 h-3.5 text-slate-600" />
                      <span>
                        {isMalpracticeSanctioned
                          ? 'Access Restricted — View Status'
                          : currentUser.appealStatus === 'require_payment'
                          ? `Clearance Due (₦${concessionFee}.00)`
                          : status === 'Pending'
                          ? `Clearance Due (₦${accessFee}.00)`
                          : 'Correction Required'}
                      </span>
                    </>
                  ) : !examSettings?.allowStudentPracticeMode ? (
                    <>
                      <Lock className="w-3.5 h-3.5 text-slate-500" />
                      <span>Scheduled by Center Administrator</span>
                    </>
                  ) : (
                    <>
                      <span>Begin Timed Sprint</span>
                      <ArrowRight className="w-3.5 h-3.5 stroke-[3]" />
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Mode 4: Quick Sprint Practice (45 Qs - Study Drill) */}
            <div className={`rounded-xl p-4 sm:p-5 flex-col justify-between border transition-all ${
              !examSettings?.allowStudentPracticeMode || status !== 'Approved'
                ? 'bg-white/80 border-slate-300 opacity-90'
                : 'bg-white text-slate-900 border-white hover:shadow-xl'
            } ${mobileActiveMode === 'practice_quick' ? 'flex' : 'hidden md:flex'}`}>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-black uppercase tracking-wider bg-purple-100 text-purple-900 px-2 py-0.5 rounded-full">
                    Rapid Revision
                  </span>
                  <span className="text-[10px] font-bold text-slate-500">
                    Self-Paced
                  </span>
                </div>
                <div>
                  <h3 className="text-base font-black uppercase text-purple-900 flex items-center gap-1.5">
                    <Zap className="w-4 h-4 text-purple-600" />
                    <span>Quick Practice Drill</span>
                  </h3>
                  <div className="text-[11px] font-mono font-bold text-slate-500">
                    45 Questions • Instant Explanations
                  </div>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Fast 45-question practice with instant solution explanations and answer checks on every question for rapid daily revision.
                </p>
              </div>

              <div className="pt-4 mt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => handleStartExamMode('practice', 'quick')}
                  className={`w-full py-2.5 px-3 rounded-lg font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all ${
                    status !== 'Approved' || !examSettings?.allowStudentPracticeMode
                      ? 'bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300'
                      : 'bg-purple-700 hover:bg-purple-800 text-white shadow hover:shadow-md active:scale-95'
                  }`}
                >
                  {status !== 'Approved' ? (
                    <>
                      <Lock className="w-3.5 h-3.5 text-slate-600" />
                      <span>
                        {isMalpracticeSanctioned
                          ? 'Access Restricted — View Status'
                          : currentUser.appealStatus === 'require_payment'
                          ? `Clearance Due (₦${concessionFee}.00)`
                          : status === 'Pending'
                          ? `Clearance Due (₦${accessFee}.00)`
                          : 'Correction Required'}
                      </span>
                    </>
                  ) : !examSettings?.allowStudentPracticeMode ? (
                    <>
                      <Lock className="w-3.5 h-3.5 text-slate-500" />
                      <span>Scheduled by Center Administrator</span>
                    </>
                  ) : (
                    <>
                      <span>Start Practice Drill</span>
                      <ArrowRight className="w-3.5 h-3.5 stroke-[3]" />
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Core JAMB Service Cards */}
        <div>
          <h2 className="text-xs font-black uppercase tracking-wider text-slate-500 mb-2.5">
            Candidate Practice Services
          </h2>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
            {/* Card 1: Print Registration e-Slip */}
            <div
              onClick={handleOpenSlip}
              className="bg-white p-3 sm:p-5 rounded-xl border border-slate-300 hover:border-[#006633] shadow-sm hover:shadow-md transition-all cursor-pointer group flex flex-col justify-between"
            >
              <div>
                <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center mb-2 sm:mb-3 group-hover:scale-110 transition-transform">
                  <Printer className="w-4 h-4 sm:w-5 sm:h-5" />
                </div>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                  <h3 className="font-bold text-xs sm:text-sm text-slate-900 uppercase leading-snug">
                    Registration Slip
                  </h3>
                  <span className="self-start sm:self-auto text-[9px] sm:text-[10px] bg-emerald-50 text-emerald-800 font-bold px-1.5 py-0.5 rounded flex items-center gap-0.5 sm:gap-1 flex-shrink-0 border border-emerald-200">
                    <CheckCircle2 className="w-2.5 h-2.5 text-emerald-600" />
                    <span>Available</span>
                  </span>
                </div>
                <p className="hidden sm:block text-xs text-slate-500 mt-1">
                  Official candidate practice examination slip with center, seat, and biometric details.
                </p>
              </div>
              <span className="text-[11px] sm:text-xs font-bold mt-2 sm:mt-4 flex items-center gap-1 text-[#006633]">
                <span>View &amp; Print Slip →</span>
              </span>
            </div>

            {/* Card 2: JAMB CAPS Admission Portal */}
            <div
              onClick={handleOpenCaps}
              className={`bg-white p-3 sm:p-5 rounded-xl border shadow-sm transition-all cursor-pointer group flex flex-col justify-between ${
                status === 'Approved' ? 'border-slate-300 hover:shadow-md hover:border-[#006633]' : 'border-slate-200 bg-slate-50/50'
              }`}
            >
              <div>
                <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center mb-2 sm:mb-3 group-hover:scale-110 transition-transform">
                  <GraduationCap className="w-4 h-4 sm:w-5 sm:h-5" />
                </div>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                  <h3 className="font-bold text-xs sm:text-sm text-slate-900 uppercase leading-snug">
                    CAPS Portal
                  </h3>
                  {status !== 'Approved' ? (
                    <span className="self-start sm:self-auto text-[9px] sm:text-[10px] bg-amber-50 text-amber-800 font-bold px-1.5 py-0.5 rounded flex items-center gap-0.5 sm:gap-1 flex-shrink-0 border border-amber-200">
                      <Lock className="w-2.5 h-2.5 text-amber-600" />
                      <span>Clearance Due</span>
                    </span>
                  ) : (
                    <span className="self-start sm:self-auto text-[9px] sm:text-[10px] bg-blue-50 text-blue-800 font-bold px-1.5 py-0.5 rounded flex items-center gap-0.5 sm:gap-1 flex-shrink-0 border border-blue-200">
                      <span>Active</span>
                    </span>
                  )}
                </div>
                <p className="hidden sm:block text-xs text-slate-500 mt-1">
                  Verify institutional admission recommendations and Central Processing offers.
                </p>
              </div>
              <span className={`text-[11px] sm:text-xs font-bold mt-2 sm:mt-4 flex items-center gap-1 ${
                status === 'Approved' ? 'text-blue-700' : 'text-amber-800'
              }`}>
                <span>{status === 'Approved' ? 'Access CAPS →' : 'Clearance Required →'}</span>
              </span>
            </div>

            {/* Card 3: Result Notification Slip */}
            <div
              onClick={handleOpenResults}
              className={`bg-white p-3 sm:p-5 rounded-xl border shadow-sm transition-all cursor-pointer group flex flex-col justify-between ${
                status === 'Approved' ? 'border-slate-300 hover:shadow-md hover:border-[#006633]' : 'border-slate-200 bg-slate-50/50'
              }`}
            >
              <div>
                <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg bg-purple-50 text-purple-700 flex items-center justify-center mb-2 sm:mb-3 group-hover:scale-110 transition-transform">
                  <Award className="w-4 h-4 sm:w-5 sm:h-5" />
                </div>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                  <h3 className="font-bold text-xs sm:text-sm text-slate-900 uppercase leading-snug">
                    Check Results
                  </h3>
                  {status !== 'Approved' ? (
                    <span className="self-start sm:self-auto text-[9px] sm:text-[10px] bg-amber-50 text-amber-800 font-bold px-1.5 py-0.5 rounded flex items-center gap-0.5 sm:gap-1 flex-shrink-0 border border-amber-200">
                      <Lock className="w-2.5 h-2.5 text-amber-600" />
                      <span>Clearance Due</span>
                    </span>
                  ) : latestScore ? (
                    <span className="self-start sm:self-auto text-[9px] sm:text-[10px] bg-emerald-50 text-emerald-800 font-bold px-1.5 py-0.5 rounded flex items-center gap-0.5 sm:gap-1 flex-shrink-0 border border-emerald-200">
                      <span>Score: {latestScore}/400</span>
                    </span>
                  ) : (
                    <span className="self-start sm:self-auto text-[9px] sm:text-[10px] bg-purple-50 text-purple-800 font-bold px-1.5 py-0.5 rounded flex items-center gap-0.5 sm:gap-1 flex-shrink-0 border border-purple-200">
                      <span>Ready</span>
                    </span>
                  )}
                </div>
                <p className="hidden sm:block text-xs text-slate-500 mt-1">
                  Access detailed candidate performance notification slip and comprehensive answer reviews.
                </p>
              </div>
              <span className={`text-[11px] sm:text-xs font-bold mt-2 sm:mt-4 flex items-center gap-1 ${
                status === 'Approved' ? 'text-purple-700' : 'text-amber-800'
              }`}>
                <span>{status === 'Approved' ? (latestScore ? `View Performance Slip (${latestScore}) →` : 'Review Results →') : 'Clearance Required →'}</span>
              </span>
            </div>

            {/* Card 4: Choice of Institution & O'Levels */}
            <div
              onClick={handleOpenChoices}
              className="bg-white p-3 sm:p-5 rounded-xl border border-slate-300 hover:border-[#006633] shadow-sm hover:shadow-md transition-all cursor-pointer group flex flex-col justify-between"
            >
              <div>
                <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center mb-2 sm:mb-3 group-hover:scale-110 transition-transform">
                  <Building className="w-4 h-4 sm:w-5 sm:h-5" />
                </div>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                  <h3 className="font-bold text-xs sm:text-sm text-slate-900 uppercase leading-snug">
                    Choices &amp; O'Level
                  </h3>
                  <span className="self-start sm:self-auto text-[9px] sm:text-[10px] font-bold px-1.5 py-0.5 rounded flex items-center gap-0.5 sm:gap-1 flex-shrink-0 bg-emerald-50 text-emerald-800 border border-emerald-200">
                    <span>4 Choices Verified</span>
                  </span>
                </div>
                <p className="hidden sm:block text-xs font-bold text-slate-800 mt-1 truncate">
                  1st: {currentUser.firstChoice?.institution || 'Primary Choice Selected'}
                </p>
                <p className="hidden sm:block text-[11px] text-emerald-800 font-semibold truncate">
                  {currentUser.firstChoice?.course || 'Academic Discipline Selected'}
                </p>
              </div>
              <span className="text-[11px] sm:text-xs font-bold mt-2 sm:mt-4 flex items-center gap-1 text-[#006633]">
                <span>Review Choices &amp; Grades →</span>
              </span>
            </div>
          </div>
        </div>

        {/* Registered 4 Subjects Overview */}
        <div className="bg-white rounded-xl border border-slate-300 p-4 sm:p-5 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-3 border-b border-slate-200 mb-3">
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-700">
              Registered UTME 4-Subject Combination
            </h3>
            <div className="flex flex-wrap items-center gap-2 sm:gap-3">
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
                isSubjectLimitReached
                  ? 'bg-rose-50 text-rose-800 border-rose-300'
                  : 'bg-slate-100 text-slate-700 border-slate-300'
              }`}>
                Modifications: {subjectChangeCount}/2 used
              </span>
              <button
                type="button"
                onClick={handleOpenSubjectCombination}
                className={`text-xs font-bold flex items-center gap-1 ${
                  isSubjectLimitReached
                    ? 'text-rose-700 hover:text-rose-900'
                    : 'text-[#006633] hover:underline'
                }`}
              >
                {isSubjectLimitReached ? (
                  <>
                    <Lock className="w-3.5 h-3.5" />
                    <span>Locked (Contact Admin)</span>
                  </>
                ) : (
                  <>
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Change Combination</span>
                  </>
                )}
              </button>
              <span className={`text-xs font-bold px-2 py-0.5 rounded border ${
                status === 'Approved' ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : 'bg-amber-50 text-amber-800 border-amber-200'
              }`}>
                {status}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {(Array.isArray(currentUser.selectedSubjects) ? currentUser.selectedSubjects : ['english', 'mathematics', 'physics', 'chemistry']).map((subId, idx) => {
              const subMeta = AVAILABLE_SUBJECTS.find(s => s.id === subId);
              return (
                <div key={subId} className="p-3 bg-slate-50 rounded-lg border border-slate-200 flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-[#006633] text-white flex items-center justify-center font-mono font-bold text-xs flex-shrink-0">
                    {idx + 1}
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-800">
                      {subMeta?.name || subId}
                    </div>
                    <div className="text-[10px] text-slate-500 font-mono">
                      {subMeta?.code} • {subId === 'english' ? '60 Questions' : '40 Questions'}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </main>

      {/* Bottom Global Footer with Disclaimer Link */}
      <footer className="mt-8 border-t border-slate-300 bg-white py-4 px-6 text-center text-xs text-slate-500 flex flex-col sm:flex-row items-center justify-between gap-3 max-w-7xl w-full mx-auto rounded-t-xl shadow-sm">
        <div className="flex items-center gap-2">
          <span className="font-bold text-slate-700 uppercase">Independent CBT Simulator</span>
          <span>•</span>
          <span>Candidate Practice &amp; Study Resource</span>
        </div>

        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => setIsDisclaimerOpen(true)}
            className="font-bold text-amber-800 hover:text-amber-950 underline flex items-center gap-1 transition-colors"
          >
            <Info className="w-3.5 h-3.5" />
            <span>Platform Disclaimer Notice</span>
          </button>
          <span className="text-slate-400">|</span>
          <span className="text-[11px] text-slate-500 font-mono">Independent Preparation Engine (Not Affiliated with JAMB)</span>
        </div>
      </footer>

      {/* In-App Professional Advisory Dialog (replaces browser alerts) */}
      {noticeModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border-2 border-[#006633] overflow-hidden animate-in zoom-in-95 duration-150">
            <div className="bg-[#004d25] text-white p-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Info className="w-5 h-5 text-amber-300" />
                <h3 className="text-sm font-black uppercase tracking-wide">
                  {noticeModal.title || 'Official Advisory'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setNoticeModal(null)}
                className="text-white/80 hover:text-white p-1 rounded-lg hover:bg-white/10 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <p className="text-xs text-slate-700 leading-relaxed font-medium">
                {noticeModal.message}
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => {
                    if (noticeModal.onAction) {
                      noticeModal.onAction();
                    } else {
                      setNoticeModal(null);
                    }
                  }}
                  className="w-full py-2.5 bg-[#006633] hover:bg-[#004d25] text-white font-bold text-xs uppercase tracking-wider rounded-xl shadow transition-all"
                >
                  {noticeModal.actionLabel || 'Acknowledge & Close'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tertiary Institutional Choices Modal */}
      <ChoicesModal
        isOpen={isChoicesModalOpen}
        onClose={() => setIsChoicesModalOpen(false)}
      />

      {/* Paystack Portal Activation Modal */}
      <PaymentModal
        isOpen={isPaymentModalOpen}
        onClose={() => setIsPaymentModalOpen(false)}
        targetActionName={paymentTargetName}
      />

      {/* Examination Malpractice Appeal Modal */}
      <AppealModal
        isOpen={isAppealModalOpen}
        onClose={() => setIsAppealModalOpen(false)}
      />

      {/* CBT Access License Electronic Receipt Modal */}
      <LicenseReceiptModal
        isOpen={isReceiptModalOpen}
        onClose={() => setIsReceiptModalOpen(false)}
      />

      {/* Candidate Help Desk & Inquiries Modal */}
      <SupportDeskModal
        isOpen={isSupportModalOpen}
        onClose={() => setIsSupportModalOpen(false)}
      />
    </div>
  );
};
