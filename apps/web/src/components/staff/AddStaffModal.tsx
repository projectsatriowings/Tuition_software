import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useBodyScrollLock } from '../../hooks/useBodyScrollLock';
import { apiFetch } from '../../services/api';
import { Batch, StaffMember } from '../../types';
import { useAuth } from '../../context/useAuth';
import { getRoleTheme } from '../../utils/roleTheme';
import {
  sanitizePhone10,
  isValidPhone10,
  isValidEmail,
  isRequiredFilled,
} from '../../utils/formValidation';
import {
  X,
  User,
  Briefcase,
  GraduationCap,
  Key,
  Check,
  ChevronRight,
  ChevronLeft,
  Sparkles,
  Eye,
  EyeOff,
  AlertTriangle,
  RefreshCw,
  Building,
  Camera,
  Upload,
} from 'lucide-react';

interface AddStaffModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (
    newStaff: StaffMember,
    credentials: {
      fullName: string;
      email: string;
      permanentPassword: string;
      employeeCode?: string;
      instituteCode?: string;
    }
  ) => void;
  batches?: Batch[];
  activeInstituteCode?: string;
}

function formatUserFriendlyError(rawError?: string | null): string {
  if (!rawError || typeof rawError !== 'string') {
    return 'Failed to create staff member. Please check your information and try again.';
  }

  // If already clean, single line without technical keywords
  if (
    !rawError.includes('\n') &&
    !rawError.includes('invocation') &&
    !rawError.includes('Prisma') &&
    !rawError.includes('Unknown argument') &&
    !rawError.includes('C:\\')
  ) {
    return rawError;
  }

  if (rawError.includes('phone') || rawError.includes('already exists')) {
    return 'A staff account with this phone number, email, or employee code already exists.';
  }

  if (rawError.includes('dob') || rawError.includes('Date')) {
    return 'Please check the Date of Birth or Joining Date format.';
  }

  return 'Unable to save staff profile. Please verify the entered details and try again.';
}

