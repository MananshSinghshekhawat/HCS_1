import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import api from '../utils/api';
import { toast } from 'react-toastify';
import { 
  Activity, PlusCircle, CheckCircle, Clock, Stethoscope, 
  Loader2, UserCircle2, Download, TrendingUp, ShieldAlert, 
  QrCode as QrIcon 
} from 'lucide-react';
import { useUIStore } from '../store/uiStore';
import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import type { RootState } from '../store/store';
import { format } from 'date-fns';
import { DayPicker } from 'react-day-picker';
import 'react-day-picker/dist/style.css';
import { io } from 'socket.io-client';
import { motion, AnimatePresence } from 'framer-motion';
import LiveHealthcareMap from '../components/Map/LiveHealthcareMap';
// @ts-ignore
import { QRCodeCanvas } from 'qrcode.react';

const schema = yup.object().shape({
  symptoms: yup.string().required('Symptoms description is required').min(10, 'Please describe in more detail'),
  medicalHistory: yup.string().required('Brief medical history is required'),
  preferredDate: yup.date().typeError('Must be a valid date').required('Preferred date is required'),
});

interface Consultation {
  _id: string;
  doctor: {
    _id: string;
    firstName: string;
    lastName: string;
  };
  symptoms: string;
  status: string;
  createdAt: string;
  prescription?: {
    medications: string[];
    instructions: string;
    pdfUrl?: string;
    issuedAt: string;
  };
  scheduledTime?: string;
}

const VirtualWaitingRoom = ({ consultationId }: { consultationId: string }) => {
  const [status, setStatus] = useState<any>(null);

  useEffect(() => {
    const fetchStatus = async () => {
      try {
        const { data } = await api.get(`/patients/consultations/${consultationId}/status`);
        setStatus(data);
      } catch (e) {}
    }
    fetchStatus();
    const interval = setInterval(fetchStatus, 60000);
    return () => clearInterval(interval);
  }, [consultationId]);

  if (!status) return (
    <div className="bg-gray-50 flex items-center justify-center p-3 rounded mt-3">
       <Loader2 className="w-4 h-4 text-gray-400 animate-spin" />
    </div>
  );

  return (
    <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mt-3 flex items-center justify-between">
      <div className="flex items-center gap-3">
         <Clock className="w-6 h-6 text-blue-600 animate-pulse" />
         <div>
           <p className="text-sm font-bold text-blue-900">Virtual Waiting Room</p>
           <p className="text-xs font-medium text-blue-700">
             {status.queuePosition === 0 ? "You're next in line!" : `Doctor is seeing ${status.queuePosition} patients before you.`}
           </p>
         </div>
      </div>
      <div className="text-right">
         <p className="text-xs font-semibold text-blue-800 uppercase tracking-wider">Est. Wait</p>
         <p className="text-xl font-black text-blue-900">{status.estimatedWaitTimeMins}<span className="text-sm font-semibold text-blue-700 ml-1">min</span></p>
      </div>
    </div>
  );
};

