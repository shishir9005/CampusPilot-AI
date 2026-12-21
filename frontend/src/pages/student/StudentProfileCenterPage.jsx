import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Download,
  Eye,
  EyeOff,
  FileUp,
  Lock,
  Plus,
  Save,
  ShieldAlert,
  Trash2,
  Upload,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { authService, studentProfileApi } from '../../services/domainServices';
import { extractApiError, formatDate, formatDateTime, formatFileSize } from '../../utils/formatters';
import {
  GlassBadge,
  GlassButton,
  GlassCard,
  GlassInput,
  GlassLoadingIndicator,
  GlassModal,
  GlassTabBar,
} from '../../components/glass';
import { SecureAvatar } from '../../components/common/SecureAvatar';
import { ProfilePhotoCropModal } from '../../components/common/ProfilePhotoCropModal';

const TABS = [
  { value: 'overview', label: 'Overview' },
  { value: 'personal', label: 'Personal' },
  { value: 'passport', label: 'Passport' },
  { value: 'visa', label: 'Visa & Permit' },
  { value: 'addresses', label: 'Addresses' },
  { value: 'emergency', label: 'Emergency' },
  { value: 'academic', label: 'Academic' },
  { value: 'accommodation', label: 'Housing' },
  { value: 'insurance', label: 'Insurance' },
  { value: 'documents', label: 'Documents' },
  { value: 'history', label: 'History' },
  { value: 'password', label: 'Password' },
];

const DOC_CATEGORIES = [
  { key: 'PROFILE_PHOTO', label: 'Profile Photo' },
  { key: 'PASSPORT', label: 'Passport Bio Page' },
  { key: 'VISA', label: 'Visa' },
  { key: 'RESIDENCE_PERMIT', label: 'Residence Permit' },
  { key: 'STUDENT_ID', label: 'Student ID Card' },
  { key: 'ADMISSION_LETTER', label: 'Admission Letter' },
  { key: 'ADDRESS_REGISTRATION', label: 'PSB Address Registration' },
  { key: 'INSURANCE', label: 'Medical Insurance' },
  { key: 'OTHER', label: 'Other Documents' },
];

const DOC_BADGE_MAP = {
  PENDING_VERIFICATION: { status: 'PENDING', label: 'Pending Verification' },
  VERIFIED: { status: 'APPROVED', label: 'Verified' },
  REJECTED: { status: 'REJECTED', label: 'Rejected' },
  EXPIRED: { status: 'URGENT', label: 'Expired' },
  NOT_UPLOADED: { status: 'NORMAL', label: 'Not Uploaded' },
};