export const AddStaffModal: React.FC<AddStaffModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  activeInstituteCode,
}) => {
  useBodyScrollLock(isOpen);
  const { user } = useAuth();
  const theme = getRoleTheme(user?.role);
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  // Step 1: Basic Information & Photo
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [personalEmail, setPersonalEmail] = useState('');
  const [dob, setDob] = useState('');
  const [gender, setGender] = useState('');
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Step 2: Employment Details
  const [employeeCode, setEmployeeCode] = useState('');
  const [designation, setDesignation] = useState('');
  const [department, setDepartment] = useState('');
  const [employmentType, setEmploymentType] = useState('FULL_TIME');
  const [joiningDate, setJoiningDate] = useState(new Date().toISOString().split('T')[0]);
  const [workLocation, setWorkLocation] = useState('');

  // Step 3: Qualifications & Experience
  const [qualificationDegree, setQualificationDegree] = useState('');
  const [qualificationField, setQualificationField] = useState('');
  const [qualificationInstitution, setQualificationInstitution] = useState('');
  const [experienceYears, setExperienceYears] = useState('');

  // Step 4: Account Provisioning
  const [loginEmail, setLoginEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(true);

  // Submission state
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Auto-generate employee code on modal open
  const fetchNextCode = async () => {
    try {
      const res = await apiFetch('/staff/next-code');
      const code = res.data?.employeeCode || res.data?.nextCode;
      if (res.success && code) {
        setEmployeeCode(code);
      }
    } catch (e) {
      // Fallback
      if (activeInstituteCode) {
        setEmployeeCode(`${activeInstituteCode}-EMP-001`);
      }
    }
  };

  const generateStrongPassword = () => {
    const chars = 'abcdefghijkmnpqrstuvwxyz';
    const nums = '23456789';
    const rand = (str: string, len: number) =>
      Array.from({ length: len }, () => str[Math.floor(Math.random() * str.length)]).join('');
    return `Pass#${rand(chars, 3)}${rand(nums, 4)}`;
  };

  useEffect(() => {
    if (isOpen) {
      setStep(1);
      setError(null);
      setFieldErrors({});
      setFullName('');
      setPhone('');
      setPersonalEmail('');
      setDob('');
      setGender('');
      setPhotoFile(null);
      setPhotoPreview(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      setDesignation('');
      setDepartment('');
      setEmploymentType('FULL_TIME');
      setJoiningDate(new Date().toISOString().split('T')[0]);
      setWorkLocation('');
      setQualificationDegree('');
      setQualificationField('');
      setQualificationInstitution('');
      setExperienceYears('');
      setLoginEmail('');
      setPassword(generateStrongPassword());
      fetchNextCode();
    }
  }, [isOpen]);

  const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        setError('Photograph file size must not exceed 5MB.');
        return;
      }
      const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
      if (!allowedTypes.includes(file.type)) {
        setError('Please upload a valid image file (JPG, PNG, or WebP).');
        return;
      }
      setPhotoFile(file);
      setPhotoPreview(URL.createObjectURL(file));
      setError(null);
    }
  };

  const handleRemovePhoto = () => {
    setPhotoFile(null);
    setPhotoPreview(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const clearFieldError = (field: string) => {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  // Sync login email from name/institute when step 1 progresses
  const handleProceedFromStep1 = () => {
    const errors: Record<string, string> = {};
    if (!fullName.trim() || fullName.trim().length < 2) {
      errors.fullName = 'Full name is required (at least 2 characters).';
    }
    if (!isValidPhone10(phone)) {
      errors.phone = 'Enter a valid 10-digit mobile number.';
    }
    if (personalEmail.trim() && !isValidEmail(personalEmail)) {
      errors.personalEmail = 'Enter a valid personal email address.';
    }
    if (dob) {
      const dobDate = new Date(dob);
      const today = new Date();
      if (Number.isNaN(dobDate.getTime()) || dobDate > today) {
        errors.dob = 'Date of birth cannot be in the future.';
      }
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setError(Object.values(errors)[0]);
      return;
    }

    setFieldErrors({});
    setError(null);
    if (!loginEmail) {
      const cleanName = fullName.toLowerCase().replace(/[^a-z0-9]/g, '');
      const domain = activeInstituteCode
        ? `${activeInstituteCode.toLowerCase()}.edu`
        : 'tuitionos.internal';
      setLoginEmail(`${cleanName}@${domain}`);
    }
    setStep(2);
  };

  const handleProceedFromStep2 = () => {
    const errors: Record<string, string> = {};
    if (!employeeCode.trim() || employeeCode.trim().length < 2) {
      errors.employeeCode = 'Employee code is required.';
    }
    if (!designation.trim() || designation.trim().length < 2) {
      errors.designation = 'Designation is required (e.g. Senior Physics Faculty).';
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setError(Object.values(errors)[0]);
      return;
    }

    setFieldErrors({});
    setError(null);
    setStep(3);
  };

  const handleProceedFromStep3 = () => {
    const errors: Record<string, string> = {};
    if (experienceYears.trim()) {
      const yrs = Number(experienceYears);
      if (Number.isNaN(yrs) || yrs < 0 || yrs > 60) {
        errors.experienceYears = 'Experience must be between 0 and 60 years.';
      }
    }
    if (qualificationDegree.trim() && !qualificationInstitution.trim()) {
      errors.qualificationInstitution = 'Please enter the College / University for this qualification.';
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setError(Object.values(errors)[0]);
      return;
    }

    setFieldErrors({});
    setError(null);
    setStep(4);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errors: Record<string, string> = {};
    if (!isRequiredFilled(fullName)) errors.fullName = 'Full name is required.';
    if (!isValidPhone10(phone)) errors.phone = 'Primary Phone Number must be exactly 10 digits.';
    if (!isRequiredFilled(designation)) errors.designation = 'Designation is required.';
    if (!isRequiredFilled(loginEmail) || !isValidEmail(loginEmail)) {
      errors.loginEmail = 'Please enter a valid Portal Login Email address.';
    }
    if (personalEmail.trim() && !isValidEmail(personalEmail)) {
      errors.personalEmail = 'Please enter a valid Personal Email address.';
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setError(Object.values(errors)[0]);
      return;
    }
    setFieldErrors({});

    try {
      setLoading(true);
      setError(null);

      // 1. If photo selected, upload photograph first
      let uploadedPhotoKey: string | null = null;
      if (photoFile) {
        try {
          const photoFormData = new FormData();
          photoFormData.append('photo', photoFile);
          const upRes = await apiFetch('/staff/upload-photo', {
            method: 'POST',
            body: photoFormData,
          });
          if (upRes.success && (upRes.data?.photoStorageKey || upRes.data?.key)) {
            uploadedPhotoKey = upRes.data.photoStorageKey || upRes.data.key;
          }
        } catch (photoErr: any) {
          console.warn('Pre-creation staff photo upload failed, continuing creation:', photoErr);
        }
      }

      // 2. Submit staff creation payload
      const payload = {
        fullName: fullName.trim(),
        email: loginEmail.trim().toLowerCase(),
        phone: phone.trim() || null,
        employeeCode: employeeCode.trim() || null,
        designation: designation.trim(),
        avatarUrl: uploadedPhotoKey,

        // Personal Details
        personalEmail: personalEmail.trim() || null,
        dob: dob || null,
        gender: gender || null,

        // Employment Details
        department: department.trim() || null,
        employmentType,
        joiningDate: joiningDate || null,
        workLocation: workLocation.trim() || null,
      };

      const res = await apiFetch('/staff', {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      const staffObj = res.data?.staff;
      const staffId = staffObj?.id || res.data?.staffId;
      if (res.success && (staffObj || staffId)) {
        const createdStaff: StaffMember = staffObj || {
          id: staffId,
          instituteId: res.data?.institute?.id || '',
          userId: res.data?.user?.id || '',
          employeeCode: res.data?.employeeCode || employeeCode,
          designation,
          qualification: qualificationDegree || null,
          avatarUrl: uploadedPhotoKey,
          createdAt: new Date().toISOString(),
          user: res.data?.user || {
            id: res.data?.user?.id || '',
            fullName,
            email: loginEmail,
            phone: phone || null,
            role: 'STAFF',
            isActive: true,
            mustChangePassword: false,
          },
        };

        if (uploadedPhotoKey) {
          createdStaff.avatarUrl = uploadedPhotoKey;
        }

        // If qualification details provided, save them
        if (qualificationDegree.trim() && qualificationInstitution.trim()) {
          try {
            await apiFetch(`/staff/${createdStaff.id}/qualifications`, {
              method: 'POST',
              body: JSON.stringify({
                degree: qualificationDegree.trim(),
                fieldOfStudy: qualificationField.trim() || null,
                institution: qualificationInstitution.trim(),
              }),
            });
          } catch (e) {
            console.warn('Initial qualification save skipped', e);
          }
        }

        // If experiences provided, save them
        if (experienceYears.trim()) {
          try {
            await apiFetch(`/staff/${createdStaff.id}/experiences`, {
              method: 'POST',
              body: JSON.stringify({
                institution: 'Previous Institute',
                designation: designation.trim(),
                totalYears: parseFloat(experienceYears) || 0,
              }),
            });
          } catch (e) {
            console.warn('Initial experience save skipped', e);
          }
        }

        const generatedPass = res.data?.permanentPassword || res.data?.temporaryPassword || '';
        onSuccess(createdStaff, {
          fullName: createdStaff.user.fullName,
          email: createdStaff.user.email || loginEmail,
          permanentPassword: generatedPass,
          employeeCode: createdStaff.employeeCode || employeeCode,
          instituteCode: activeInstituteCode,
        });

        onClose();
      } else {
        setError(formatUserFriendlyError(res.error));
      }
    } catch (err: any) {
      setError(formatUserFriendlyError(err.message));
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return createPortal(
    <div className="fixed inset-0 z-[9999] bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6 animate-in fade-in duration-200">
      <div className="bg-gradient-to-b from-slate-100 via-[#EEF2F8] to-blue-50/40 rounded-2xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl border border-indigo-200/80 text-slate-900">
        {/* Dark Gradient Header */}
        <div className={`px-6 py-4 bg-gradient-to-r ${theme.darkBgGradient} border-b border-white/10 text-white flex items-center justify-between shrink-0`}>
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center text-sky-300 shadow-lg shrink-0">
              <User className="w-5 h-5" />
            </div>
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/15 border border-white/20 text-sky-200 text-[10px] font-bold uppercase tracking-wider mb-1">
                Step {step} of 4
              </div>
              <h2 className="text-base sm:text-lg font-extrabold text-white tracking-tight">
                Provision New Staff &amp; Faculty
              </h2>
              <p className="text-xs text-slate-200/85">
                Step-by-step profile onboarding and portal account provisioning
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-200 hover:text-white p-2 rounded-xl bg-white/5 hover:bg-white/15 border border-white/10 transition cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Wizard Step Progress (4 Steps) */}
        <div className="px-6 py-3.5 bg-white/90 border-b border-slate-200/80 shrink-0">
          <div className="flex items-center justify-between">
            {[
              { num: 1, label: 'Identity' },
              { num: 2, label: 'Employment' },
              { num: 3, label: 'Qualifications' },
              { num: 4, label: 'Account' },
            ].map((s, idx) => (
              <React.Fragment key={s.num}>
                <div className="flex flex-col items-center">
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-extrabold transition-all ${
                      step === s.num
                        ? 'bg-gradient-to-br from-blue-600 to-indigo-600 text-white ring-4 ring-blue-500/20 shadow-md'
                        : step > s.num
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : 'bg-slate-100 text-slate-500 border border-slate-300'
                    }`}
                  >
                    {step > s.num ? <Check className="w-4 h-4" /> : s.num}
                  </div>
                  <span
                    className={`text-[11px] font-bold mt-1 hidden sm:block ${
                      step === s.num ? 'text-blue-700' : step > s.num ? 'text-emerald-700' : 'text-slate-500'
                    }`}
                  >
                    {s.label}
                  </span>
                </div>
                {idx < 3 && (
                  <div
                    className={`flex-1 h-0.5 mx-2 rounded-full transition-colors ${
                      step > s.num ? 'bg-emerald-500' : 'bg-slate-200'
                    }`}
                  />
                )}
              </React.Fragment>
            ))}
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
        {error && (
          <div className="p-3.5 bg-rose-50 border border-rose-300 text-rose-800 text-xs rounded-xl flex items-start justify-between gap-2.5 shadow-sm animate-in fade-in">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
              <span className="font-semibold leading-relaxed">{error}</span>
            </div>
            <button
              type="button"
              onClick={() => setError(null)}
              className="text-rose-500 hover:text-rose-700 text-xs p-0.5 rounded transition-colors cursor-pointer"
              title="Dismiss error"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Step 1: Basic Identity & Photograph */}
        {step === 1 && (
          <div className="bg-white border border-blue-100 rounded-2xl p-4 sm:p-5 shadow-sm space-y-4">
            {/* Staff Photograph Upload Card */}
            <div className="p-4 rounded-xl bg-gradient-to-r from-slate-50 via-blue-50/40 to-slate-50 border border-slate-200/80 flex flex-col sm:flex-row items-center gap-4">
              <div className="relative shrink-0">
                {photoPreview ? (
                  <div className="relative">
                    <div className="w-20 h-20 rounded-2xl overflow-hidden border-2 border-blue-400 shadow-xs bg-slate-100 flex items-center justify-center shrink-0">
                      <img
                        src={photoPreview}
                        alt="Staff Preview"
                        className="w-full h-full object-cover block"
                        style={{ width: '80px', height: '80px', objectFit: 'cover' }}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleRemovePhoto}
                      className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-rose-600 text-white flex items-center justify-center hover:bg-rose-700 shadow-md transition-colors z-10 cursor-pointer"
                      title="Remove photo"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <div className="w-20 h-20 rounded-2xl bg-blue-50/70 text-blue-600 border-2 border-dashed border-blue-300 flex flex-col items-center justify-center text-center p-2 shrink-0">
                    <Camera className="w-6 h-6 mb-1 text-blue-500" />
                    <span className="text-[10px] font-bold text-blue-700">Photo</span>
                  </div>
                )}
              </div>

              <div className="flex-1 text-center sm:text-left space-y-1 min-w-0">
                <div className="flex items-center justify-center sm:justify-between">
                  <span className="text-xs font-extrabold text-slate-900">
                    Staff Photograph <span className="text-slate-500 font-medium">(Optional)</span>
                  </span>
                  {photoFile && (
                    <span className="hidden sm:inline-flex text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                      Photo attached
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-600">
                  Upload JPG, PNG or WebP portrait for staff directory and portal profile (Max 5MB)
                </p>
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1">
                  <label className="cursor-pointer px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-xs font-bold shadow-sm transition inline-flex items-center gap-1.5">
                    <Camera className="w-3.5 h-3.5" />
                    <span>{photoPreview ? 'Change Photo' : 'Upload Photo'}</span>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={handlePhotoSelect}
                    />
                  </label>
                  {photoPreview && (
                    <button
                      type="button"
                      onClick={handleRemovePhoto}
                      className="text-xs text-rose-700 hover:text-rose-800 font-semibold px-2 py-1 cursor-pointer"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1.5">
                Full Name <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                autoFocus
                required
                value={fullName}
                onChange={(e) => {
                  setFullName(e.target.value);
                  clearFieldError('fullName');
                }}
                placeholder="e.g. Dr. Rajesh Sharma / Prof. Anita Verma"
                className={`w-full rounded-xl px-3.5 py-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 transition ${
                  fieldErrors.fullName
                    ? 'bg-rose-50/40 border border-rose-400 focus:ring-rose-500/20'
                    : 'bg-slate-50/80 focus:bg-white border border-slate-200 focus:border-blue-500 focus:ring-blue-500/20'
                }`}
              />
              {fieldErrors.fullName && (
                <p className="text-[11px] font-semibold text-rose-600 mt-1">{fieldErrors.fullName}</p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1.5">
                  Primary Phone Number <span className="text-rose-500">*</span>
                </label>
                <input
                  type="tel"
                  inputMode="numeric"
                  required
                  maxLength={10}
                  pattern="\d{10}"
                  title="Enter a valid 10-digit phone number (numbers only)"
                  value={phone}
                  onChange={(e) => {
                    setPhone(sanitizePhone10(e.target.value));
                    clearFieldError('phone');
                  }}
                  placeholder="10-digit mobile number"
                  className={`w-full rounded-xl px-3.5 py-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 transition ${
                    fieldErrors.phone
                      ? 'bg-rose-50/40 border border-rose-400 focus:ring-rose-500/20'
                      : 'bg-slate-50/80 focus:bg-white border border-slate-200 focus:border-blue-500 focus:ring-blue-500/20'
                  }`}
                />
                {fieldErrors.phone && (
                  <p className="text-[11px] font-semibold text-rose-600 mt-1">{fieldErrors.phone}</p>
                )}
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1.5">
                  Personal Email (Optional)
                </label>
                <input
                  type="email"
                  value={personalEmail}
                  onChange={(e) => {
                    setPersonalEmail(e.target.value);
                    clearFieldError('personalEmail');
                  }}
                  placeholder="e.g. faculty.personal@gmail.com"
                  className={`w-full rounded-xl px-3.5 py-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 transition ${
                    fieldErrors.personalEmail
                      ? 'bg-rose-50/40 border border-rose-400 focus:ring-rose-500/20'
                      : 'bg-slate-50/80 focus:bg-white border border-slate-200 focus:border-blue-500 focus:ring-blue-500/20'
                  }`}
                />
                {fieldErrors.personalEmail && (
                  <p className="text-[11px] font-semibold text-rose-600 mt-1">{fieldErrors.personalEmail}</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1.5">
                  Date of Birth
                </label>
                <input
                  type="date"
                  value={dob}
                  onChange={(e) => {
                    setDob(e.target.value);
                    clearFieldError('dob');
                  }}
                  className={`w-full rounded-xl px-3.5 py-2.5 text-xs text-slate-900 focus:outline-none focus:ring-2 transition ${
                    fieldErrors.dob
                      ? 'bg-rose-50/40 border border-rose-400 focus:ring-rose-500/20'
                      : 'bg-slate-50/80 focus:bg-white border border-slate-200 focus:border-blue-500 focus:ring-blue-500/20'
                  }`}
                />
                {fieldErrors.dob && (
                  <p className="text-[11px] font-semibold text-rose-600 mt-1">{fieldErrors.dob}</p>
                )}
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1.5">
                  Gender
                </label>
                <select
                  value={gender}
                  onChange={(e) => setGender(e.target.value)}
                  className="w-full bg-slate-50/80 focus:bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition"
                >
                  <option value="">Select Gender</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {/* Step 2: Employment Details */}
        {step === 2 && (
          <div className="bg-white border border-blue-100 rounded-2xl p-4 sm:p-5 shadow-sm space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-bold text-slate-800">
                    Employee Code <span className="text-rose-500">*</span>
                  </label>
                  <button
                    type="button"
                    onClick={fetchNextCode}
                    className="text-[11px] font-bold text-blue-600 hover:text-blue-800 flex items-center gap-1 cursor-pointer"
                  >
                    <RefreshCw className="w-3 h-3" /> Regenerate
                  </button>
                </div>
                <input
                  type="text"
                  required
                  value={employeeCode}
                  onChange={(e) => {
                    setEmployeeCode(e.target.value);
                    clearFieldError('employeeCode');
                  }}
                  placeholder="e.g. APEX-EMP-001"
                  className={`w-full rounded-xl px-3.5 py-2.5 text-xs font-mono font-bold text-slate-900 focus:outline-none focus:ring-2 transition ${
                    fieldErrors.employeeCode
                      ? 'bg-rose-50/40 border border-rose-400 focus:ring-rose-500/20'
                      : 'bg-slate-50/80 focus:bg-white border border-slate-200 focus:border-blue-500 focus:ring-blue-500/20'
                  }`}
                />
                {fieldErrors.employeeCode && (
                  <p className="text-[11px] font-semibold text-rose-600 mt-1">{fieldErrors.employeeCode}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1.5">
                  Designation / Primary Role <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={designation}
                  onChange={(e) => {
                    setDesignation(e.target.value);
                    clearFieldError('designation');
                  }}
                  placeholder="e.g. Senior Physics Faculty"
                  className={`w-full rounded-xl px-3.5 py-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 transition ${
                    fieldErrors.designation
                      ? 'bg-rose-50/40 border border-rose-400 focus:ring-rose-500/20'
                      : 'bg-slate-50/80 focus:bg-white border border-slate-200 focus:border-blue-500 focus:ring-blue-500/20'
                  }`}
                />
                {fieldErrors.designation && (
                  <p className="text-[11px] font-semibold text-rose-600 mt-1">{fieldErrors.designation}</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1.5">
                  Academic Department
                </label>
                <input
                  type="text"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  placeholder="e.g. Science / Mathematics"
                  className="w-full bg-slate-50/80 focus:bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1.5">
                  Employment Type
                </label>
                <select
                  value={employmentType}
                  onChange={(e) => setEmploymentType(e.target.value)}
                  className="w-full bg-slate-50/80 focus:bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition"
                >
                  <option value="FULL_TIME">Full Time</option>
                  <option value="PART_TIME">Part Time</option>
                  <option value="CONTRACT">Contract</option>
                  <option value="VISITING">Visiting Faculty</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1.5">
                  Joining Date
                </label>
                <input
                  type="date"
                  value={joiningDate}
                  onChange={(e) => setJoiningDate(e.target.value)}
                  className="w-full bg-slate-50/80 focus:bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1.5">
                  Work Location / Campus
                </label>
                <div className="relative">
                  <Building className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="text"
                    value={workLocation}
                    onChange={(e) => setWorkLocation(e.target.value)}
                    placeholder="e.g. Main Campus / South Block"
                    className="w-full bg-slate-50/80 focus:bg-white border border-slate-200 rounded-xl pl-9 pr-3.5 py-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Step 3: Qualifications & Initial Experience */}
        {step === 3 && (
          <div className="bg-white border border-blue-100 rounded-2xl p-4 sm:p-5 shadow-sm space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1.5">
                Highest Degree / Qualification
              </label>
              <input
                type="text"
                value={qualificationDegree}
                onChange={(e) => setQualificationDegree(e.target.value)}
                placeholder="e.g. M.Sc, M.Phil, Ph.D, B.Ed"
                className="w-full bg-slate-50/80 focus:bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1.5">
                  Field of Study / Specialization
                </label>
                <input
                  type="text"
                  value={qualificationField}
                  onChange={(e) => setQualificationField(e.target.value)}
                  placeholder="e.g. Theoretical Physics / Pure Mathematics"
                  className="w-full bg-slate-50/80 focus:bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1.5">
                  College / University
                </label>
                <input
                  type="text"
                  value={qualificationInstitution}
                  onChange={(e) => {
                    setQualificationInstitution(e.target.value);
                    clearFieldError('qualificationInstitution');
                  }}
                  placeholder="e.g. University of Madras"
                  className={`w-full rounded-xl px-3.5 py-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 transition ${
                    fieldErrors.qualificationInstitution
                      ? 'bg-rose-50/40 border border-rose-400 focus:ring-rose-500/20'
                      : 'bg-slate-50/80 focus:bg-white border border-slate-200 focus:border-blue-500 focus:ring-blue-500/20'
                  }`}
                />
                {fieldErrors.qualificationInstitution && (
                  <p className="text-[11px] font-semibold text-rose-600 mt-1">{fieldErrors.qualificationInstitution}</p>
                )}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1.5">
                Prior Teaching Experience (Total Years)
              </label>
              <input
                type="number"
                min="0"
                max="60"
                step="0.5"
                value={experienceYears}
                onChange={(e) => {
                  setExperienceYears(e.target.value);
                  clearFieldError('experienceYears');
                }}
                placeholder="e.g. 5"
                className={`w-full rounded-xl px-3.5 py-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 transition ${
                  fieldErrors.experienceYears
                    ? 'bg-rose-50/40 border border-rose-400 focus:ring-rose-500/20'
                    : 'bg-slate-50/80 focus:bg-white border border-slate-200 focus:border-blue-500 focus:ring-blue-500/20'
                }`}
              />
              {fieldErrors.experienceYears && (
                <p className="text-[11px] font-semibold text-rose-600 mt-1">{fieldErrors.experienceYears}</p>
              )}
              <span className="text-[11px] text-slate-500 mt-1.5 block">
                Additional qualifications, past jobs, and certificates can be added later in the staff profile.
              </span>
            </div>
          </div>
        )}

        {/* Step 4: Account Provisioning & Permanent Password */}
        {step === 4 && (
          <div className="bg-white border border-blue-100 rounded-2xl p-4 sm:p-5 shadow-sm space-y-4">
            <div className="p-4 bg-gradient-to-r from-slate-50 via-blue-50/50 to-slate-50 border border-slate-200/80 rounded-xl flex items-center gap-4">
              {photoPreview ? (
                <div className="w-14 h-14 rounded-2xl overflow-hidden border-2 border-blue-400 shadow-xs bg-slate-100 shrink-0">
                  <img
                    src={photoPreview}
                    alt="Staff Thumbnail"
                    className="w-full h-full object-cover block"
                    style={{ width: '56px', height: '56px', objectFit: 'cover' }}
                  />
                </div>
              ) : (
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white font-bold text-sm flex items-center justify-center shadow-sm shrink-0">
                  {fullName.slice(0, 2).toUpperCase() || 'ST'}
                </div>
              )}
              <div className="flex-1 grid grid-cols-2 gap-2 text-xs">
                <div>
                  <span className="text-slate-500">Name:</span>{' '}
                  <span className="font-bold text-slate-900">{fullName}</span>
                </div>
                <div>
                  <span className="text-slate-500">Code:</span>{' '}
                  <span className="font-mono font-bold text-blue-700">{employeeCode}</span>
                </div>
                <div>
                  <span className="text-slate-500">Role:</span>{' '}
                  <span className="font-semibold text-slate-900">{designation}</span>
                </div>
                <div>
                  <span className="text-slate-500">Department:</span>{' '}
                  <span className="font-semibold text-slate-900">{department || 'General'}</span>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1.5">
                Portal Login Email <span className="text-rose-500">*</span>
              </label>
              <input
                type="email"
                required
                value={loginEmail}
                onChange={(e) => {
                  setLoginEmail(e.target.value);
                  clearFieldError('loginEmail');
                }}
                placeholder="faculty@institute.edu"
                className={`w-full rounded-xl px-3.5 py-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 transition ${
                  fieldErrors.loginEmail
                    ? 'bg-rose-50/40 border border-rose-400 focus:ring-rose-500/20'
                    : 'bg-slate-50/80 focus:bg-white border border-slate-200 focus:border-blue-500 focus:ring-blue-500/20'
                }`}
              />
              {fieldErrors.loginEmail && (
                <p className="text-[11px] font-semibold text-rose-600 mt-1">{fieldErrors.loginEmail}</p>
              )}
              <span className="text-[11px] text-slate-500 mt-1.5 block">
                This will be the employee&apos;s username for web &amp; mobile app login.
              </span>
            </div>

            <div className="bg-emerald-50/80 border border-emerald-200 rounded-xl p-3.5 flex items-start gap-2.5 text-xs text-emerald-950">
              <Key className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <div className="font-bold">Auto-Generated Staff Password</div>
                <div className="text-[11px] text-emerald-800 mt-0.5">
                  A secure login password will be automatically generated upon staff creation and shown on the credentials card. The staff member or admin can change it anytime later.
                </div>
              </div>
            </div>
          </div>
        )}
        </div>

        {/* Sticky Footer Navigation Buttons */}
        <div className="px-6 py-4 bg-white/95 backdrop-blur-sm border-t border-slate-200/80 flex items-center justify-between shrink-0">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => {
                setError(null);
                setFieldErrors({});
                setStep((prev) => (prev - 1) as any);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 transition cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" /> Back
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 transition cursor-pointer"
            >
              Cancel
            </button>
          )}

          {step < 4 ? (
            <button
              type="button"
              onClick={() => {
                if (step === 1) handleProceedFromStep1();
                else if (step === 2) handleProceedFromStep2();
                else if (step === 3) handleProceedFromStep3();
              }}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-xs font-bold rounded-xl shadow-md shadow-blue-700/25 transition-all cursor-pointer"
            >
              <span>Continue</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              disabled={loading}
              onClick={handleSubmit}
              className="inline-flex items-center gap-2 px-6 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-xs font-bold rounded-xl shadow-md shadow-blue-700/25 transition-all disabled:opacity-50 cursor-pointer"
            >
              {loading && <RefreshCw className="w-4 h-4 animate-spin" />}
              <span>Create Staff Member</span>
            </button>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};
