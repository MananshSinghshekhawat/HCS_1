import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { useDispatch } from 'react-redux';
import { setCredentials } from '../store/slices/authSlice';
import api from '../utils/api';
import { toast } from 'react-toastify';
import { Link, useNavigate } from 'react-router-dom';
import { HeartPulse, Loader2, ArrowRight, UserPlus } from 'lucide-react';
import { useUIStore } from '../store/uiStore';
import { motion, AnimatePresence } from 'framer-motion';

const schema = yup.object().shape({
  email: yup.string().email('Invalid email format').required('Email is required'),
  password: yup.string().min(6, 'Password must be at least 6 characters').required('Password is required'),
  firstName: yup.string().optional(),
  lastName: yup.string().optional(),
  phone: yup.string().optional(),
  dateOfBirth: yup.string().optional(),
  gender: yup.string().optional(),
  bloodGroup: yup.string().optional(),
  address: yup.string().optional(),
});

const Login = () => {
  const [isRegistering, setIsRegistering] = useState(false);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { isLoading, setIsLoading } = useUIStore();

  const { register, handleSubmit, formState: { errors }, reset } = useForm({
    resolver: yupResolver(schema),
  });

  const onSubmit = async (data: any) => {
    setIsLoading(true);
    try {
      if (isRegistering) {
        // Assume default patient registration for now via this unified login page
        // If they want to be a doctor, they register here first as Patient then upgrade inside.
        // Wait, the authController handles 'role' in the body. Let's pass Patient by default.
        const res = await api.post('/auth/register', {
          firstName: data.firstName,
          lastName: data.lastName,
          email: data.email,
          password: data.password,
          role: 'Patient',
          phone: data.phone,
          dateOfBirth: data.dateOfBirth,
          gender: data.gender,
          bloodGroup: data.bloodGroup,
          address: data.address
        });
        dispatch(setCredentials(res.data));
        toast.success("Registration successful!");
        navigate('/');
      } else {
        const res = await api.post('/auth/login', {
          email: data.email,
          password: data.password,
        });
        dispatch(setCredentials(res.data));
        toast.success("Welcome back!");
        navigate('/');
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Authentication failed');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 py-12 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
      {/* BACKGROUND ELEMENTS FOR GLASSMORPHISM */}
      <div className="fixed inset-0 pointer-events-none z-0">
        <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-primary-300/30 rounded-full blur-[100px] opacity-70 animate-pulse" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-secondary-300/30 rounded-full blur-[100px] opacity-70" style={{ animationDelay: '2s' }} />
      </div>

      <div className="max-w-md w-full space-y-8 bg-white/60 backdrop-blur-2xl border border-white/50 p-10 rounded-3xl shadow-[0_8px_32px_rgba(0,0,0,0.04)] relative z-10 overflow-hidden">
        <div className="text-center relative z-20">
          <div className="inline-flex items-center justify-center p-3 bg-gradient-to-br from-primary-500 to-primary-700 rounded-2xl shadow-lg shadow-primary-500/30 mb-4">
            <HeartPulse className="h-8 w-8 text-white" />
          </div>
          <h2 className="text-3xl font-black bg-gradient-to-r from-gray-900 to-gray-600 bg-clip-text text-transparent">
            {isRegistering ? 'Create Account' : 'Welcome Back'}
          </h2>
          <p className="mt-2 text-sm font-medium text-gray-500 tracking-wide uppercase">
            MedTech Operating System
          </p>
        </div>
        
        <form className="mt-8 space-y-6 relative z-20" onSubmit={handleSubmit(onSubmit)}>
          <AnimatePresence mode="wait">
            {isRegistering ? (
              <motion.div
                key="register"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.3 }}
                className="space-y-4"
              >
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <input
                      {...register('firstName')}
                      className="w-full bg-white/50 border border-gray-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-200 rounded-xl px-4 py-3 text-gray-700 placeholder-gray-400 transition-all font-medium"
                      placeholder="First Name"
                    />
                  </div>
                  <div>
                    <input
                      {...register('lastName')}
                      className="w-full bg-white/50 border border-gray-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-200 rounded-xl px-4 py-3 text-gray-700 placeholder-gray-400 transition-all font-medium"
                      placeholder="Last Name"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <input
                      {...register('phone')}
                      className="w-full bg-white/50 border border-gray-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-200 rounded-xl px-4 py-3 text-gray-700 placeholder-gray-400 transition-all font-medium"
                      placeholder="Phone Number"
                    />
                  </div>
                  <div>
                    <input
                      type="date"
                      {...register('dateOfBirth')}
                      className="w-full bg-white/50 border border-gray-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-200 rounded-xl px-4 py-3 text-gray-500 transition-all font-medium"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <select {...register('gender')} className="w-full bg-white/50 border border-gray-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-200 rounded-xl px-4 py-3 text-gray-500 transition-all font-medium">
                      <option value="">Gender</option>
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                  <div>
                    <select {...register('bloodGroup')} className="w-full bg-white/50 border border-gray-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-200 rounded-xl px-4 py-3 text-gray-500 transition-all font-medium">
                      <option value="">Blood Group</option>
                      <option value="A+">A+</option>
                      <option value="A-">A-</option>
                      <option value="B+">B+</option>
                      <option value="B-">B-</option>
                      <option value="O+">O+</option>
                      <option value="O-">O-</option>
                      <option value="AB+">AB+</option>
                      <option value="AB-">AB-</option>
                    </select>
                  </div>
                </div>

                <div>
                  <input
                    {...register('address')}
                    className="w-full bg-white/50 border border-gray-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-200 rounded-xl px-4 py-3 text-gray-700 placeholder-gray-400 transition-all font-medium"
                    placeholder="Full Physical Address"
                  />
                </div>
              </motion.div>
            ) : null}
          </AnimatePresence>
          
          <div className="space-y-4">
            <div>
              <input
                {...register('email')}
                className="w-full bg-white/50 border border-gray-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-200 rounded-xl px-4 py-3 text-gray-700 placeholder-gray-400 transition-all font-medium"
                placeholder="Email Address"
                type="email"
              />
              {errors.email && <p className="mt-1 text-sm text-red-500 font-medium ml-1">{errors.email.message}</p>}
            </div>

            <div>
              <input
                {...register('password')}
                className="w-full bg-white/50 border border-gray-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-200 rounded-xl px-4 py-3 text-gray-700 placeholder-gray-400 transition-all font-medium"
                placeholder="Password"
                type="password"
              />
              {errors.password && <p className="mt-1 text-sm text-red-500 font-medium ml-1">{errors.password.message}</p>}
            </div>
          </div>

          {!isRegistering && (
            <div className="flex items-center justify-end">
              <Link to="/forgot-password" className="text-xs font-bold text-primary-600 hover:text-primary-700 transition-colors">
                Recover Password
              </Link>
            </div>
          )}

          <div>
            <button
              type="submit"
              disabled={isLoading}
              className="w-full flex justify-center items-center gap-2 py-3.5 px-4 border border-transparent rounded-xl shadow-lg shadow-primary-500/30 text-sm font-bold text-white bg-gradient-to-r from-primary-600 to-primary-500 hover:from-primary-700 hover:to-primary-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 disabled:opacity-50 transition-all"
            >
              {isLoading ? <Loader2 className="animate-spin h-5 w-5" /> : (isRegistering ? <><UserPlus className="w-4 h-4" /> Finalize Registration</> : <><ArrowRight className="w-4 h-4" /> Secure Sign In</>)}
            </button>
          </div>
        </form>

        <div className="mt-6 text-center">
          <button 
            onClick={() => { setIsRegistering(!isRegistering); reset(); }}
            className="text-xs font-bold text-gray-500 hover:text-gray-900 transition-colors bg-white/50 px-4 py-2 rounded-full border border-gray-200"
          >
            {isRegistering ? 'Already have an account? Sign in' : 'Create an Account'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default Login;