export function StudentProfileCenterPage() {
  const { user, refreshProfile } = useAuth();
  const toast = useToast();
  const photoInputRef = useRef(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const urlTab = searchParams.get('tab');

  const [tab, setTabState] = useState(
    TABS.some((t) => t.value === urlTab) ? urlTab : 'overview'
  );
  const setTab = (next) => {
    setTabState(next);
    if (next === 'overview') setSearchParams({}, { replace: true });
    else setSearchParams({ tab: next }, { replace: true });
  };

  useEffect(() => {
    if (urlTab && TABS.some((t) => t.value === urlTab)) {
      setTabState(urlTab);
    } else if (!urlTab) {
      setTabState('overview');
    }
  }, [urlTab]);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [revealSensitive, setRevealSensitive] = useState(false);
  const [saving, setSaving] = useState(false);

  // Photo crop modal
  const [cropFile, setCropFile] = useState(null);
  const [photoUploading, setPhotoUploading] = useState(false);

  // Forms state
  const [personal, setPersonal] = useState({});
  const [passport, setPassport] = useState({});
  const [visa, setVisa] = useState({});
  const [presentAddr, setPresentAddr] = useState({});
  const [permAddr, setPermAddr] = useState({});
  const [academic, setAcademic] = useState({});
  const [accommodation, setAccommodation] = useState({});
  const [insurance, setInsurance] = useState({});
  const [pwForm, setPwForm] = useState({ current_password: '', new_password: '', new_password_confirm: '' });

  // Emergency contact modal
  const [ecOpen, setEcOpen] = useState(false);
  const [ecForm, setEcForm] = useState({
    full_name: '', relationship: '', country: '', phone_country_code: '+86',
    primary_phone: '', alternative_phone: '', email: '', full_address: '', is_primary: false,
  });

  // Document upload modal & preview modal
  const [uploadCat, setUploadCat] = useState('PASSPORT');
  const [uploadFile, setUploadFile] = useState(null);
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadExpiry, setUploadExpiry] = useState('');
  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploadingDoc, setUploadingDoc] = useState(false);
  const [previewDoc, setPreviewDoc] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');

  const load = useCallback(async (reveal = revealSensitive) => {
    setLoading(true);
    try {
      const res = await studentProfileApi.getMe(reveal);
      setData(res);
      setPersonal(res.personal || {});
      setPassport(res.passport || {});
      setVisa(res.visa || {});
      setPresentAddr(res.addresses?.PRESENT_CHINA || { country: 'China' });
      setPermAddr(res.addresses?.PERMANENT_HOME || {});
      setAcademic(res.academic || {});
      setAccommodation(res.accommodation || {});
      setInsurance(res.insurance || {});
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to load profile.'));
    } finally {
      setLoading(false);
    }
  }, [revealSensitive]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    load(revealSensitive);
  }, [revealSensitive]); // eslint-disable-line react-hooks/exhaustive-deps

  const saveSection = async (section, payload, label) => {
    setSaving(true);
    try {
      await studentProfileApi.updateSection(section, payload);
      await refreshProfile();
      await load(revealSensitive);
      toast.success(`${label} saved.`);
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setSaving(false);
    }
  };

  const handlePhotoConfirm = async (blob) => {
    setPhotoUploading(true);
    try {
      await studentProfileApi.uploadPhoto(blob, 'avatar.jpg');
      await refreshProfile();
      await load(revealSensitive);
      setCropFile(null);
      toast.success('Profile picture updated!');
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setPhotoUploading(false);
    }
  };

  const handleRemovePhoto = async () => {
    if (!window.confirm('Remove your profile picture?')) return;
    try {
      await studentProfileApi.removePhoto();
      await refreshProfile();
      await load(revealSensitive);
      toast.success('Profile picture removed.');
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  const handleUploadDocument = async (e) => {
    e.preventDefault();
    if (!uploadFile) {
      toast.error('Please select a file.');
      return;
    }
    setUploadingDoc(true);
    try {
      await studentProfileApi.uploadDocument(uploadCat, uploadFile, {
        title: uploadTitle,
        expiration_date: uploadExpiry,
      });
      setUploadOpen(false);
      setUploadFile(null);
      setUploadTitle('');
      setUploadExpiry('');
      await load(revealSensitive);
      toast.success('Document uploaded securely (Pending Verification).');
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setUploadingDoc(false);
    }
  };

  const handlePreviewDoc = async (doc) => {
    try {
      const blob = await studentProfileApi.fetchProtectedBlob(doc.download_endpoint);
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setPreviewUrl(URL.createObjectURL(blob));
      setPreviewDoc(doc);
    } catch (err) {
      toast.error(extractApiError(err, 'Could not load protected document.'));
    }
  };

  const handleDownloadDoc = async (doc) => {
    try {
      const blob = await studentProfileApi.fetchProtectedBlob(`${doc.download_endpoint}?download=1`);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = doc.original_name;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  const handleDeleteDoc = async (doc) => {
    if (!window.confirm(`Delete "${doc.original_name}"?`)) return;
    try {
      await studentProfileApi.deleteDocument(doc.id);
      await load(revealSensitive);
      toast.success('Document deleted.');
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  const handleAddContact = async (e) => {
    e.preventDefault();
    try {
      await studentProfileApi.addEmergencyContact(ecForm);
      setEcOpen(false);
      setEcForm({
        full_name: '', relationship: '', country: '', phone_country_code: '+86',
        primary_phone: '', alternative_phone: '', email: '', full_address: '', is_primary: false,
      });
      await load(revealSensitive);
      toast.success('Emergency contact added.');
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (pwForm.new_password !== pwForm.new_password_confirm) {
      toast.error('New passwords do not match.');
      return;
    }
    setSaving(true);
    try {
      await authService.changePassword(pwForm);
      setPwForm({ current_password: '', new_password: '', new_password_confirm: '' });
      toast.success('Password updated successfully.');
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setSaving(false);
    }
  };

  if (loading && !data) return <GlassLoadingIndicator label="Loading your student profile..." />;

  const comp = data?.completion || { percentage: 0, sections: [], missing_documents: [], expiring_alerts: [] };
  const docs = data?.documents || [];
  const docByCategory = Object.fromEntries(docs.map((d) => [d.category, d]));
  const displayName = personal.full_legal_name || user?.full_name || user?.username;

  return (
    <div className="space-y-5 max-w-6xl">
      {/* Header Profile & Photo Card */}
      <GlassCard>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-5">
            <div className="relative">
              <SecureAvatar name={displayName} photoEndpoint={user?.avatar_url || personal.photo_endpoint} size="xl" />
              <button
                type="button"
                onClick={() => photoInputRef.current?.click()}
                className="absolute -bottom-1 -right-1 w-8 h-8 rounded-full glass-elevated flex items-center justify-center hover:scale-105 transition"
                title="Upload profile picture"
                aria-label="Upload profile picture"
              >
                <Camera className="w-4 h-4" style={{ color: 'var(--accent-primary)' }} />
              </button>
              <input
                ref={photoInputRef}
                type="file"
                accept=".jpg,.jpeg,.png,.webp"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) setCropFile(f);
                  e.target.value = '';
                }}
              />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-page-title">{displayName}</h2>
                <GlassBadge status={user?.role} />
              </div>
              <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
                {user?.email} {academic.university_student_id ? `· ID: ${academic.university_student_id}` : ''}
              </p>
              <div className="flex flex-wrap items-center gap-2 mt-3">
                <GlassButton size="sm" variant="secondary" onClick={() => photoInputRef.current?.click()}>
                  <Upload className="w-3.5 h-3.5" /> {personal.has_profile_photo ? 'Replace Photo' : 'Upload Photo'}
                </GlassButton>
                {personal.has_profile_photo && (
                  <GlassButton size="sm" variant="ghost" onClick={handleRemovePhoto}>
                    <Trash2 className="w-3.5 h-3.5" /> Remove
                  </GlassButton>
                )}
              </div>
            </div>
          </div>

          {/* Profile Completion Ring/Bar */}
          <div className="w-full md:w-72 glass-subtle rounded-2xl p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                Profile Completion
              </span>
              <span className="text-sm font-bold" style={{ color: 'var(--accent-primary)' }}>
                {comp.percentage}%
              </span>
            </div>
            <div className="w-full h-2.5 rounded-full overflow-hidden" style={{ background: 'rgba(148,163,184,0.22)' }}>
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{ width: `${comp.percentage}%`, background: 'var(--accent-gradient)' }}
              />
            </div>
            <p className="text-[11px] mt-2" style={{ color: 'var(--text-muted)' }}>
              {comp.completed_sections}/{comp.total_sections} required sections complete
              {comp.pending_documents > 0 ? ` · ${comp.pending_documents} pending verification` : ''}
            </p>
          </div>
        </div>

        {/* Expiration Alerts */}
        {comp.expiring_alerts?.length > 0 && (
          <div className="mt-5 space-y-2">
            {comp.expiring_alerts.map((al) => (
              <div key={al.doc_type} className="flex items-center gap-2.5 px-4 py-2.5 rounded-2xl bg-amber-500/15 border border-amber-400/30 text-xs">
                <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
                <span>
                  <strong>{al.label}</strong>{' '}
                  {al.is_expired ? `expired on ${al.expiration_date}` : `expires in ${al.days_remaining} day(s) (${al.expiration_date})`}. Please renew and upload the updated document.
                </span>
              </div>
            ))}
          </div>
        )}
      </GlassCard>

      {/* Navigation Tabs */}
      <GlassTabBar tabs={TABS} activeValue={tab} onChange={setTab} />

      {/* OVERVIEW */}
      {tab === 'overview' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {comp.sections.map((s) => (
            <GlassCard key={s.key} interactive onClick={() => setTab(s.key === 'present_address' || s.key === 'permanent_address' ? 'addresses' : s.key)}>
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold">{s.label}</span>
                {s.complete ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
                ) : (
                  <GlassBadge status="PENDING" label="Incomplete" />
                )}
              </div>
              <p className="text-xs mt-1.5" style={{ color: 'var(--text-muted)' }}>
                {s.complete ? 'All required details saved.' : 'Click to complete required fields.'}
              </p>
            </GlassCard>
          ))}
        </div>
      )}

      {/* PERSONAL */}
      {tab === 'personal' && (
        <GlassCard header={<h3 className="text-section-heading">Personal Information</h3>}>
          <form onSubmit={(e) => { e.preventDefault(); saveSection('personal', personal, 'Personal information'); }} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <GlassInput label="Full Legal Name *" value={personal.full_legal_name || ''} onChange={(e) => setPersonal({ ...personal, full_legal_name: e.target.value })} />
            <GlassInput label="First Name" value={personal.first_name || ''} onChange={(e) => setPersonal({ ...personal, first_name: e.target.value })} />
            <GlassInput label="Middle Name" value={personal.middle_name || ''} onChange={(e) => setPersonal({ ...personal, middle_name: e.target.value })} />
            <GlassInput label="Last Name" value={personal.last_name || ''} onChange={(e) => setPersonal({ ...personal, last_name: e.target.value })} />
            <GlassInput label="Chinese Name (Optional)" value={personal.chinese_name || ''} onChange={(e) => setPersonal({ ...personal, chinese_name: e.target.value })} />
            <GlassInput label="Gender" type="select" value={personal.gender || ''} onChange={(e) => setPersonal({ ...personal, gender: e.target.value })} options={[{ value: '', label: 'Select...' }, { value: 'MALE', label: 'Male' }, { value: 'FEMALE', label: 'Female' }, { value: 'OTHER', label: 'Other' }, { value: 'PREFER_NOT_TO_SAY', label: 'Prefer not to say' }]} />
            <GlassInput label="Date of Birth" type="date" value={personal.date_of_birth || ''} onChange={(e) => setPersonal({ ...personal, date_of_birth: e.target.value || null })} />
            <GlassInput label="Nationality *" value={personal.nationality || ''} onChange={(e) => setPersonal({ ...personal, nationality: e.target.value })} />
            <GlassInput label="Country of Birth" value={personal.country_of_birth || ''} onChange={(e) => setPersonal({ ...personal, country_of_birth: e.target.value })} />
            <GlassInput label="Place of Birth" value={personal.place_of_birth || ''} onChange={(e) => setPersonal({ ...personal, place_of_birth: e.target.value })} />
            <GlassInput label="Marital Status (Optional)" type="select" value={personal.marital_status || ''} onChange={(e) => setPersonal({ ...personal, marital_status: e.target.value })} options={[{ value: '', label: 'Select...' }, { value: 'SINGLE', label: 'Single' }, { value: 'MARRIED', label: 'Married' }, { value: 'OTHER', label: 'Other' }]} />
            <GlassInput label="Preferred Language" value={personal.preferred_language || ''} onChange={(e) => setPersonal({ ...personal, preferred_language: e.target.value })} />
            <GlassInput label="Alternative Email" type="email" value={personal.alternative_email || ''} onChange={(e) => setPersonal({ ...personal, alternative_email: e.target.value })} />
            <GlassInput label="Phone Country Code" value={personal.phone_country_code || '+86'} onChange={(e) => setPersonal({ ...personal, phone_country_code: e.target.value })} />
            <GlassInput label="Primary Phone *" value={personal.primary_phone || ''} onChange={(e) => setPersonal({ ...personal, primary_phone: e.target.value })} />
            <GlassInput label="Alternative Phone" value={personal.alternative_phone || ''} onChange={(e) => setPersonal({ ...personal, alternative_phone: e.target.value })} />
            <GlassInput label="WeChat ID (Optional)" value={personal.wechat_id || ''} onChange={(e) => setPersonal({ ...personal, wechat_id: e.target.value })} />
            <div className="sm:col-span-2 lg:col-span-3 flex justify-end pt-2">
              <GlassButton type="submit" loading={saving}><Save className="w-4 h-4" /> Save Personal Info</GlassButton>
            </div>
          </form>
        </GlassCard>
      )}

      {/* PASSPORT */}
      {tab === 'passport' && (
        <GlassCard
          header={
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-section-heading">Passport &amp; Identity Information</h3>
              <GlassButton variant="secondary" size="sm" onClick={() => setRevealSensitive((r) => !r)}>
                {revealSensitive ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                {revealSensitive ? 'Mask Number' : 'Reveal Number'}
              </GlassButton>
            </div>
          }
        >
          <div className="mb-4 flex items-start gap-2.5 p-3.5 rounded-2xl glass-subtle text-xs" style={{ color: 'var(--text-secondary)' }}>
            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" style={{ color: 'var(--accent-primary)' }} />
            <span>Sensitive identity numbers are masked by default and stored in private authenticated storage. Only you and authorized International Office officers can access full passport records.</span>
          </div>
          <form onSubmit={(e) => { e.preventDefault(); saveSection('passport', passport, 'Passport information'); }} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <GlassInput label="Passport Number" value={passport.passport_number || ''} onChange={(e) => setPassport({ ...passport, passport_number: e.target.value })} placeholder="Enter to set or update" />
            <GlassInput label="Passport Type" type="select" value={passport.passport_type || 'ORDINARY'} onChange={(e) => setPassport({ ...passport, passport_type: e.target.value })} options={[{ value: 'ORDINARY', label: 'Ordinary' }, { value: 'OFFICIAL', label: 'Official' }, { value: 'DIPLOMATIC', label: 'Diplomatic' }, { value: 'SERVICE', label: 'Service' }, { value: 'OTHER', label: 'Other' }]} />
            <GlassInput label="Issuing Country" value={passport.issuing_country || ''} onChange={(e) => setPassport({ ...passport, issuing_country: e.target.value })} />
            <GlassInput label="Place of Issue" value={passport.place_of_issue || ''} onChange={(e) => setPassport({ ...passport, place_of_issue: e.target.value })} />
            <GlassInput label="Issue Date" type="date" value={passport.issue_date || ''} onChange={(e) => setPassport({ ...passport, issue_date: e.target.value || null })} />
            <GlassInput label="Expiration Date" type="date" value={passport.expiration_date || ''} onChange={(e) => setPassport({ ...passport, expiration_date: e.target.value || null })} />
            <div className="sm:col-span-2 lg:col-span-3 flex flex-wrap justify-between gap-2 pt-2">
              <GlassButton variant="secondary" onClick={() => { setUploadCat('PASSPORT'); setUploadOpen(true); }}>
                <FileUp className="w-4 h-4" /> Upload Passport Bio Page
              </GlassButton>
              <GlassButton type="submit" loading={saving}><Save className="w-4 h-4" /> Save Passport Info</GlassButton>
            </div>
          </form>
        </GlassCard>
      )}

      {/* VISA */}
      {tab === 'visa' && (
        <GlassCard header={<h3 className="text-section-heading">Visa &amp; Residence Permit Information</h3>}>
          <p className="text-[11px] mb-4" style={{ color: 'var(--text-muted)' }}>
            Informational record only — CampusPilot AI is a university service portal and does not issue legal immigration determinations.
          </p>
          <form onSubmit={(e) => { e.preventDefault(); saveSection('visa', visa, 'Visa & residence information'); }} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <GlassInput label="Visa Category" type="select" value={visa.visa_category || 'X1'} onChange={(e) => setVisa({ ...visa, visa_category: e.target.value })} options={[{ value: 'X1', label: 'X1 (Long-term Study)' }, { value: 'X2', label: 'X2 (Short-term Study)' }, { value: 'OTHER', label: 'Other' }]} />
            <GlassInput label="Visa Number" value={visa.visa_number || ''} onChange={(e) => setVisa({ ...visa, visa_number: e.target.value })} />
            <GlassInput label="Permitted Entries" value={visa.permitted_entries || ''} onChange={(e) => setVisa({ ...visa, permitted_entries: e.target.value })} placeholder="Single / Multiple" />
            <GlassInput label="Visa Issue Date" type="date" value={visa.visa_issue_date || ''} onChange={(e) => setVisa({ ...visa, visa_issue_date: e.target.value || null })} />
            <GlassInput label="Visa Expiration Date" type="date" value={visa.visa_expiration_date || ''} onChange={(e) => setVisa({ ...visa, visa_expiration_date: e.target.value || null })} />
            <GlassInput label="Entry Date to China" type="date" value={visa.entry_date || ''} onChange={(e) => setVisa({ ...visa, entry_date: e.target.value || null })} />
            <GlassInput label="Residence Permit Number" value={visa.residence_permit_number || ''} onChange={(e) => setVisa({ ...visa, residence_permit_number: e.target.value })} />
            <GlassInput label="Permit Issue Date" type="date" value={visa.residence_permit_issue_date || ''} onChange={(e) => setVisa({ ...visa, residence_permit_issue_date: e.target.value || null })} />
            <GlassInput label="Permit Expiration Date" type="date" value={visa.residence_permit_expiration_date || ''} onChange={(e) => setVisa({ ...visa, residence_permit_expiration_date: e.target.value || null })} />
            <div className="sm:col-span-2 lg:col-span-3">
              <GlassInput label="Current Immigration Status Note" value={visa.current_immigration_status || ''} onChange={(e) => setVisa({ ...visa, current_immigration_status: e.target.value })} placeholder="e.g. Valid Student Residence Permit" />
            </div>
            <div className="sm:col-span-2 lg:col-span-3 flex flex-wrap justify-between gap-2 pt-2">
              <div className="flex flex-wrap gap-2">
                <GlassButton variant="secondary" size="sm" onClick={() => { setUploadCat('VISA'); setUploadOpen(true); }}><FileUp className="w-3.5 h-3.5" /> Upload Visa</GlassButton>
                <GlassButton variant="secondary" size="sm" onClick={() => { setUploadCat('RESIDENCE_PERMIT'); setUploadOpen(true); }}><FileUp className="w-3.5 h-3.5" /> Upload Permit</GlassButton>
              </div>
              <GlassButton type="submit" loading={saving}><Save className="w-4 h-4" /> Save Visa Info</GlassButton>
            </div>
          </form>
        </GlassCard>
      )}

      {/* ADDRESSES */}
      {tab === 'addresses' && (
        <div className="space-y-5">
          <GlassCard header={<h3 className="text-section-heading">Present Address in China</h3>}>
            <form onSubmit={(e) => { e.preventDefault(); saveSection('present-address', presentAddr, 'Present address'); }} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <GlassInput label="Province" value={presentAddr.province_or_state || ''} onChange={(e) => setPresentAddr({ ...presentAddr, province_or_state: e.target.value })} />
              <GlassInput label="City" value={presentAddr.city || ''} onChange={(e) => setPresentAddr({ ...presentAddr, city: e.target.value })} />
              <GlassInput label="District" value={presentAddr.district || ''} onChange={(e) => setPresentAddr({ ...presentAddr, district: e.target.value })} />
              <GlassInput label="Street" value={presentAddr.street || ''} onChange={(e) => setPresentAddr({ ...presentAddr, street: e.target.value })} />
              <GlassInput label="Dormitory Name" value={presentAddr.dormitory_name || ''} onChange={(e) => setPresentAddr({ ...presentAddr, dormitory_name: e.target.value })} />
              <GlassInput label="Building / Room" value={presentAddr.apartment_or_room || ''} onChange={(e) => setPresentAddr({ ...presentAddr, apartment_or_room: e.target.value })} />
              <GlassInput label="Postal Code" value={presentAddr.postal_code || ''} onChange={(e) => setPresentAddr({ ...presentAddr, postal_code: e.target.value })} />
              <GlassInput label="PSB Registration Status" value={presentAddr.registration_status || ''} onChange={(e) => setPresentAddr({ ...presentAddr, registration_status: e.target.value })} placeholder="Registered / Pending" />
              <div className="sm:col-span-2 lg:col-span-3 flex justify-end">
                <GlassButton type="submit" loading={saving}><Save className="w-4 h-4" /> Save Present Address</GlassButton>
              </div>
            </form>
          </GlassCard>
          <GlassCard header={<h3 className="text-section-heading">Permanent Home Address</h3>}>
            <form onSubmit={(e) => { e.preventDefault(); saveSection('permanent-address', permAddr, 'Permanent address'); }} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <GlassInput label="Country" value={permAddr.country || ''} onChange={(e) => setPermAddr({ ...permAddr, country: e.target.value })} />
              <GlassInput label="State / Province" value={permAddr.province_or_state || ''} onChange={(e) => setPermAddr({ ...permAddr, province_or_state: e.target.value })} />
              <GlassInput label="City" value={permAddr.city || ''} onChange={(e) => setPermAddr({ ...permAddr, city: e.target.value })} />
              <GlassInput label="District" value={permAddr.district || ''} onChange={(e) => setPermAddr({ ...permAddr, district: e.target.value })} />
              <GlassInput label="Postal Code" value={permAddr.postal_code || ''} onChange={(e) => setPermAddr({ ...permAddr, postal_code: e.target.value })} />
              <div className="sm:col-span-2 lg:col-span-3">
                <GlassInput label="Full Street Address" type="textarea" value={permAddr.full_address || ''} onChange={(e) => setPermAddr({ ...permAddr, full_address: e.target.value })} />
              </div>
              <div className="sm:col-span-2 lg:col-span-3 flex justify-end">
                <GlassButton type="submit" loading={saving}><Save className="w-4 h-4" /> Save Permanent Address</GlassButton>
              </div>
            </form>
          </GlassCard>
        </div>
      )}

      {/* EMERGENCY */}
      {tab === 'emergency' && (
        <GlassCard header={
          <div className="flex items-center justify-between">
            <h3 className="text-section-heading">Emergency Contacts</h3>
            <GlassButton size="sm" onClick={() => setEcOpen(true)}><Plus className="w-4 h-4" /> Add Contact</GlassButton>
          </div>
        }>
          {(data?.emergency_contacts || []).length === 0 ? (
            <p className="text-xs py-6 text-center" style={{ color: 'var(--text-muted)' }}>No emergency contacts added yet. We recommend adding at least two contacts.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {data.emergency_contacts.map((ec) => (
                <div key={ec.id} className="glass-subtle rounded-2xl p-4 flex justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold">{ec.full_name}</span>
                      {ec.is_primary && <GlassBadge status="APPROVED" label="Primary" />}
                    </div>
                    <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>{ec.relationship} · {ec.country}</p>
                    <p className="text-xs mt-1">{ec.phone_country_code} {ec.primary_phone}</p>
                    {ec.email && <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{ec.email}</p>}
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await studentProfileApi.deleteEmergencyContact(ec.id);
                      await load(revealSensitive);
                      toast.success('Contact removed.');
                    }}
                    className="p-1.5 rounded-lg text-red-500 hover:bg-red-500/10 h-fit"
                    aria-label="Delete contact"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </GlassCard>
      )}

      {/* ACADEMIC */}
      {tab === 'academic' && (
        <GlassCard header={
          <div className="flex items-center justify-between">
            <h3 className="text-section-heading">Academic Information</h3>
            {academic.is_verified && <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-500"><Lock className="w-3.5 h-3.5" /> Institution Verified</span>}
          </div>
        }>
          <form onSubmit={(e) => { e.preventDefault(); saveSection('academic', academic, 'Academic information'); }} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <GlassInput label="University Name" value={academic.university_name || ''} disabled={academic.is_verified} onChange={(e) => setAcademic({ ...academic, university_name: e.target.value })} />
            <GlassInput label="University Student ID" value={academic.university_student_id || ''} disabled={academic.is_verified} onChange={(e) => setAcademic({ ...academic, university_student_id: e.target.value })} />
            <GlassInput label="College / School" value={academic.college_or_school || ''} onChange={(e) => setAcademic({ ...academic, college_or_school: e.target.value })} />
            <GlassInput label="Department" value={academic.department || ''} onChange={(e) => setAcademic({ ...academic, department: e.target.value })} />
            <GlassInput label="Major" value={academic.major || ''} onChange={(e) => setAcademic({ ...academic, major: e.target.value })} />
            <GlassInput label="Degree Level" value={academic.degree_level || ''} onChange={(e) => setAcademic({ ...academic, degree_level: e.target.value })} placeholder="Bachelor / Master / PhD" />
            <GlassInput label="Program Name" value={academic.program_name || ''} onChange={(e) => setAcademic({ ...academic, program_name: e.target.value })} />
            <GlassInput label="Study Language" value={academic.study_language || ''} onChange={(e) => setAcademic({ ...academic, study_language: e.target.value })} />
            <GlassInput label="Enrollment Year" type="number" value={academic.enrollment_year || ''} disabled={academic.is_verified} onChange={(e) => setAcademic({ ...academic, enrollment_year: e.target.value ? Number(e.target.value) : null })} />
            <GlassInput label="Expected Graduation Year" type="number" value={academic.expected_graduation_year || ''} onChange={(e) => setAcademic({ ...academic, expected_graduation_year: e.target.value ? Number(e.target.value) : null })} />
            <GlassInput label="Current Academic Year" value={academic.current_academic_year || ''} onChange={(e) => setAcademic({ ...academic, current_academic_year: e.target.value })} />
            <GlassInput label="Current Semester" value={academic.current_semester || ''} onChange={(e) => setAcademic({ ...academic, current_semester: e.target.value })} />
            <GlassInput label="Academic Status" value={academic.academic_status || ''} disabled={academic.is_verified} onChange={(e) => setAcademic({ ...academic, academic_status: e.target.value })} />
            <GlassInput label="Supervisor Name (Optional)" value={academic.supervisor_name || ''} onChange={(e) => setAcademic({ ...academic, supervisor_name: e.target.value })} />
            <GlassInput label="Supervisor Email (Optional)" type="email" value={academic.supervisor_email || ''} onChange={(e) => setAcademic({ ...academic, supervisor_email: e.target.value })} />
            <div className="sm:col-span-2 lg:col-span-3 flex justify-end pt-2">
              <GlassButton type="submit" loading={saving}><Save className="w-4 h-4" /> Save Academic Info</GlassButton>
            </div>
          </form>
        </GlassCard>
      )}

      {/* ACCOMMODATION */}
      {tab === 'accommodation' && (
        <GlassCard header={<h3 className="text-section-heading">Arrival &amp; Accommodation Information</h3>}>
          <form onSubmit={(e) => { e.preventDefault(); saveSection('accommodation', accommodation, 'Arrival & housing info'); }} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <GlassInput label="Date of Arrival in China" type="date" value={accommodation.arrival_date || ''} onChange={(e) => setAccommodation({ ...accommodation, arrival_date: e.target.value || null })} />
            <GlassInput label="Airport of Arrival" value={accommodation.arrival_airport || ''} onChange={(e) => setAccommodation({ ...accommodation, arrival_airport: e.target.value })} />
            <GlassInput label="Flight Number (Optional)" value={accommodation.flight_number || ''} onChange={(e) => setAccommodation({ ...accommodation, flight_number: e.target.value })} />
            <GlassInput label="Accommodation Type" type="select" value={accommodation.accommodation_type || 'On-Campus Dormitory'} onChange={(e) => setAccommodation({ ...accommodation, accommodation_type: e.target.value })} options={[{ value: 'On-Campus Dormitory', label: 'On-Campus Dormitory' }, { value: 'Off-Campus Apartment', label: 'Off-Campus Apartment' }, { value: 'Homestay', label: 'Homestay' }]} />
            <GlassInput label="Dormitory / Apartment Name" value={accommodation.dorm_or_apartment_name || ''} onChange={(e) => setAccommodation({ ...accommodation, dorm_or_apartment_name: e.target.value })} />
            <GlassInput label="Building Number" value={accommodation.building_number || ''} onChange={(e) => setAccommodation({ ...accommodation, building_number: e.target.value })} />
            <GlassInput label="Room Number" value={accommodation.room_number || ''} onChange={(e) => setAccommodation({ ...accommodation, room_number: e.target.value })} />
            <GlassInput label="Check-In Date" type="date" value={accommodation.check_in_date || ''} onChange={(e) => setAccommodation({ ...accommodation, check_in_date: e.target.value || null })} />
            <GlassInput label="Local Contact Number" value={accommodation.local_contact_number || ''} onChange={(e) => setAccommodation({ ...accommodation, local_contact_number: e.target.value })} />
            <div className="sm:col-span-2 lg:col-span-3">
              <GlassInput label="Accommodation Address" type="textarea" value={accommodation.accommodation_address || ''} onChange={(e) => setAccommodation({ ...accommodation, accommodation_address: e.target.value })} />
            </div>
            <div className="sm:col-span-2 lg:col-span-3 flex justify-end pt-2">
              <GlassButton type="submit" loading={saving}><Save className="w-4 h-4" /> Save Housing Info</GlassButton>
            </div>
          </form>
        </GlassCard>
      )}

      {/* INSURANCE */}
      {tab === 'insurance' && (
        <GlassCard header={<h3 className="text-section-heading">Medical Insurance (Optional)</h3>}>
          <form onSubmit={(e) => { e.preventDefault(); saveSection('insurance', insurance, 'Insurance information'); }} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <GlassInput label="Insurance Provider" value={insurance.provider || ''} onChange={(e) => setInsurance({ ...insurance, provider: e.target.value })} />
            <GlassInput label="Policy Number" value={insurance.policy_number || ''} onChange={(e) => setInsurance({ ...insurance, policy_number: e.target.value })} />
            <GlassInput label="Start Date" type="date" value={insurance.start_date || ''} onChange={(e) => setInsurance({ ...insurance, start_date: e.target.value || null })} />
            <GlassInput label="Expiration Date" type="date" value={insurance.expiration_date || ''} onChange={(e) => setInsurance({ ...insurance, expiration_date: e.target.value || null })} />
            <div className="sm:col-span-2 flex justify-between pt-2">
              <GlassButton variant="secondary" onClick={() => { setUploadCat('INSURANCE'); setUploadOpen(true); }}><FileUp className="w-4 h-4" /> Upload Insurance Policy</GlassButton>
              <GlassButton type="submit" loading={saving}><Save className="w-4 h-4" /> Save Insurance</GlassButton>
            </div>
          </form>
        </GlassCard>
      )}

      {/* DOCUMENT CENTER */}
      {tab === 'documents' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              All documents are stored privately and accessed only via authenticated streaming.
            </p>
            <GlassButton size="sm" onClick={() => { setUploadCat('PASSPORT'); setUploadOpen(true); }}>
              <FileUp className="w-4 h-4" /> Upload Document
            </GlassButton>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {DOC_CATEGORIES.map((cat) => {
              const doc = docByCategory[cat.key];
              const badge = doc ? DOC_BADGE_MAP[doc.effective_status] || DOC_BADGE_MAP.PENDING_VERIFICATION : DOC_BADGE_MAP.NOT_UPLOADED;
              return (
                <GlassCard key={cat.key} className="flex flex-col justify-between gap-3">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="text-sm font-semibold">{cat.label}</span>
                      <GlassBadge status={badge.status} label={badge.label} />
                    </div>
                    {doc ? (
                      <div className="text-xs space-y-1" style={{ color: 'var(--text-secondary)' }}>
                        <p className="truncate font-medium">{doc.original_name}</p>
                        <p style={{ color: 'var(--text-muted)' }}>
                          {formatFileSize(doc.file_size)} · Uploaded {formatDate(doc.uploaded_at)}
                        </p>
                        {doc.expiration_date && <p>Expires: <strong>{doc.expiration_date}</strong></p>}
                        {doc.rejection_reason && (
                          <p className="text-red-500 font-medium bg-red-500/10 rounded-xl p-2 mt-1">
                            Rejected: {doc.rejection_reason}
                          </p>
                        )}
                      </div>
                    ) : (
                      <p className="text-xs" style={{ color: 'var(--text-muted)' }}>No file uploaded yet.</p>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2 pt-2 border-t" style={{ borderColor: 'var(--glass-border-subtle)' }}>
                    <GlassButton size="sm" variant="secondary" onClick={() => { setUploadCat(cat.key); setUploadOpen(true); }}>
                      {doc ? 'Replace' : 'Upload'}
                    </GlassButton>
                    {doc && (
                      <>
                        <GlassButton size="sm" variant="ghost" onClick={() => handlePreviewDoc(doc)}><Eye className="w-3.5 h-3.5" /></GlassButton>
                        <GlassButton size="sm" variant="ghost" onClick={() => handleDownloadDoc(doc)}><Download className="w-3.5 h-3.5" /></GlassButton>
                        {doc.status !== 'VERIFIED' && (
                          <GlassButton size="sm" variant="ghost" onClick={() => handleDeleteDoc(doc)}><Trash2 className="w-3.5 h-3.5 text-red-500" /></GlassButton>
                        )}
                      </>
                    )}
                  </div>
                </GlassCard>
              );
            })}
          </div>
        </div>
      )}

      {/* HISTORY */}
      {tab === 'history' && (
        <GlassCard header={<h3 className="text-section-heading">Profile Change History</h3>}>
          {(data?.change_logs || []).length === 0 ? (
            <p className="text-xs text-center py-6" style={{ color: 'var(--text-muted)' }}>No profile updates recorded yet.</p>
          ) : (
            <div className="space-y-2.5">
              {data.change_logs.map((log) => (
                <div key={log.id} className="glass-subtle rounded-2xl p-3 flex items-center justify-between gap-3 text-xs">
                  <div>
                    <span className="font-semibold capitalize">{log.section}</span> — {log.summary}
                    <p className="text-[11px] mt-0.5" style={{ color: 'var(--text-muted)' }}>By {log.changed_by_name}</p>
                  </div>
                  <span className="whitespace-nowrap" style={{ color: 'var(--text-muted)' }}>{formatDateTime(log.created_at)}</span>
                </div>
              ))}
            </div>
          )}
        </GlassCard>
      )}

      {/* PASSWORD */}
      {tab === 'password' && (
        <GlassCard header={<h3 className="text-section-heading">Change Password</h3>} className="max-w-xl">
          <form onSubmit={handlePasswordChange} className="space-y-4">
            <GlassInput label="Current Password" type="password" value={pwForm.current_password} onChange={(e) => setPwForm({ ...pwForm, current_password: e.target.value })} required />
            <GlassInput label="New Password (min 8 chars)" type="password" value={pwForm.new_password} onChange={(e) => setPwForm({ ...pwForm, new_password: e.target.value })} required />
            <GlassInput label="Confirm New Password" type="password" value={pwForm.new_password_confirm} onChange={(e) => setPwForm({ ...pwForm, new_password_confirm: e.target.value })} required />
            <div className="flex justify-end">
              <GlassButton type="submit" loading={saving}>Update Password</GlassButton>
            </div>
          </form>
        </GlassCard>
      )}

      {/* MODALS */}
      <ProfilePhotoCropModal
        open={Boolean(cropFile)}
        file={cropFile}
        uploading={photoUploading}
        onClose={() => setCropFile(null)}
        onConfirm={handlePhotoConfirm}
      />

      <GlassModal open={ecOpen} onClose={() => setEcOpen(false)} title="Add Emergency Contact">
        <form onSubmit={handleAddContact} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <GlassInput label="Full Name *" value={ecForm.full_name} onChange={(e) => setEcForm({ ...ecForm, full_name: e.target.value })} required />
          <GlassInput label="Relationship *" value={ecForm.relationship} onChange={(e) => setEcForm({ ...ecForm, relationship: e.target.value })} required />
          <GlassInput label="Country" value={ecForm.country} onChange={(e) => setEcForm({ ...ecForm, country: e.target.value })} />
          <GlassInput label="Phone Code" value={ecForm.phone_country_code} onChange={(e) => setEcForm({ ...ecForm, phone_country_code: e.target.value })} />
          <GlassInput label="Primary Phone *" value={ecForm.primary_phone} onChange={(e) => setEcForm({ ...ecForm, primary_phone: e.target.value })} required />
          <GlassInput label="Email" type="email" value={ecForm.email} onChange={(e) => setEcForm({ ...ecForm, email: e.target.value })} />
          <div className="sm:col-span-2">
            <label className="flex items-center gap-2 text-xs font-medium"><input type="checkbox" checked={ecForm.is_primary} onChange={(e) => setEcForm({ ...ecForm, is_primary: e.target.checked })} /> Set as Primary Emergency Contact</label>
          </div>
          <div className="sm:col-span-2 flex justify-end gap-2">
            <GlassButton variant="secondary" onClick={() => setEcOpen(false)}>Cancel</GlassButton>
            <GlassButton type="submit">Add Contact</GlassButton>
          </div>
        </form>
      </GlassModal>

      <GlassModal open={uploadOpen} onClose={() => setUploadOpen(false)} title="Upload Secure Document">
        <form onSubmit={handleUploadDocument} className="space-y-4">
          <GlassInput label="Document Category" type="select" value={uploadCat} onChange={(e) => setUploadCat(e.target.value)} options={DOC_CATEGORIES.map((c) => ({ value: c.key, label: c.label }))} />
          <GlassInput label="Title (Optional)" value={uploadTitle} onChange={(e) => setUploadTitle(e.target.value)} />
          <GlassInput label="Expiration Date (Optional)" type="date" value={uploadExpiry} onChange={(e) => setUploadExpiry(e.target.value)} />
          <GlassInput label="Select File (PDF, JPG, PNG, WebP)" type="file" selectedFile={uploadFile} onFileSelect={setUploadFile} accept=".pdf,.jpg,.jpeg,.png,.webp" />
          <div className="flex justify-end gap-2">
            <GlassButton variant="secondary" onClick={() => setUploadOpen(false)}>Cancel</GlassButton>
            <GlassButton type="submit" loading={uploadingDoc}>Upload Securely</GlassButton>
          </div>
        </form>
      </GlassModal>

      <GlassModal
        open={Boolean(previewDoc)}
        onClose={() => { if (previewUrl) URL.revokeObjectURL(previewUrl); setPreviewUrl(''); setPreviewDoc(null); }}
        title={previewDoc?.original_name || 'Document Preview'}
        maxWidth="max-w-3xl"
      >
        {previewDoc && previewUrl && (
          previewDoc.content_type?.includes('pdf') ? (
            <iframe title="Document Preview" src={previewUrl} className="w-full h-[65vh] rounded-xl" />
          ) : (
            <img src={previewUrl} alt={previewDoc.original_name} className="max-h-[65vh] mx-auto rounded-xl object-contain" />
          )
        )}
      </GlassModal>
    </div>
  );
}
