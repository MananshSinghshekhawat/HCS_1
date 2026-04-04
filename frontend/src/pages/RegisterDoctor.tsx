import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import api from '../utils/api';
import { toast } from 'react-toastify';
import { useNavigate } from 'react-router-dom';
import { Loader2, Stethoscope } from 'lucide-react';
import { useUIStore } from '../store/uiStore';
import { useDispatch } from 'react-redux';
import { setCredentials } from '../store/slices/authSlice';
import { motion, AnimatePresence } from 'framer-motion';
import { useState } from 'react';

const schema = yup.object().shape({
  specialty: yup.string().required('Specialty is required'),
  licenseNumber: yup.string().required('License Number is required'),
  experienceYears: yup.number().typeError('Must be a number').positive().integer().required(),
  consultationFee: yup.number().typeError('Must be a number').positive().required(),
  medicalCollege: yup.string().required('Medical College is required'),
  clinicAddress: yup.string().required('Clinic Address is required'),
  certificates: yup.string().required('Please list at least one certificate'),
  bio: yup.string().required('Bio is required').min(20, 'At least 20 characters'),
});

const RegisterDoctor = () => {
  const { isLoading, setIsLoading } = useUIStore();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [step, setStep] = useState(1);
  const { register, handleSubmit, trigger, formState: { errors } } = useForm({
    resolver: yupResolver(schema),
    mode: 'onTouched'
  });

  const handleNext = async () => {
    let fieldsToValidate: any = [];
    if (step === 1) fieldsToValidate = ['specialty', 'licenseNumber', 'experienceYears'];
    if (step === 2) fieldsToValidate = ['consultationFee', 'medicalCollege', 'clinicAddress'];
    
    const isStepValid = await trigger(fieldsToValidate);
    if (isStepValid) setStep(step + 1);
  };

  const handleBack = () => {
    setStep(step - 1);
  };

  const onSubmit = async (data: any) => {
    setIsLoading(true);
    try {
      // Split certificates by comma into an array before sending
      const submissionData = {
        ...data,
        certificates: data.certificates.split(',').map((c: string) => c.trim())
      };
      const res = await api.post('/doctors/register', submissionData);
      
      // Update Redux state with new DOCTOR role and token
      dispatch(setCredentials(res.data));
      
      toast.success("Registration successful! Welcome to the Doctor Portal.");
      
      // Navigate straight to the doctor dashboard
      navigate('/doctor');
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Registration failed');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      <div className="min-h-screen bg-slate-50 py-12 px-4 sm:px-6 lg:px-8 relative overflow-hidden flex items-center justify-center">
        {/* BACKGROUND ELEMENTS */}
        <div className="fixed inset-0 pointer-events-none z-0">
          <div className="absolute top-[-20%] left-[-10%] w-[60%] h-[60%] bg-primary-200/40 rounded-full blur-[120px] opacity-60 animate-pulse" />
          <div className="absolute bottom-[-20%] right-[-10%] w-[60%] h-[60%] bg-secondary-200/40 rounded-full blur-[120px] opacity-60" style={{ animationDelay: '1s' }} />
        </div>

        <div className="max-w-2xl w-full mx-auto bg-white/70 backdrop-blur-2xl border border-white/50 p-10 shadow-[0_8px_32px_rgba(0,0,0,0.04)] rounded-3xl relative z-10 overflow-hidden">
          
          <div className="text-center mb-8 relative z-20">
            <div className="inline-flex items-center justify-center p-3 bg-gradient-to-br from-primary-500 to-primary-700 rounded-2xl shadow-lg shadow-primary-500/30 mb-4">
              <Stethoscope className="h-8 w-8 text-white" />
            </div>
            <h2 className="text-3xl font-black bg-gradient-to-r from-gray-900 to-gray-600 bg-clip-text text-transparent">
              Doctor Registration
            </h2>
            <p className="mt-2 text-sm font-medium text-gray-500 tracking-wide uppercase">
              Step {step} of 3
            </p>
            
            {/* PROGRESS BAR */}
            <div className="mt-6 flex gap-2 w-full max-w-xs mx-auto">
              {[1, 2, 3].map(s => (
                <div key={s} className={`h-1.5 flex-1 rounded-full ${s <= step ? 'bg-primary-600' : 'bg-gray-200'}`} />
              ))}
            </div>
          </div>

          <form className="relative z-20" onSubmit={handleSubmit(onSubmit)}>
            <div className="min-h-[300px] relative">
              <AnimatePresence mode="wait">
                
                {step === 1 && (
                  <motion.div
                    key="step1"
                    initial={{ opacity: 0, x: 50 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -50 }}
                    transition={{ duration: 0.3 }}
                    className="space-y-6 absolute inset-0"
                  >
                    <div>
                      <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Specialty</label>
                      <select {...register('specialty')} className="w-full bg-white/50 border border-gray-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-200 rounded-xl px-4 py-3 text-gray-700 font-medium transition-all">
                        <option value="">Select Specialty</option>
                        <option value="General Physician">General Physician</option>
                        <option value="Orthopedics">Orthopedics</option>
                        <option value="Gynecology">Gynecology</option>
                        <option value="Psychiatry">Psychiatry</option>
                        <option value="Cardiology">Cardiology</option>
                        <option value="Dermatology">Dermatology</option>
                      </select>
                      {errors.specialty && <p className="mt-1 text-sm text-red-500 font-medium">{errors.specialty.message}</p>}
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">License Number</label>
                      <input
                        {...register('licenseNumber')}
                        className="w-full bg-white/50 border border-gray-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-200 rounded-xl px-4 py-3 text-gray-700 font-medium transition-all"
                        placeholder="e.g. MED123456"
                      />
                      {errors.licenseNumber && <p className="mt-1 text-sm text-red-500 font-medium">{errors.licenseNumber.message}</p>}
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Years of Experience</label>
                      <input
                        type="number"
                        {...register('experienceYears')}
                        className="w-full bg-white/50 border border-gray-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-200 rounded-xl px-4 py-3 text-gray-700 font-medium transition-all"
                        placeholder="e.g. 5"
                      />
                      {errors.experienceYears && <p className="mt-1 text-sm text-red-500 font-medium">{errors.experienceYears.message}</p>}
                    </div>
                  </motion.div>
                )}

                {step === 2 && (
                  <motion.div
                    key="step2"
                    initial={{ opacity: 0, x: 50 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -50 }}
                    transition={{ duration: 0.3 }}
                    className="space-y-6 absolute inset-0"
                  >
                    <div>
                      <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Consultation Fee ($)</label>
                      <input
                        type="number"
                        {...register('consultationFee')}
                        className="w-full bg-white/50 border border-gray-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-200 rounded-xl px-4 py-3 text-gray-700 font-medium transition-all"
                        placeholder="e.g. 150"
                      />
                      {errors.consultationFee && <p className="mt-1 text-sm text-red-500 font-medium">{errors.consultationFee.message}</p>}
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Medical College</label>
                      <input
                        {...register('medicalCollege')}
                        className="w-full bg-white/50 border border-gray-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-200 rounded-xl px-4 py-3 text-gray-700 font-medium transition-all"
                        placeholder="e.g. Harvard Medical School"
                      />
                      {errors.medicalCollege && <p className="mt-1 text-sm text-red-500 font-medium">{errors.medicalCollege.message}</p>}
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Clinic Address</label>
                      <input
                        {...register('clinicAddress')}
                        className="w-full bg-white/50 border border-gray-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-200 rounded-xl px-4 py-3 text-gray-700 font-medium transition-all"
                        placeholder="e.g. 123 Health Ave, NY"
                      />
                      {errors.clinicAddress && <p className="mt-1 text-sm text-red-500 font-medium">{errors.clinicAddress.message}</p>}
                    </div>
                  </motion.div>
                )}

                {step === 3 && (
                  <motion.div
                    key="step3"
                    initial={{ opacity: 0, x: 50 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -50 }}
                    transition={{ duration: 0.3 }}
                    className="space-y-6 absolute inset-0"
                  >
                    <div>
                      <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Professional Certificates</label>
                      <textarea
                        {...register('certificates')}
                        className="w-full bg-white/50 border border-gray-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-200 rounded-xl px-4 py-3 text-gray-700 font-medium transition-all"
                        rows={2}
                        placeholder="Comma separated certifications..."
                      ></textarea>
                      {errors.certificates && <p className="mt-1 text-sm text-red-500 font-medium">{errors.certificates.message}</p>}
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Professional Bio</label>
                      <textarea
                        {...register('bio')}
                        className="w-full bg-white/50 border border-gray-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-200 rounded-xl px-4 py-3 text-gray-700 font-medium transition-all"
                        rows={4}
                        placeholder="Describe your background and approach to care..."
                      ></textarea>
                      {errors.bio && <p className="mt-1 text-sm text-red-500 font-medium">{errors.bio.message}</p>}
                    </div>
                  </motion.div>
                )}

              </AnimatePresence>
            </div>

            {/* Navigation Buttons */}
            <div className="pt-8 flex justify-between gap-4 border-t border-gray-100 mt-8">
              {step > 1 && (
                <button
                  type="button"
                  onClick={handleBack}
                  className="px-6 py-3 rounded-xl border border-gray-200 text-gray-600 font-bold text-sm hover:bg-gray-50 transition-colors flex-1"
                >
                  Back
                </button>
              )}
              
              {step < 3 ? (
                <button
                  type="button"
                  onClick={handleNext}
                  className="px-6 py-3 rounded-xl bg-gray-900 text-white font-bold text-sm hover:bg-black transition-colors flex-1"
                >
                  Next Step
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={isLoading}
                  className="flex-1 flex justify-center items-center gap-2 py-3 px-6 rounded-xl shadow-lg shadow-primary-500/30 text-sm font-bold text-white bg-gradient-to-r from-primary-600 to-primary-500 hover:from-primary-700 hover:to-primary-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 disabled:opacity-50 transition-all"
                >
                  {isLoading ? <Loader2 className="animate-spin h-5 w-5" /> : 'Submit Application'}
                </button>
              )}
            </div>
          </form>
        </div>
      </div>
    </>
  );
};

export default RegisterDoctor;
