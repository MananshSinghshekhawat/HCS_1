import { useSelector } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import type { RootState } from '../store/store';
import Navbar from '../components/Navbar';
import { Activity, Stethoscope, ShieldCheck } from 'lucide-react';

const Home = () => {
  const { userInfo } = useSelector((state: RootState) => state.auth);
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col font-sans">
      <Navbar />
      
      <div className="flex-1 max-w-7xl w-full mx-auto p-6 flex flex-col items-center justify-center">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-extrabold text-gray-900 mb-4">
            Welcome to <span className="text-primary-600">HCS</span>, {userInfo?.firstName}!
          </h1>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Please choose how you would like to proceed today.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 w-full max-w-5xl">
          
          {/* Patient Card */}
          <Link to="/patient" className="bg-white rounded-2xl shadow-sm border border-gray-200 p-8 hover:shadow-lg transition-all hover:-translate-y-1 group flex flex-col items-center text-center">
            <div className="bg-blue-50 p-4 rounded-full mb-6 group-hover:bg-blue-100 transition-colors">
              <Activity className="h-10 w-10 text-blue-600" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-3">Patient Portal</h2>
            <p className="text-gray-600">
              Track your health, submit symptoms, and get matched with our verified specialists.
            </p>
          </Link>

          {/* Doctor Card */}
          <button 
            onClick={() => {
              if (userInfo?.role === 'Doctor') {
                navigate('/doctor');
              } else {
                navigate('/register-doctor');
              }
            }}
            className="bg-white rounded-2xl shadow-sm border border-gray-200 p-8 hover:shadow-lg transition-all hover:-translate-y-1 group flex flex-col items-center text-center"
          >
            <div className="bg-emerald-50 p-4 rounded-full mb-6 group-hover:bg-emerald-100 transition-colors">
              <Stethoscope className="h-10 w-10 text-emerald-600" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-3">Doctor Portal</h2>
            <p className="text-gray-600">
              {userInfo?.role === 'Doctor' ? 'View your assigned consultations and message your patients.' : 'Apply as a medical professional to start receiving consultations.'}
            </p>
          </button>

          {/* Admin Card (Only visible to admins) */}
          {userInfo?.role === 'Admin' && (
             <Link to="/admin" className="bg-white rounded-2xl shadow-sm border border-gray-200 p-8 hover:shadow-lg transition-all hover:-translate-y-1 group flex flex-col items-center text-center">
               <div className="bg-purple-50 p-4 rounded-full mb-6 group-hover:bg-purple-100 transition-colors">
                 <ShieldCheck className="h-10 w-10 text-purple-600" />
               </div>
               <h2 className="text-2xl font-bold text-gray-900 mb-3">Admin Portal</h2>
               <p className="text-gray-600">
                 Manage the platform, verify doctor applications, and oversee operations.
               </p>
             </Link>
          )}

        </div>
      </div>
    </div>
  );
};

export default Home;
