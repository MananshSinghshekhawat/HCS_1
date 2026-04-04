import { useEffect, useState } from 'react';
import api from '../utils/api';
import { 
  ClipboardList, Calendar, User, UserCircle2, GraduationCap, 
  MapPin, Award, DollarSign, Activity, Download, Search, 
  QrCode as QrIcon, ShieldCheck, Heart, AlertTriangle, Loader2
} from 'lucide-react';
import { toast } from 'react-toastify';
import { Link } from 'react-router-dom';
import DicomViewer from '../components/DicomViewer';
import { format } from 'date-fns';
import { io } from 'socket.io-client';

interface Consultation {
  _id: string;
  patient: {
    _id: string;
    firstName: string;
    lastName: string;
    email: string;
  };
  symptoms: string;
  medicalHistory: string;
  preferredDate: string;
  status: string;
  createdAt: string;
  riskScore?: 'Red' | 'Yellow' | 'Green';
  aiAnalysis?: string;
  medicalReports?: {
    fileUrl: string;
    fileType: string;
    aiSummary?: string;
    extractedText?: string;
  }[];
  prescription?: {
    medications: string[];
    instructions: string;
    pdfUrl?: string;
    issuedAt: string;
  };
  scheduledTime?: string;
}

const DoctorDashboard = () => {
  const [consultations, setConsultations] = useState<Consultation[]>([]);
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'profile'>('dashboard');
  const [emergencyAlert, setEmergencyAlert] = useState<any>(null);

  // Health Passport Scanning State
  const [passportModalOpen, setPassportModalOpen] = useState(false);
  const [passportToken, setPassportToken] = useState('');
  const [scannedPatientData, setScannedPatientData] = useState<any>(null);
  const [isVerifyingPassport, setIsVerifyingPassport] = useState(false);

  // Referral System State
  const [referralModalOpenFor, setReferralModalOpenFor] = useState<string | null>(null);
  const [selectedReferralOrg, setSelectedReferralOrg] = useState('');
  const [referralReason, setReferralReason] = useState('');
  const [referralNotes, setReferralNotes] = useState('');
  const [organizations, setOrganizations] = useState<any[]>([]);
  const [isSubmittingReferral, setIsSubmittingReferral] = useState(false);
  const [generatedToken, setGeneratedToken] = useState<string | null>(null);

  const handlePassportVerify = async () => {
    if (!passportToken) return;
    setIsVerifyingPassport(true);
    try {
      const { data } = await api.get(`/patients/passport/${passportToken}`);
      setScannedPatientData(data);
      toast.success('Unified Health ID Verified!');
    } catch (e: any) {
      toast.error(e.response?.data?.message || 'Invalid or expired Passport Token');
    } finally {
      setIsVerifyingPassport(false);
    }
  };

  const openReferralModal = async (consultationId: string) => {
    setReferralModalOpenFor(consultationId);
    setSelectedReferralOrg('');
    setReferralReason('');
    setReferralNotes('');
    setGeneratedToken(null);
    try {
      // Find nearby Orgs. Using SF center coords for demo compatibility
      const { data } = await api.get(`/organizations/nearby?lat=37.7749&lng=-122.4194&radius=100000`);
      setOrganizations(data);
    } catch {
      toast.error('Failed to load organizations');
    }
  };

  const handleReferralSubmit = async () => {
    if (!referralModalOpenFor || !selectedReferralOrg || !referralReason) return;
    setIsSubmittingReferral(true);
    try {
      const { data } = await api.post('/referrals', {
        toOrganizationId: selectedReferralOrg,
        consultationId: referralModalOpenFor,
        reason: referralReason,
        notes: referralNotes
      });
      setGeneratedToken(data.referralToken);
      toast.success('Patient referred successfully!');
      // We don't close the modal immediately so they can see the token
    } catch (e: any) {
      toast.error(e.response?.data?.message || 'Failed to submit referral');
    } finally {
      setIsSubmittingReferral(false);
    }
  };

  useEffect(() => {
    fetchConsultations();
    fetchProfile();

    // Setup Global SOS Listener
    const socket = io('http://localhost:5000');
    socket.on('emergencyAlert', (payload) => {
       console.log('Emergency Alert Received:', payload);
       setEmergencyAlert(payload);
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  const fetchProfile = async () => {
    try {
      const { data } = await api.get('/doctors/me');
      setProfile(data);
    } catch (error) {
      console.error('Failed to fetch doctor profile');
    }
  };

  const fetchConsultations = async () => {
    try {
      const { data } = await api.get('/patients/doctor-consultations');
      setConsultations(data);
    } catch (error: any) {
      if (error.response?.status !== 403) {
        toast.error('Failed to load consultations');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div className="max-w-7xl mx-auto py-10 px-4 sm:px-6 lg:px-8">
        
        {/* Tabs Navigation */}
        <div className="flex border-b border-gray-200 mb-8">
          <button
            onClick={() => setActiveTab('dashboard')}
            className={`py-4 px-6 font-medium text-sm border-b-2 transition-colors ${activeTab === 'dashboard' ? 'border-primary-600 text-primary-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}`}
          >
            My Consultations
          </button>
          <button
            onClick={() => setActiveTab('profile')}
            className={`py-4 px-6 font-medium text-sm border-b-2 transition-colors ${activeTab === 'profile' ? 'border-primary-600 text-primary-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}`}
          >
            My Profile
          </button>
        </div>

        {/* Enterprise Actions Bar */}
        <div className="flex flex-wrap gap-4 mb-8">
           <button 
             onClick={() => setPassportModalOpen(true)}
             className="flex items-center gap-2 bg-gradient-to-r from-primary-600 to-primary-700 text-white px-6 py-4 rounded-2xl font-black text-sm shadow-xl shadow-primary-500/20 hover:scale-[1.02] active:scale-95 transition-all"
           >
             <QrIcon className="w-5 h-5" />
             Verify Unified Health ID
           </button>
        </div>

        {/* SOS / Emergency Alert Notification */}
        {emergencyAlert && (
          <div className="fixed top-8 left-1/2 -translate-x-1/2 z-[60] w-full max-w-2xl px-4 animate-bounce-subtle">
            <div className="bg-red-600 rounded-3xl p-6 shadow-2xl shadow-red-500/40 text-white border-2 border-white/20 backdrop-blur-xl relative overflow-hidden">
               {/* Pulse Animation Background */}
               <div className="absolute inset-0 bg-red-500 animate-pulse opacity-50"></div>
               
               <div className="relative z-10 flex items-center justify-between gap-6">
                 <div className="flex items-center gap-4">
                   <div className="bg-white p-3 rounded-full">
                     <AlertTriangle className="w-8 h-8 text-red-600 animate-pulse" />
                   </div>
                   <div>
                     <h3 className="text-xl font-black tracking-tight uppercase">CRITICAL SOS DISPATCH</h3>
                     <p className="text-sm font-bold text-red-100 flex items-center gap-2 mt-1">
                        {emergencyAlert.specialty ? (
                          <>
                            <Heart className="w-4 h-4 fill-white" />
                            Optimal Routing: {emergencyAlert.specialty} Specialist Required
                          </>
                        ) : 'General Medical Emergency'}
                     </p>
                   </div>
                 </div>
                 <button 
                    onClick={() => setEmergencyAlert(null)}
                    className="bg-white/20 hover:bg-white/30 p-2 rounded-xl transition-colors"
                 >
                    <Download className="w-5 h-5 rotate-45" />
                 </button>
               </div>
               
               <div className="relative z-10 grid grid-cols-2 gap-4 mt-6">
                  <div className="bg-black/20 p-3 rounded-2xl border border-white/10">
                    <p className="text-[10px] font-black text-red-200 uppercase tracking-widest mb-1">Target Hospital</p>
                    <p className="text-sm font-bold truncate">{emergencyAlert.assignedHospital?.name || 'Searching...'}</p>
                  </div>
                  <div className="bg-black/20 p-3 rounded-2xl border border-white/10">
                    <p className="text-[10px] font-black text-red-200 uppercase tracking-widest mb-1">Proximity</p>
                    <p className="text-sm font-bold text-white flex items-center gap-1">
                       <MapPin className="w-3 h-3" /> {emergencyAlert.assignedHospital?.distance || 'Calibrating...'}
                    </p>
                  </div>
               </div>

               <div className="relative z-10 mt-4 flex items-center gap-2">
                 <div className="flex-1 h-2 bg-white/20 rounded-full overflow-hidden">
                   <div className="h-full bg-red-300 w-full animate-progress-fast"></div>
                 </div>
                 <span className="text-[10px] font-black uppercase text-red-100">Live Tracking</span>
               </div>
            </div>
          </div>
        )}

        {/* Refer Patient Modal */}
        {referralModalOpenFor && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
            <div className="bg-white rounded-2xl p-8 shadow-2xl max-w-lg w-full ring-1 ring-gray-200">
              <h2 className="text-2xl font-black text-gray-900 mb-2">Refer Patient Outward</h2>
              <p className="text-sm text-gray-500 mb-6">Transfer digital twin and medical records to another facility.</p>
              
              {generatedToken ? (
                <div className="space-y-6">
                  <div className="bg-emerald-50 border border-emerald-200 p-6 rounded-2xl text-center">
                    <div className="w-12 h-12 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4">
                      <Award className="h-6 w-6 text-emerald-600" />
                    </div>
                    <h3 className="text-lg font-bold text-emerald-900 mb-1">Referral Securely Issued</h3>
                    <p className="text-sm text-emerald-700 mb-6">The receiving hospital can use this token to access medical history and OCR summaries.</p>
                    
                    <div className="bg-white border-2 border-dashed border-emerald-300 p-4 rounded-xl flex items-center justify-between">
                      <code className="text-lg font-black text-emerald-800 tracking-widest">{generatedToken}</code>
                      <button 
                        onClick={() => {
                          navigator.clipboard.writeText(generatedToken);
                          toast.success('Token copied to clipboard!');
                        }}
                        className="p-2 bg-emerald-100 hover:bg-emerald-200 rounded-lg text-emerald-600 transition-colors"
                      >
                        <Download className="h-5 w-5" />
                      </button>
                    </div>
                  </div>
                  <button 
                    onClick={() => setReferralModalOpenFor(null)}
                    className="w-full py-4 bg-gray-900 text-white font-bold rounded-xl hover:bg-gray-800 transition-all"
                  >
                    Done
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-1 uppercase tracking-tight">Target Organization</label>
                    <select 
                      value={selectedReferralOrg} 
                      onChange={e => setSelectedReferralOrg(e.target.value)}
                      className="mt-1 block w-full rounded-xl border-gray-200 shadow-sm focus:border-primary-500 focus:ring-primary-500 text-sm p-3 border bg-gray-50 font-medium"
                    >
                      <option value="">Select Hospital/NGO...</option>
                      {organizations.map(org => {
                        const icuAvail = org.resources?.icuBeds?.available || 0;
                        const ventAvail = org.resources?.ventilators?.available || 0;
                        return (
                          <option key={org._id} value={org._id}>
                             {org.name} [{org.type}] — ICU: {icuAvail}, Vents: {ventAvail}
                          </option>
                        );
                      })}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-1 uppercase tracking-tight">Reason for Referral</label>
                    <input 
                      type="text"
                      value={referralReason}
                      onChange={e => setReferralReason(e.target.value)}
                      placeholder="e.g. Higher capacity ICU required"
                      className="mt-1 block w-full rounded-xl border-gray-200 shadow-sm p-3 border bg-gray-50 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-1 uppercase tracking-tight">Transfer Notes / Summary</label>
                    <textarea 
                      value={referralNotes}
                      onChange={e => setReferralNotes(e.target.value)}
                      rows={3}
                      placeholder="Clinical justification for move..."
                      className="mt-1 block w-full rounded-xl border-gray-200 shadow-sm p-3 border bg-gray-50 text-sm"
                    />
                  </div>
                  <div className="pt-4 flex justify-end gap-3">
                    <button onClick={() => setReferralModalOpenFor(null)} className="px-6 py-3 font-bold text-gray-500 hover:bg-gray-100 rounded-xl transition-colors">Cancel</button>
                    <button 
                      onClick={handleReferralSubmit}
                      disabled={!selectedReferralOrg || !referralReason || isSubmittingReferral}
                      className="px-8 py-3 font-black text-white bg-primary-600 hover:bg-primary-700 rounded-xl disabled:opacity-50 shadow-lg shadow-primary-500/30 transition-all active:scale-95"
                    >
                      {isSubmittingReferral ? 'Securing Bridge...' : 'Generate Transfer Token'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'dashboard' && (
          <>
            <h1 className="text-3xl font-bold text-gray-900 mb-8 flex items-center gap-3">
              <ClipboardList className="text-primary-600 h-8 w-8" /> 
              My Consultations
            </h1>
            
            {loading ? (
          <div className="animate-pulse flex space-x-4">
            <div className="flex-1 space-y-4 py-1">
              <div className="h-4 bg-gray-200 rounded w-3/4"></div>
              <div className="space-y-2">
                <div className="h-4 bg-gray-200 rounded"></div>
                <div className="h-4 bg-gray-200 rounded w-5/6"></div>
              </div>
            </div>
          </div>
        ) : consultations.length === 0 ? (
          <div className="bg-white rounded-xl shadow border border-gray-200 p-10 text-center text-gray-500">
            <Calendar className="mx-auto h-12 w-12 text-gray-300 mb-4" />
            You have no assigned consultations yet.
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {consultations.map(c => (
              <div key={c._id} className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow">
                <div className="flex justify-between items-start mb-4">
                  <div className="flex items-center gap-2">
                    <div className="bg-primary-100 p-2 rounded-full">
                      <User className="h-5 w-5 text-primary-600" />
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900">{c.patient.firstName} {c.patient.lastName}</h3>
                      <p className="text-sm text-gray-500">{new Date(c.createdAt).toLocaleDateString()}</p>
                    </div>
                  </div>
                  <div className="flex flex-col gap-2 items-end">
                    <span className={`px-2 py-1 rounded-full text-xs font-semibold ${c.status === 'Pending' ? 'bg-yellow-100 text-yellow-800' : c.status === 'Scheduled' ? 'bg-blue-100 text-blue-800' : 'bg-green-100 text-green-800'}`}>
                      {c.status}
                    </span>
                    {c.riskScore && (
                      <span className={`px-2 py-1 rounded-full text-xs font-bold border ${
                        c.riskScore === 'Red' ? 'bg-red-50 text-red-700 border-red-200' :
                        c.riskScore === 'Yellow' ? 'bg-orange-50 text-orange-700 border-orange-200' :
                        'bg-emerald-50 text-emerald-700 border-emerald-200'
                      }`}>
                        Triage: {c.riskScore}
                      </span>
                    )}
                  </div>
                </div>
                
                {c.status === 'Scheduled' && c.scheduledTime && (
                  <div className="mb-4">
                    <p className="text-sm font-semibold text-blue-900 bg-blue-50 border border-blue-200 inline-flex items-center gap-2 px-3 py-1.5 rounded-full">
                       <Calendar className="w-4 h-4 text-blue-600" />
                       Booked: {format(new Date(c.scheduledTime), 'EEEE, MMM d @ h:mm a')}
                    </p>
                  </div>
                )}

                <div className="space-y-3 mb-6">
                  {c.aiAnalysis && (
                    <div className="bg-primary-50 p-3 rounded-lg border border-primary-100 mb-4">
                      <h4 className="text-xs font-bold text-primary-800 uppercase tracking-wider mb-1 flex items-center gap-1">
                        <Activity className="h-4 w-4" /> AI Analysis
                      </h4>
                      <p className="text-sm text-primary-900 leading-relaxed">{c.aiAnalysis}</p>
                    </div>
                  )}
                  <div>
                    <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Symptoms</h4>
                    <p className="text-sm text-gray-800 line-clamp-2">{c.symptoms}</p>
                  </div>
                  <div>
                    <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Medical History</h4>
                    <p className="text-sm text-gray-800 line-clamp-2">{c.medicalHistory}</p>
                  </div>
                  {c.medicalReports && c.medicalReports.length > 0 && (
                    <div className="pt-3 border-t border-gray-100 mt-4">
                      <h4 className="text-xs font-semibold text-primary-600 uppercase tracking-wider mb-2">Attached Medical Reports</h4>
                      {c.medicalReports.map((report, idx) => (
                        <div key={idx} className="bg-gray-50 rounded-lg p-3 border border-gray-200 mb-2">
                          <div className="flex items-start gap-4">
                            {report.fileType.startsWith('image/') ? (
                              <img src={`http://localhost:5000${report.fileUrl}`} alt="Report thumbnail" className="h-24 w-24 object-cover rounded shadow-sm border border-gray-300" />
                            ) : report.fileType === 'application/dicom' || report.fileUrl.endsWith('.dcm') ? (
                               <div className="w-48">
                                  <DicomViewer url={report.fileUrl} />
                               </div>
                            ) : (
                               <div className="h-24 w-24 bg-gray-200 rounded flex items-center justify-center text-xs font-bold text-gray-500">FILE</div>
                            )}
                            <div className="flex-1 mt-2">
                              {report.aiSummary && report.aiSummary !== 'DICOM Imaging File - View in Dashboard' ? (
                                <>
                                  <h5 className="text-xs font-bold text-gray-700 mb-1">OCR AI Summary:</h5>
                                  <p className="text-xs text-gray-600">{report.aiSummary}</p>
                                </>
                              ) : (
                                <p className="text-sm font-medium text-gray-700 mt-2">{report.aiSummary}</p>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="pt-4 border-t border-gray-100 flex justify-between items-center">
                  {c.prescription?.pdfUrl ? (
                    <a href={`http://localhost:5000${c.prescription.pdfUrl}`} target="_blank" rel="noopener noreferrer" className="text-emerald-600 hover:text-emerald-700 text-sm font-semibold transition-colors flex items-center gap-1 bg-emerald-50 px-3 py-1.5 rounded-full">
                      <Download className="h-4 w-4" /> Rx PDF
                    </a>
                  ) : <span className="text-gray-400 text-xs italic">No Rx</span>}
                  <div className="flex gap-3 items-center">
                    <button onClick={() => openReferralModal(c._id)} className="text-orange-600 hover:text-orange-700 text-sm font-semibold border-orange-200 border px-3 py-1.5 rounded-full bg-orange-50">
                      Refer Out
                    </button>
                    <Link to={`/chat/${c._id}/${c.patient._id}`} className="text-primary-600 hover:text-primary-700 text-sm font-medium transition-colors">
                      View & Chat
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
          </>
        )}

        {activeTab === 'profile' && profile && (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-8 max-w-4xl mx-auto">
            <div className="flex items-center gap-6 border-b border-gray-100 pb-8 mb-8">
              <div className="bg-primary-50 p-6 rounded-full">
                <UserCircle2 className="h-16 w-16 text-primary-600" />
              </div>
              <div>
                <h2 className="text-3xl font-bold text-gray-900">Dr. {profile.user.firstName} {profile.user.lastName}</h2>
                <p className="text-lg text-primary-600 font-medium">{profile.specialty}</p>
                <div className="mt-2 text-sm text-gray-500 flex items-center gap-4">
                  <span className="flex items-center gap-1"><Award className="h-4 w-4"/> {profile.experienceYears} Years Exp</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-y-8 gap-x-12">
              <div>
                <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-3 flex items-center gap-2">
                  <GraduationCap className="h-4 w-4" /> Education
                </h3>
                <p className="text-gray-900 font-medium">{profile.medicalCollege}</p>
                <p className="text-gray-600 text-sm mt-1">License: {profile.licenseNumber}</p>
              </div>

              <div>
                <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-3 flex items-center gap-2">
                  <MapPin className="h-4 w-4" /> Clinic Address
                </h3>
                <p className="text-gray-900">{profile.clinicAddress}</p>
              </div>

              <div className="md:col-span-2">
                <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-3 flex items-center gap-2">
                  <Award className="h-4 w-4" /> Certifications & Awards
                </h3>
                <div className="flex flex-wrap gap-2">
                  {profile.certificates.map((cert: string, index: number) => (
                    <span key={index} className="bg-gray-100 text-gray-700 px-3 py-1 rounded-full text-sm font-medium">
                      {cert}
                    </span>
                  ))}
                </div>
              </div>

              <div className="md:col-span-2">
                <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-3 flex items-center gap-2">
                  <UserCircle2 className="h-4 w-4" /> Professional Bio
                </h3>
                <p className="text-gray-700 leading-relaxed bg-gray-50 p-4 rounded-xl border border-gray-100">
                  {profile.bio}
                </p>
              </div>
              
               <div className="md:col-span-2 border-t border-gray-100 pt-6">
                <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-3 flex items-center gap-2">
                  <DollarSign className="h-4 w-4" /> Consultation Fee
                </h3>
                <p className="text-2xl font-bold text-gray-900">${profile.consultationFee} <span className="text-base font-normal text-gray-500">per visit</span></p>
              </div>
            </div>
          </div>
        )}

        {/* Health Passport Scan Modal */}
        {passportModalOpen && (
          <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 backdrop-blur-md p-4 animate-in fade-in duration-300">
            <div className="bg-white rounded-[2.5rem] p-10 shadow-2xl max-w-2xl w-full border border-gray-100 relative overflow-hidden">
               <div className="relative z-10">
                 <div className="flex items-center justify-between mb-8">
                   <div className="flex items-center gap-4">
                     <div className="bg-primary-100 p-4 rounded-[1.5rem]">
                       <QrIcon className="h-8 w-8 text-primary-600" />
                     </div>
                     <div>
                       <h2 className="text-2xl font-black text-gray-900 tracking-tight leading-tight">Verify Unified Health ID</h2>
                       <p className="text-sm font-medium text-gray-500">Scan QR or enter token for instant record access.</p>
                     </div>
                   </div>
                   <button 
                     onClick={() => {
                        setPassportModalOpen(false);
                        setScannedPatientData(null);
                        setPassportToken('');
                     }}
                     className="bg-gray-100 hover:bg-gray-200 p-3 rounded-2xl transition-colors"
                   >
                     <Download className="w-5 h-5 rotate-45" />
                   </button>
                 </div>

                 {!scannedPatientData ? (
                   <div className="space-y-6">
                     <div className="relative group">
                       <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400 group-focus-within:text-primary-500 transition-colors" />
                       <input 
                         type="text"
                         value={passportToken}
                         onChange={(e) => setPassportToken(e.target.value)}
                         placeholder="Enter encrypted passport token..."
                         className="w-full bg-gray-50 border-2 border-gray-100 rounded-2xl py-4 pl-12 pr-4 font-bold text-gray-900 focus:bg-white focus:border-primary-500 focus:ring-0 transition-all outline-none"
                       />
                     </div>
                     <button 
                       onClick={handlePassportVerify}
                       disabled={isVerifyingPassport || !passportToken}
                       className="w-full bg-primary-600 hover:bg-primary-700 disabled:bg-gray-300 text-white font-black py-5 rounded-2xl shadow-xl shadow-primary-200 flex items-center justify-center gap-2 transition-all active:scale-95"
                     >
                       {isVerifyingPassport ? <Loader2 className="w-6 h-6 animate-spin" /> : <ShieldCheck className="w-6 h-6" />}
                       {isVerifyingPassport ? 'Decrypting Secure Vault...' : 'Verify & Access History'}
                     </button>
                   </div>
                 ) : (
                   <div className="space-y-6 animate-in slide-in-from-bottom-4 duration-500">
                     <div className="bg-emerald-50 border-2 border-emerald-100 rounded-3xl p-6 flex items-center gap-5">
                        <div className="bg-emerald-500 p-4 rounded-full text-white shadow-lg shadow-emerald-500/30">
                          <User className="w-8 h-8" />
                        </div>
                        <div>
                          <h4 className="text-xl font-black text-emerald-900">
                            {scannedPatientData.patient.firstName} {scannedPatientData.patient.lastName}
                          </h4>
                          <p className="text-emerald-700 font-bold text-sm bg-emerald-100 w-fit px-3 py-1 rounded-full mt-1 flex items-center gap-1">
                             <ShieldCheck className="w-3 h-3" /> Identity Verified
                          </p>
                        </div>
                     </div>

                     <div className="space-y-4 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
                        <p className="text-xs font-black text-gray-400 uppercase tracking-widest px-2">Clinical History Timeline</p>
                        {scannedPatientData.history.map((record: any) => (
                          <div key={record._id} className="bg-gray-50 rounded-2xl p-5 border border-gray-100 hover:bg-white hover:border-primary-200 transition-all">
                             <div className="flex justify-between items-start mb-3">
                               <span className="text-xs font-bold text-gray-400">{new Date(record.createdAt).toLocaleDateString()}</span>
                               <span className={`px-2 py-1 rounded-md text-[10px] font-black uppercase ${record.riskScore === 'Red' ? 'bg-red-100 text-red-600' : record.riskScore === 'Yellow' ? 'bg-amber-100 text-amber-600' : 'bg-emerald-100 text-emerald-600'}`}>
                                 Risk: {record.riskScore}
                               </span>
                             </div>
                             <p className="text-sm font-bold text-gray-900 mb-2">Symptoms</p>
                             <p className="text-sm text-gray-600 line-clamp-2 italic">"{record.symptoms}"</p>
                             <div className="mt-4 pt-4 border-t border-gray-200/50">
                               <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">AI Triage Summary</p>
                               <p className="text-xs text-gray-500 font-medium">{record.aiAnalysis}</p>
                             </div>
                          </div>
                        ))}
                     </div>

                     <button 
                        onClick={() => {
                           setPassportModalOpen(false);
                           setScannedPatientData(null);
                           setPassportToken('');
                        }}
                        className="w-full bg-gray-900 text-white font-black py-4 rounded-2xl hover:bg-black transition-colors"
                     >
                        Close Registry
                     </button>
                   </div>
                 )}
               </div>
               
               {/* Background Decorative Element */}
               <div className="absolute top-0 right-0 w-64 h-64 bg-primary-50 rounded-full -mr-32 -mt-32 blur-3xl z-0 opacity-50"></div>
            </div>
          </div>
        )}

        {/* Emergency SOS Modal Interceptor */}
        {emergencyAlert && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-red-900/80 backdrop-blur-sm p-4 animate-in fade-in duration-300">
            <div className="bg-white rounded-3xl p-8 shadow-2xl max-w-lg w-full ring-8 ring-red-500/50">
               <div className="flex items-center justify-center mb-6">
                 <div className="bg-red-100 p-4 rounded-full animate-pulse">
                   <Activity className="h-12 w-12 text-red-600" />
                 </div>
               </div>
               
               <h2 className="text-3xl font-black text-center text-red-600 uppercase tracking-widest mb-2">SOS Emergency</h2>
               <p className="text-center text-gray-500 font-medium mb-8">A patient has triggered a high-priority distress signal in your vicinity.</p>
               
               <div className="bg-gray-50 rounded-2xl p-6 border border-gray-200 mb-8 space-y-4">
                 <div className="flex justify-between items-center border-b border-gray-200 pb-3">
                   <span className="text-gray-500 text-sm font-semibold uppercase">Patient Name</span>
                   <span className="text-gray-900 font-bold text-lg">{emergencyAlert.patientName}</span>
                 </div>
                 <div className="flex justify-between items-center border-b border-gray-200 pb-3">
                   <span className="text-gray-500 text-sm font-semibold uppercase">Blood Type</span>
                   <span className="text-red-600 font-bold text-lg bg-red-50 px-3 py-1 rounded-lg">{emergencyAlert.bloodGroup}</span>
                 </div>
                 <div className="flex justify-between items-center pt-1">
                   <span className="text-gray-500 text-sm font-semibold uppercase">Contact No.</span>
                   <span className="text-gray-900 font-bold text-lg">{emergencyAlert.phone}</span>
                 </div>
               </div>

               <div className="flex flex-col gap-3">
                 <a 
                   href={`https://www.google.com/maps/search/?api=1&query=${emergencyAlert.lat},${emergencyAlert.lng}`}
                   target="_blank"
                   rel="noopener noreferrer"
                   className="w-full bg-red-600 hover:bg-red-700 text-white font-bold text-lg py-4 rounded-xl flex items-center justify-center gap-2 shadow-lg transition-all hover:scale-[1.02]"
                 >
                   <MapPin className="h-6 w-6" /> Track Live Location
                 </a>
                 <button 
                   onClick={() => setEmergencyAlert(null)}
                   className="w-full bg-white hover:bg-gray-50 text-gray-500 border border-gray-200 font-bold text-sm py-3 rounded-xl transition-colors"
                 >
                   Dismiss Alert
                 </button>
               </div>
            </div>
          </div>
        )}

      </div>
    </>
  );
};

export default DoctorDashboard;
