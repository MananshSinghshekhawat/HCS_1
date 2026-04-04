import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../utils/api';
import { Loader2, ArrowLeft, Hospital, MapPin, Phone, Mail, Activity, Target } from 'lucide-react';
import { toast } from 'react-toastify';

const OrganizationProfile = () => {
  const { id } = useParams<{ id: string }>();
  const [org, setOrg] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchOrg = async () => {
      try {
        const { data } = await api.get(`/organizations/${id}`);
        setOrg(data);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    fetchOrg();
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center">
        <Loader2 className="w-12 h-12 text-primary-500 animate-spin" />
      </div>
    );
  }

  if (!org) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center flex-col gap-4">
        <h2 className="text-2xl font-bold text-gray-700">Organization Not Found</h2>
        <Link to="/dashboard" className="text-primary-600 hover:underline">Return to Dashboard</Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto py-10 px-4 sm:px-6 lg:px-8 space-y-8">
      <Link to="/dashboard" className="inline-flex items-center text-sm font-semibold text-gray-500 hover:text-primary-600 transition-colors">
        <ArrowLeft className="w-4 h-4 mr-1" /> Back
      </Link>
      
      <div className="bg-white rounded-3xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="h-32 bg-gradient-to-r from-primary-600 to-primary-800"></div>
        <div className="px-8 pb-8">
          <div className="relative -mt-12 mb-6 flex items-end gap-6">
            <div className="bg-white p-4 rounded-2xl shadow-lg border border-gray-100 flex items-center justify-center w-24 h-24">
              <Hospital className="w-12 h-12 text-primary-600" />
            </div>
            <div className="pb-2">
              <span className="text-xs font-bold text-primary-600 bg-primary-50 px-2 py-1 rounded-md uppercase tracking-wider mb-2 inline-block">
                {org.type}
              </span>
              <h1 className="text-3xl font-black text-gray-900">{org.name}</h1>
            </div>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            <div className="md:col-span-2 space-y-8">
              <div>
                <h3 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2 border-b border-gray-100 pb-2">
                  <Activity className="w-5 h-5 text-gray-500" /> Capacity Status
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-gray-50 p-4 rounded-2xl border border-gray-100 text-center">
                    <p className="text-sm font-medium text-gray-500">Waitlist / Active Cases</p>
                    <p className="text-3xl font-black text-gray-900 mt-1">{org.activeConsultations || 0}</p>
                  </div>
                  <div className={`p-4 rounded-2xl border text-center ${org.availableBeds > 10 ? 'bg-green-50 border-green-100' : 'bg-red-50 border-red-100'}`}>
                    <p className={`text-sm font-medium ${org.availableBeds > 10 ? 'text-green-700' : 'text-red-700'}`}>Available Beds</p>
                    <p className={`text-3xl font-black mt-1 ${org.availableBeds > 10 ? 'text-green-600' : 'text-red-600'}`}>
                      {org.availableBeds}
                    </p>
                  </div>
                </div>
                <div className="mt-4">
                  <div className={`p-4 rounded-xl border flex items-center justify-between ${
                    org.busyStatus === 'High' ? 'bg-orange-50 border-orange-200 text-orange-800' : 
                    org.busyStatus === 'Critical - Full' ? 'bg-red-50 border-red-200 text-red-800' :
                    org.busyStatus === 'Medium' ? 'bg-yellow-50 border-yellow-200 text-yellow-800' :
                    'bg-emerald-50 border-emerald-200 text-emerald-800'
                  }`}>
                    <span className="font-bold">Live Busy Status:</span>
                    <span className="font-black uppercase tracking-wider">{org.busyStatus || 'Low'}</span>
                  </div>
                </div>
              </div>

              {/* NEW: Critical Resource Availability */}
              <div>
                <h3 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2 border-b border-gray-100 pb-2">
                  <Activity className="w-5 h-5 text-primary-600" /> Critical Resource Availability
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  {/* Ventilators */}
                  <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm">
                    <div className="flex justify-between items-center mb-3">
                      <span className="text-sm font-bold text-gray-700 uppercase">Ventilators</span>
                      <span className="text-xs font-black text-blue-600 bg-blue-50 px-2 py-1 rounded-md">
                        {org.resources?.ventilators?.available || 0} / {org.resources?.ventilators?.total || 0}
                      </span>
                    </div>
                    <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-blue-500 transition-all duration-500" 
                        style={{ width: `${Math.min(100, ((org.resources?.ventilators?.available || 0) / (org.resources?.ventilators?.total || 1)) * 100)}%` }}
                      ></div>
                    </div>
                  </div>

                  {/* ICU Beds */}
                  <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm">
                    <div className="flex justify-between items-center mb-3">
                      <span className="text-sm font-bold text-gray-700 uppercase">ICU Beds</span>
                      <span className="text-xs font-black text-red-600 bg-red-50 px-2 py-1 rounded-md">
                        {org.resources?.icuBeds?.available || 0} / {org.resources?.icuBeds?.total || 0}
                      </span>
                    </div>
                    <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-red-500 transition-all duration-500" 
                        style={{ width: `${Math.min(100, ((org.resources?.icuBeds?.available || 0) / (org.resources?.icuBeds?.total || 1)) * 100)}%` }}
                      ></div>
                    </div>
                  </div>
                </div>

                {/* Blood Bank Units */}
                <div className="mt-6 bg-gray-50 p-6 rounded-2xl border border-gray-100">
                  <h4 className="text-xs font-black text-gray-400 uppercase tracking-widest mb-4">Live Blood Bank Inventory (Units)</h4>
                  <div className="grid grid-cols-4 sm:grid-cols-8 gap-3">
                    {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((type) => (
                      <div key={type} className="flex flex-col items-center">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-xs mb-1 border shadow-sm ${
                          (org.resources?.bloodBank?.[type] || 0) > 5 ? 'bg-white text-red-600 border-red-100' : 'bg-red-50 text-red-700 border-red-200'
                        }`}>
                          {type}
                        </div>
                        <span className="text-xs font-black text-gray-800">{org.resources?.bloodBank?.[type] || 0}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <h3 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2 border-b border-gray-100 pb-2">
                  <Target className="w-5 h-5 text-gray-500" /> Specialized Equipment & Inventory
                </h3>
                <div className="flex flex-wrap gap-2">
                  {org.inventory?.length > 0 ? (
                    org.inventory.map((item: string, idx: number) => (
                      <span key={idx} className="bg-primary-50 text-primary-700 px-3 py-1.5 rounded-lg text-sm font-semibold border border-primary-100">
                        {item}
                      </span>
                    ))
                  ) : (
                    <span className="text-gray-500 italic">No special inventory listed.</span>
                  )}
                </div>
              </div>
            </div>

            <div className="space-y-6">
              <div className="bg-gray-50 rounded-2xl p-6 border border-gray-200">
                <h3 className="font-bold text-gray-900 mb-4">Contact Details</h3>
                <div className="space-y-4">
                  <div className="flex items-start gap-3">
                    <MapPin className="w-5 h-5 text-gray-400 shrink-0 mt-0.5" />
                    <span className="text-gray-600 text-sm">{org.address}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <Phone className="w-5 h-5 text-gray-400 shrink-0" />
                    <span className="text-gray-600 text-sm">{org.contactPhone}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <Mail className="w-5 h-5 text-gray-400 shrink-0" />
                    <span className="text-gray-600 text-sm">{org.contactEmail}</span>
                  </div>
                </div>
                
                <button 
                  onClick={() => toast.info('Referral feature requires active consultation context in Dashboard.')}
                  className="w-full mt-6 bg-primary-600 hover:bg-primary-700 text-white font-bold py-2.5 rounded-xl transition-colors text-sm shadow-sm"
                >
                  Request Transfer / Referral
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OrganizationProfile;