const PatientDashboard = () => {
  const { isLoading, setIsLoading } = useUIStore();
  const [consultations, setConsultations] = useState<Consultation[]>([]);
  const [doctors, setDoctors] = useState<any[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [recommendation, setRecommendation] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'profile'>('dashboard');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const { userInfo } = useSelector((state: RootState) => state.auth);
  const [passportToken, setPassportToken] = useState<string | null>(null);

  // Scheduling State
  const [scheduleModalOpenFor, setScheduleModalOpenFor] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date());
  const [availableSlots, setAvailableSlots] = useState<string[]>([]);
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null);
  const [isScheduling, setIsScheduling] = useState(false);

  useEffect(() => {
    fetchPassportToken();
  }, []);

  const fetchPassportToken = async () => {
    try {
      const { data } = await api.get('/patients/passport-token');
      setPassportToken(data.token);
    } catch (e) {
      console.error('Failed to fetch passport token');
    }
  };

  // SOS State
  const [isSOSActive, setIsSOSActive] = useState(false);

  const { register, handleSubmit, reset, trigger, formState: { errors } } = useForm({
    resolver: yupResolver(schema),
    mode: 'onChange'
  });

  const [step, setStep] = useState(1);

  useEffect(() => {
    fetchConsultations();
    fetchDoctors();
  }, []);

  const fetchDoctors = async () => {
    try {
      const { data } = await api.get('/doctors');
      setDoctors(data);
    } catch (error) {
      console.error('Failed to fetch doctors', error);
    }
  };

  const fetchConsultations = async () => {
    try {
      const { data } = await api.get('/patients/consultations');
      setConsultations(data);
    } catch (error) {
      toast.error('Failed to fetch consultations');
    }
  };

  const onSubmit = async (data: any) => {
    setIsLoading(true);
    setRecommendation(null);

    const submitData = async (locationPayload: any) => {
      try {
        const payload = { ...data, location: locationPayload };
        const res = await api.post('/patients/consultations', payload);
        const consultationId = res.data.consultation?._id || res.data._id; // Fallback based on backend return structure

        // Handle File Upload if selected
        if (selectedFile && consultationId) {
          const formData = new FormData();
          formData.append('report', selectedFile);
          await api.post(`/upload/${consultationId}`, formData, {
            headers: {
              'Content-Type': 'multipart/form-data'
            }
          });
          toast.success('Consultation requested and report uploaded successfully!');
        } else {
          toast.success('Consultation requested successfully!');
        }

        setRecommendation(res.data);
        reset();
        setSelectedFile(null);
        setShowForm(false);
        setStep(1);
        fetchConsultations(); // refresh list
      } catch (error: any) {
        toast.error(error.response?.data?.message || 'Failed to submit form');
      } finally {
        setIsLoading(false);
      }
    };

    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => submitData({ lat: position.coords.latitude, lng: position.coords.longitude }),
        () => submitData(null),
        { enableHighAccuracy: true, timeout: 5000 }
      );
    } else {
      submitData(null);
    }
  };

  const handleOpenScheduleModal = async (doctorId: string, consultationId: string) => {
    setScheduleModalOpenFor(consultationId);
    setSelectedDate(new Date());
    setSelectedSlot(null);
    fetchSlotsForDate(doctorId, new Date());
  };

  const fetchSlotsForDate = async (doctorId: string, date: Date) => {
    try {
      const formattedDate = format(date, 'yyyy-MM-dd');
      const { data } = await api.get(`/doctors/${doctorId}/slots?date=${formattedDate}`);
      setAvailableSlots(data);
    } catch {
      toast.error('Failed to fetch slots');
    }
  };

  const handleDateSelect = async (date: Date | undefined) => {
    setSelectedDate(date);
    setSelectedSlot(null);
    if (date) {
      const c = consultations.find(x => x._id === scheduleModalOpenFor);
      if (c) fetchSlotsForDate(c.doctor._id, date);
    }
  };

  const confirmSchedule = async () => {
    if (!selectedSlot || !scheduleModalOpenFor) return;
    setIsScheduling(true);
    try {
      await api.put(`/patients/consultations/${scheduleModalOpenFor}/schedule`, { scheduledTime: selectedSlot });
      toast.success('Consultation scheduled successfully');
      setScheduleModalOpenFor(null);
      fetchConsultations();
    } catch {
      toast.error('Failed to schedule');
    } finally {
      setIsScheduling(false);
    }
  };

  const handleSOS = () => {
    if (!("geolocation" in navigator)) {
      toast.error("Geolocation is not supported by your browser");
      return;
    }
    
    setIsSOSActive(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const payload = {
          patientName: `${userInfo?.firstName} ${userInfo?.lastName}`,
          phone: userInfo?.phone || 'Not Provided',
          bloodGroup: userInfo?.bloodGroup || 'Unknown',
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          timestamp: new Date().toISOString()
        };
        
        const socket = io('http://localhost:5000');
        socket.emit('triggerSOS', payload);
        
        toast.error("🚨 HIGH PRIORITY SOS DISPATCHED TO ALL DOCTORS 🚨", { autoClose: 5000, theme: "colored" });
        setIsSOSActive(false);
        setTimeout(() => socket.disconnect(), 5000);
      },
      () => {
        setIsSOSActive(false);
        toast.error("Failed to get location. Please allow location access.");
      },
      { enableHighAccuracy: true }
    );
  };

  return (
    <>
      <div className="max-w-7xl mx-auto py-6 md:py-10 px-4 sm:px-6 lg:px-8 space-y-8">
        
        {/* Recommendation Overlay / AI Match Result */}
        <AnimatePresence>
          {recommendation && (
            <motion.div 
               initial={{ opacity: 0, y: 50, scale: 0.95 }}
               animate={{ opacity: 1, y: 0, scale: 1 }}
               exit={{ opacity: 0, scale: 0.95 }}
               className="space-y-4 mb-4"
            >
              <div className="bg-gradient-to-br from-primary-600 to-primary-800 rounded-3xl p-6 md:p-8 border border-primary-500 shadow-xl shadow-primary-500/20 relative overflow-hidden touch-pan-y">
                <div className="absolute top-0 right-0 -mt-10 -mr-10 w-48 h-48 bg-white/10 rounded-full blur-2xl"></div>
                <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center gap-6">
                  <div className="bg-white/20 p-4 rounded-2xl backdrop-blur-md shadow-inner border border-white/20">
                    <CheckCircle className="h-10 w-10 text-white" />
                  </div>
                  <div className="flex-1">
                    <h2 className="text-2xl font-black text-white mb-2 flex items-center gap-2">
                      Primary AI Match
                    </h2>
                    <p className="text-primary-100 text-sm md:text-base leading-relaxed mb-4">
                      Based on your symptoms and proximity, our Engine matched you with a verified specialist in <span className="font-bold text-white bg-white/20 px-2 py-0.5 rounded-md">{recommendation.assignedDoctor?.specialty || recommendation.recommendedSpecialty}</span>.
                    </p>
                    
                    <div className="bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-white/20 flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <div className="bg-white p-2 rounded-xl">
                          <Stethoscope className="h-6 w-6 text-primary-600" />
                        </div>
                        <div>
                          <p className="font-bold text-white text-lg tracking-wide">Dr. {recommendation.assignedDoctor?.name || 'Unknown'}</p>
                          <p className="text-xs text-primary-200 uppercase font-semibold tracking-wider">Top Weighted Provider • {recommendation.assignedDoctor?.distance}km</p>
                        </div>
                      </div>
                      
                      <button onClick={() => setRecommendation(null)} className="px-5 py-2.5 bg-white text-primary-700 font-bold text-sm rounded-xl hover:bg-primary-50 transition-colors shadow-sm w-full md:w-auto text-center">
                        Confirm & View Room
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Ranked Alternatives */}
              {recommendation.rankedMatches && recommendation.rankedMatches.length > 1 && (
                <div className="bg-white border border-gray-200 rounded-3xl p-6 shadow-sm">
                  <h3 className="text-sm font-black text-gray-400 uppercase tracking-widest mb-4 flex items-center gap-2">
                    <TrendingUp className="h-4 w-4" /> Top Healthcare Alternatives
                  </h3>
                  <div className="space-y-3">
                    {recommendation.rankedMatches.slice(1).map((match: any) => (
                      <div key={match.id} className="group bg-gray-50 hover:bg-primary-50 p-4 rounded-2xl border border-gray-100 hover:border-primary-200 transition-all flex items-center justify-between gap-4">
                        <div className="flex items-center gap-3">
                          <div className="bg-white p-2 rounded-xl shadow-sm group-hover:shadow-md transition-shadow">
                            <UserCircle2 className="h-5 w-5 text-gray-400 group-hover:text-primary-600" />
                          </div>
                          <div>
                            <p className="font-bold text-gray-900 text-sm">{match.name}</p>
                            <p className="text-[10px] text-gray-500 font-medium">{match.specialty} • {match.distance} km</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-4">
                          <div className="text-right hidden sm:block">
                            <p className="text-[10px] font-black text-primary-600 uppercase">Match Score</p>
                            <p className="text-xs font-bold text-gray-900">{match.score}%</p>
                          </div>
                          <div className="h-8 w-px bg-gray-200"></div>
                          <div className="text-right">
                            <p className="text-[10px] font-black text-orange-500 uppercase">Wait Time</p>
                            <p className="text-xs font-bold text-gray-900">~{match.activeConsults * 15}m</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Tabs Navigation */}
        <div className="flex gap-2 overflow-x-auto pb-4 hide-scrollbar snap-x">
          <button
            onClick={() => setActiveTab('dashboard')}
            className={`flex-shrink-0 px-6 py-3 rounded-2xl font-bold text-sm transition-all snap-start ${
              activeTab === 'dashboard' 
                ? 'bg-primary-600 text-white shadow-lg shadow-primary-500/30' 
                : 'bg-white text-gray-500 hover:bg-gray-50 border border-gray-100 shadow-sm'
            }`}
          >
            Health Tracking
          </button>
          <button
            onClick={() => setActiveTab('profile')}
            className={`flex-shrink-0 px-6 py-3 rounded-2xl font-bold text-sm transition-all snap-start ${
              activeTab === 'profile' 
                ? 'bg-primary-600 text-white shadow-lg shadow-primary-500/30' 
                : 'bg-white text-gray-500 hover:bg-gray-50 border border-gray-100 shadow-sm'
            }`}
          >
            My Profile
          </button>
        </div>

        {activeTab === 'dashboard' && (
          <motion.div 
            initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}
            className="space-y-8"
          >
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white p-6 rounded-3xl border border-gray-100 shadow-sm">
              <div className="flex items-center gap-4">
                <div className="bg-primary-50 p-3 rounded-2xl">
                  <Activity className="text-primary-600 h-8 w-8" /> 
                </div>
                <div>
                  <h1 className="text-2xl md:text-3xl font-black text-gray-900 tracking-tight">
                    My Health
                  </h1>
                  <p className="text-sm font-medium text-gray-500">Track and manage your medical journey.</p>
                </div>
              </div>
              <button
                onClick={() => setShowForm(!showForm)}
                className="w-full md:w-auto flex justify-center items-center gap-2 py-3 px-6 rounded-xl shadow-lg shadow-primary-500/30 text-sm font-bold text-white bg-gradient-to-r from-primary-600 to-primary-500 hover:from-primary-700 hover:to-primary-600 transition-all active:scale-95"
              >
                {showForm ? 'Cancel Request' : <><PlusCircle className="h-5 w-5" /> Start AI Triage</>}
              </button>
            </div>
            
            <LiveHealthcareMap />

        {/* New Consultation Form */}
        <AnimatePresence>
          {showForm && (
            <motion.div 
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden"
            >
              <div className="bg-white border border-gray-200 p-6 md:p-8 rounded-3xl shadow-sm mb-4">
                <div className="mb-6 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="bg-secondary-50 p-2 rounded-xl text-secondary-600">
                      <Activity className="h-6 w-6" />
                    </div>
                    <h3 className="text-xl font-bold text-gray-900">Virtual Triage Input</h3>
                  </div>
                  <div className="flex gap-1">
                    {[1, 2, 3].map(i => (
                      <div key={i} className={`h-2 w-8 rounded-full transition-colors ${step >= i ? 'bg-primary-600' : 'bg-gray-200'}`} />
                    ))}
                  </div>
                </div>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
              <AnimatePresence mode="wait">
                {step === 1 && (
                  <motion.div key="step1" initial={{ x: -20, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: 20, opacity: 0 }} className="space-y-6">
                    <div>
                      <label className="block text-sm font-medium text-gray-700">Detailed Symptoms (be as specific as possible for better matching)</label>
                      <textarea
                        {...register('symptoms')}
                        className="mt-1 input-field"
                        rows={4}
                        placeholder="e.g. Sharp chest pain when breathing deeply, accompanied by nausea..."
                      ></textarea>
                      {errors.symptoms && <p className="mt-1 text-sm text-red-600">{errors.symptoms.message}</p>}
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700">Attach Medical Report / Prescription (Optional)</label>
                      <p className="text-xs text-gray-500 mb-2">Upload an image (JPG/PNG) for automatic OCR summary, or a .DCM file for X-Rays.</p>
                      <input
                        type="file"
                        accept="image/jpeg, image/png, application/dicom, .dcm"
                        onChange={(e) => {
                          if (e.target.files && e.target.files.length > 0) {
                            setSelectedFile(e.target.files[0]);
                          }
                        }}
                        className="mt-1 block w-full text-sm text-gray-500
                          file:mr-4 file:py-2 file:px-4
                          file:rounded-full file:border-0
                          file:text-sm file:font-semibold
                          file:bg-primary-50 file:text-primary-700
                          hover:file:bg-primary-100"
                      />
                    </div>
                    <div className="flex justify-end pt-6 border-t border-gray-100">
                      <button type="button" onClick={async () => { const valid = await trigger('symptoms'); if (valid) setStep(2); }} className="px-6 py-2 bg-primary-600 text-white rounded-xl font-bold shadow-sm hover:bg-primary-700">Next Step</button>
                    </div>
                  </motion.div>
                )}

                {step === 2 && (
                  <motion.div key="step2" initial={{ x: -20, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: 20, opacity: 0 }} className="space-y-6">
                    <div>
                      <label className="block text-sm font-medium text-gray-700">Medical History</label>
                      <textarea
                        {...register('medicalHistory')}
                        className="mt-1 input-field"
                        rows={3}
                        placeholder="e.g. Diagnosed with asthma in 2015. Taking Albuterol."
                      ></textarea>
                      {errors.medicalHistory && <p className="mt-1 text-sm text-red-600">{errors.medicalHistory.message}</p>}
                    </div>
                    <div className="flex justify-between pt-6 border-t border-gray-100">
                      <button type="button" onClick={() => setStep(1)} className="px-6 py-2 bg-gray-100 text-gray-700 rounded-xl font-bold shadow-sm hover:bg-gray-200">Back</button>
                      <button type="button" onClick={async () => { const valid = await trigger('medicalHistory'); if (valid) setStep(3); }} className="px-6 py-2 bg-primary-600 text-white rounded-xl font-bold shadow-sm hover:bg-primary-700">Next Step</button>
                    </div>
                  </motion.div>
                )}

                {step === 3 && (
                  <motion.div key="step3" initial={{ x: -20, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: 20, opacity: 0 }} className="space-y-6">
                    <div>
                      <label className="block text-sm font-medium text-gray-700">Preferred Consultation Date</label>
                      <input
                        type="date"
                        {...register('preferredDate')}
                        className="mt-1 input-field"
                      />
                      {errors.preferredDate && <p className="mt-1 text-sm text-red-600">{errors.preferredDate.message}</p>}
                    </div>
                    <div className="flex justify-between pt-6 border-t border-gray-100">
                      <button type="button" onClick={() => setStep(2)} className="px-6 py-2 bg-gray-100 text-gray-700 rounded-xl font-bold shadow-sm hover:bg-gray-200">Back</button>
                      <button
                        type="submit"
                        disabled={isLoading}
                        className="flex justify-center items-center gap-2 py-2 px-8 rounded-xl shadow-lg shadow-primary-500/30 text-sm font-bold text-white bg-gradient-to-r from-primary-600 to-primary-500 hover:from-primary-700 hover:to-primary-600 transition-all active:scale-95 disabled:opacity-50"
                      >
                        {isLoading ? <Loader2 className="animate-spin h-5 w-5 mx-auto" /> : 'Run Analysis'}
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </form>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Health Passport / QR ID Section */}
        <div className="bg-gradient-to-br from-primary-600 to-primary-700 rounded-3xl p-8 mb-8 text-white shadow-xl shadow-primary-500/20 relative overflow-hidden">
          <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-8">
            <div className="space-y-4 text-center md:text-left">
              <div className="flex items-center justify-center md:justify-start gap-2 bg-white/20 w-fit px-4 py-1 rounded-full backdrop-blur-md mx-auto md:mx-0">
                <QrIcon className="w-4 h-4" />
                <span className="text-xs font-bold uppercase tracking-widest">Unified Health ID</span>
              </div>
              <h2 className="text-3xl font-black tracking-tight">Your Digital Health Passport</h2>
              <p className="text-primary-100 font-medium max-w-md">
                Present this QR code at any NGO or Network Hospital for instant access to your AI triage history & medical reports.
              </p>
              <div className="flex flex-wrap items-center justify-center md:justify-start gap-4 pt-2">
                <div className="flex items-center gap-2 text-sm bg-white/10 px-3 py-2 rounded-xl backdrop-blur-sm">
                   <ShieldAlert className="w-4 h-4 text-yellow-300" />
                   <span className="font-bold text-yellow-50">Secure Token Active</span>
                </div>
              </div>
            </div>

            <div className="bg-white p-4 rounded-3xl shadow-2xl rotate-2 hover:rotate-0 transition-transform duration-500">
               {passportToken ? (
                 <QRCodeCanvas 
                    value={passportToken} 
                    size={160} 
                    level="H"
                    includeMargin={true}
                    imageSettings={{
                      src: "/logo.png",
                      x: undefined,
                      y: undefined,
                      height: 24,
                      width: 24,
                      excavate: true,
                    }}
                 />
               ) : (
                 <div className="w-40 h-40 flex items-center justify-center bg-gray-50 rounded-2xl">
                    <Loader2 className="w-8 h-8 text-primary-200 animate-spin" />
                 </div>
               )}
            </div>
          </div>
          
          {/* Decorative Elements */}
          <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -mr-32 -mt-32 blur-3xl"></div>
          <div className="absolute bottom-0 left-0 w-48 h-48 bg-primary-400/20 rounded-full -ml-24 -mb-24 blur-2xl"></div>
        </div>

        {/* Consultations and Doctors Sections */}
        <div className="space-y-4">
          <h3 className="text-xl font-black text-gray-900 uppercase tracking-tight flex items-center gap-2">
            <Activity className="text-primary-600" /> Active Consultations
          </h3>
          {/* List Implementation Remains Same, styling updated implicitly via global classes or just layout wraps */}

        {consultations.length === 0 ? (
          <div className="text-center bg-white p-10 rounded-xl border border-gray-200 shadow-sm text-gray-500">
            No consultations found. Click "New Request" to get started.
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {consultations.map(c => (
              <div key={c._id} className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow">
                <div className="flex justify-between items-start mb-4">
                   <div className="flex items-center gap-3">
                     <div className="bg-primary-50 p-2.5 rounded-xl">
                       <Stethoscope className="h-6 w-6 text-primary-600" />
                     </div>
                     <div>
                       <h4 className="font-bold text-gray-900">Dr. {c.doctor.lastName}</h4>
                       <p className="text-xs text-gray-500">{new Date(c.createdAt).toLocaleDateString()}</p>
                     </div>
                   </div>
                   <span className={`px-2 py-1 flex items-center gap-1 rounded-full text-xs font-semibold ${c.status === 'Pending' ? 'bg-yellow-100 text-yellow-800' : c.status === 'Scheduled' ? 'bg-blue-100 text-blue-800' : 'bg-green-100 text-green-800'}`}>
                     {c.status === 'Pending' || c.status === 'Scheduled' ? <Clock className="h-3 w-3" /> : <CheckCircle className="h-3 w-3" />}
                     {c.status}
                   </span>
                </div>
                
                {c.status === 'Scheduled' && c.scheduledTime && (
                  <div className="mb-4">
                    <p className="text-sm font-medium text-gray-700 bg-blue-50 inline-block px-3 py-1 rounded-full border border-blue-100 mb-2">
                       Scheduled for: {format(new Date(c.scheduledTime), 'MMM d, yyyy @ h:mm a')}
                    </p>
                    <VirtualWaitingRoom consultationId={c._id} />
                  </div>
                )}

                {c.status === 'Pending' && (
                  <div className="mb-4 bg-yellow-50 p-3 rounded-lg border border-yellow-200">
                    <p className="text-sm text-yellow-800 font-medium mb-2">Doctor assigned. Please select a time slot to confirm your appointment.</p>
                    <button 
                      onClick={() => handleOpenScheduleModal(c.doctor._id, c._id)}
                      className="w-full bg-yellow-500 hover:bg-yellow-600 text-white py-2 rounded-lg text-sm font-bold transition-colors"
                    >
                      Pick a Slot
                    </button>
                  </div>
                )}

                <p className="text-sm text-gray-600 mb-6 line-clamp-3">
                  <span className="font-semibold text-gray-800">Symptoms:</span> {c.symptoms}
                </p>

                <div className="pt-4 border-t border-gray-100 flex justify-between items-center">
                  {c.prescription?.pdfUrl ? (
                    <a href={`http://localhost:5000${c.prescription.pdfUrl}`} target="_blank" rel="noopener noreferrer" className="text-emerald-600 hover:text-emerald-700 text-sm font-semibold transition-colors flex items-center gap-1 bg-emerald-50 px-3 py-1.5 rounded-full">
                      <Download className="h-4 w-4" /> Rx PDF
                    </a>
                  ) : <span className="text-gray-400 text-xs italic">Awaiting Rx</span>}
                  <Link to={`/chat/${c._id}/${c.doctor._id}`} className="text-primary-600 hover:text-primary-700 text-sm font-semibold transition-colors">
                     Chat Room
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
        {/* Doctors List */}
        <h3 className="text-xl font-bold text-gray-900 mb-6 mt-12">Our Verified Specialists</h3>
        {doctors.length === 0 ? (
          <div className="text-center bg-white p-10 rounded-xl border border-gray-200 shadow-sm text-gray-500">
            No specialists available at the moment.
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {doctors.map(doc => (
              <div key={doc._id} className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow">
                <div className="flex items-center gap-4 mb-4">
                  <div className="bg-primary-50 p-3 rounded-full">
                    <UserCircle2 className="h-8 w-8 text-primary-600" />
                  </div>
                  <div>
                    <h4 className="font-bold text-gray-900">Dr. {doc.user.lastName}</h4>
                    <p className="text-sm text-primary-600 font-medium">{doc.specialty}</p>
                  </div>
                </div>
                <div className="space-y-2 text-sm text-gray-600 mb-6 border-t border-gray-100 pt-4">
                  <p><span className="font-medium text-gray-700">Experience:</span> {doc.experienceYears} Years</p>
                  <p><span className="font-medium text-gray-700">Fee:</span> ${doc.consultationFee}</p>
                  <p className="line-clamp-2"><span className="font-medium text-gray-700">Bio:</span> {doc.bio}</p>
                </div>
                <div className="pt-4 border-t border-gray-100 flex justify-end gap-3">
                  <Link to={`/chat/direct/${doc.user._id}`} className="btn-primary w-full text-center py-2 text-sm flex justify-center items-center">
                    Chat with Doctor
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
        </div>
      </motion.div>
    )}

        {activeTab === 'profile' && (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-8 max-w-4xl mx-auto">
            <h2 className="text-2xl font-bold text-gray-900 mb-6 border-b border-gray-100 pb-4 flex items-center gap-3">
              <UserCircle2 className="text-primary-600 h-8 w-8" />
              Personal Information
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-y-6 gap-x-12">
              <div>
                <p className="text-sm font-medium text-gray-500">Full Name</p>
                <p className="mt-1 text-lg text-gray-900 font-medium">{userInfo?.firstName} {userInfo?.lastName}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-500">Email Address</p>
                <p className="mt-1 text-lg text-gray-900">{userInfo?.email}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-500">Phone Number</p>
                <p className="mt-1 text-lg text-gray-900">{userInfo?.phone || 'Not provided'}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-500">Date of Birth</p>
                <p className="mt-1 text-lg text-gray-900">{userInfo?.dateOfBirth ? new Date(userInfo.dateOfBirth).toLocaleDateString() : 'Not provided'}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-500">Gender</p>
                <p className="mt-1 text-lg text-gray-900">{userInfo?.gender || 'Not provided'}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-500">Blood Group</p>
                <p className="mt-1 text-lg text-gray-900">{userInfo?.bloodGroup || 'Not provided'}</p>
              </div>
              <div className="md:col-span-2">
                <p className="text-sm font-medium text-gray-500">Address</p>
                <p className="mt-1 text-lg text-gray-900">{userInfo?.address || 'Not provided'}</p>
              </div>
            </div>

            {/* Health Passport Section */}
            <div className="mt-8 pt-8 border-t border-gray-100 flex flex-col md:flex-row items-center gap-8 bg-gray-50 p-6 rounded-2xl">
              <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm flex-shrink-0">
                <QRCodeCanvas value={userInfo?._id || 'unknown'} size={150} />
              </div>
              <div>
                <h3 className="text-xl font-bold text-gray-900 mb-2">Unified Health Passport</h3>
                <p className="text-gray-600 text-sm mb-4">
                  This QR code securely connects your health records across our entire Enterprise Network. Present this code to any affiliated Hospital, Clinic, or NGO to grant them instant access to your unified medical history, AI summaries, and previous prescriptions.
                </p>
                <div className="bg-primary-50 text-primary-800 px-4 py-2 rounded-lg text-sm font-semibold inline-block border border-primary-100">
                  Global ID: <span className="font-mono">{userInfo?._id}</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Schedule Modal Overlay */}
        {scheduleModalOpenFor && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="bg-white rounded-2xl p-6 shadow-2xl max-w-3xl w-full flex flex-col md:flex-row gap-8">
               {/* Left: Calendar */}
               <div className="md:border-r border-gray-200 md:pr-8">
                 <h2 className="text-xl font-bold text-gray-900 mb-4">Pick a Date</h2>
                 <DayPicker
                   mode="single"
                   selected={selectedDate}
                   onSelect={handleDateSelect}
                   disabled={{ before: new Date() }} // Prevent past dates
                   className="border border-gray-100 rounded-xl p-3 shadow-sm"
                 />
               </div>

               {/* Right: Slots */}
               <div className="flex-1">
                 <h2 className="text-xl font-bold text-gray-900 mb-4">Available Slots</h2>
                 {selectedDate ? (
                   <div className="space-y-4">
                     <p className="text-sm text-gray-600 font-medium pb-2 border-b border-gray-100">
                       {format(selectedDate, 'EEEE, MMMM d, yyyy')}
                     </p>
                     
                     {availableSlots.length > 0 ? (
                       <div className="grid grid-cols-2 gap-3 max-h-64 overflow-y-auto pr-2 custom-scrollbar">
                         {availableSlots.map(slotStr => {
                            const dateObj = new Date(slotStr);
                            const isSelected = selectedSlot === slotStr;
                            return (
                              <button
                                key={slotStr}
                                onClick={() => setSelectedSlot(slotStr)}
                                className={`py-2 px-3 rounded-lg text-sm font-semibold border transition-all ${
                                  isSelected 
                                    ? 'bg-primary-600 text-white border-primary-600 shadow-md ring-2 ring-primary-300 ring-offset-1' 
                                    : 'bg-white text-gray-700 border-gray-200 hover:border-primary-400 hover:bg-primary-50'
                                }`}
                              >
                                {format(dateObj, 'h:mm a')}
                              </button>
                            )
                         })}
                       </div>
                     ) : (
                       <div className="py-8 text-center text-gray-500 bg-gray-50 rounded-lg">
                         No slots available for this date.<br/>Please try another day.
                       </div>
                     )}

                     <div className="pt-6 mt-4 border-t border-gray-100 flex justify-end gap-3">
                       <button 
                         onClick={() => setScheduleModalOpenFor(null)} 
                         className="px-5 py-2 rounded-lg font-medium text-gray-600 hover:bg-gray-100 transition-colors"
                       >
                         Cancel
                       </button>
                       <button 
                         onClick={confirmSchedule}
                         disabled={!selectedSlot || isScheduling}
                         className="px-5 py-2 rounded-lg font-bold text-white bg-primary-600 hover:bg-primary-700 disabled:opacity-50 transition-colors flex items-center gap-2 shadow-sm"
                       >
                         {isScheduling && <Loader2 className="w-4 h-4 animate-spin" />}
                         Confirm Booking
                       </button>
                     </div>
                   </div>
                 ) : (
                   <div className="py-12 text-center text-gray-400">
                     Please select a date from the calendar first.
                   </div>
                 )}
               </div>
            </div>
          </div>
        )}

        {/* Global Floating SOS Button */}
        <button
          onClick={handleSOS}
          disabled={isSOSActive}
          className={`fixed bottom-24 md:bottom-10 right-6 md:right-10 z-[60] rounded-full w-16 h-16 md:w-20 md:h-20 shadow-2xl flex items-center justify-center transition-all ${
            isSOSActive ? 'bg-red-800 scale-95 opacity-80 cursor-wait' : 'bg-red-600 hover:bg-red-700 hover:scale-105 animate-pulse ring-4 ring-red-200'
          }`}
          title="Emergency SOS"
        >
          <div className="absolute inset-0 rounded-full animate-ping bg-red-400 opacity-20"></div>
          <span className="text-white font-black text-lg md:text-xl tracking-wider select-none z-10">SOS</span>
        </button>
      </div>
    </>
  );
};

export default PatientDashboard;
