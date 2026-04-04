import { useEffect, useState } from 'react';
import api from '../utils/api';
import { toast } from 'react-toastify';
import { CheckCircle, Clock, BarChart3, Users, Activity } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import RegionalHeatmap from '../components/Map/RegionalHeatmap';

interface PendingDoctor {
  _id: string;
  user: {
    firstName: string;
    lastName: string;
    email: string;
  };
  specialty: string;
  licenseNumber: string;
  experienceYears: number;
}

const COLORS = ['#0ea5e9', '#3b82f6', '#8b5cf6', '#d946ef', '#f43f5e', '#f97316'];

const AdminDashboard = () => {
  const [activeTab, setActiveTab] = useState<'approvals' | 'analytics'>('approvals');
  const [pendingDoctors, setPendingDoctors] = useState<PendingDoctor[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Analytics State
  const [specialtyTrends, setSpecialtyTrends] = useState<any[]>([]);
  const [doctorPerformance, setDoctorPerformance] = useState<any[]>([]);
  const [heatmapData, setHeatmapData] = useState<any[]>([]);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);

  useEffect(() => {
    if (activeTab === 'approvals') {
      fetchPendingDoctors();
    } else {
      fetchAnalytics();
    }
  }, [activeTab]);

  const fetchPendingDoctors = async () => {
    try {
      const { data } = await api.get('/doctors/pending');
      setPendingDoctors(data);
    } catch (error) {
      toast.error('Failed to load pending doctors');
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async (id: string) => {
    try {
      await api.put(`/doctors/${id}/verify`);
      toast.success('Doctor verified successfully');
      setPendingDoctors(pendingDoctors.filter(d => d._id !== id));
    } catch (error) {
      toast.error('Failed to verify doctor');
    }
  };

  const fetchAnalytics = async () => {
    setAnalyticsLoading(true);
    try {
      const [trendsRes, perfRes, heatRes] = await Promise.all([
        api.get('/admin/analytics/specialty-trends'),
        api.get('/admin/analytics/doctor-performance'),
        api.get('/admin/health-heatmap')
      ]);
      setSpecialtyTrends(trendsRes.data);
      setDoctorPerformance(perfRes.data);
      setHeatmapData(heatRes.data);
    } catch (error) {
      toast.error('Failed to load analytics data');
    } finally {
      setAnalyticsLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto py-6 md:py-10 px-4 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white p-6 rounded-3xl border border-gray-100 shadow-sm">
        <div className="flex items-center gap-4">
          <div className="bg-primary-50 p-3 rounded-2xl">
            <Activity className="text-primary-600 h-8 w-8" /> 
          </div>
          <div>
            <h1 className="text-2xl md:text-3xl font-black text-gray-900 tracking-tight">
              Hospital Administration
            </h1>
            <p className="text-sm font-medium text-gray-500">Manage doctors and hospital analytics.</p>
          </div>
        </div>
      </div>
      
      {/* Tabs Navigation */}
      <div className="flex gap-2 overflow-x-auto pb-4 hide-scrollbar snap-x">
        <button
          onClick={() => setActiveTab('approvals')}
          className={`flex-shrink-0 flex items-center gap-2 px-6 py-3 rounded-2xl font-bold text-sm transition-all snap-start ${
            activeTab === 'approvals' 
              ? 'bg-primary-600 text-white shadow-lg shadow-primary-500/30' 
              : 'bg-white text-gray-500 hover:bg-gray-50 border border-gray-100 shadow-sm'
          }`}
        >
          <Users className="w-5 h-5" /> Doctor Approvals
        </button>
        <button
          onClick={() => setActiveTab('analytics')}
          className={`flex-shrink-0 flex items-center gap-2 px-6 py-3 rounded-2xl font-bold text-sm transition-all snap-start ${
            activeTab === 'analytics' 
              ? 'bg-primary-600 text-white shadow-lg shadow-primary-500/30' 
              : 'bg-white text-gray-500 hover:bg-gray-50 border border-gray-100 shadow-sm'
          }`}
        >
          <BarChart3 className="w-5 h-5" /> Analytics & Insights
        </button>
      </div>

      {activeTab === 'approvals' && (
        <div className="bg-white rounded-3xl shadow-sm border border-gray-200 overflow-hidden slide-down">
          <div className="px-6 py-5 border-b border-gray-200 bg-gray-50/50">
            <h3 className="text-lg leading-6 font-bold text-gray-900 flex items-center">
              <Clock className="h-5 w-5 text-yellow-500 mr-2" />
              Pending Doctor Verifications
            </h3>
          </div>
        
          <div className="divide-y divide-gray-100">
            {loading ? (
              <div className="p-8 text-center text-gray-500 font-medium">Loading...</div>
            ) : pendingDoctors.length === 0 ? (
              <div className="p-8 text-center text-gray-500 font-medium bg-gray-50/30">No pending verifications at the moment.</div>
            ) : (
              <ul className="divide-y divide-gray-100">
                {pendingDoctors.map((doctor) => (
                  <li key={doctor._id} className="p-6 hover:bg-primary-50/30 transition-colors">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div>
                        <p className="text-lg font-bold text-gray-900">
                          Dr. {doctor.user.firstName} {doctor.user.lastName}
                        </p>
                        <div className="mt-2 flex flex-wrap gap-4">
                          <p className="flex items-center text-sm font-medium text-gray-600 bg-gray-100 px-3 py-1 rounded-full">
                            {doctor.specialty}
                          </p>
                          <p className="flex items-center text-sm font-medium text-gray-500">
                            License: <span className="text-gray-900 ml-1">{doctor.licenseNumber}</span>
                          </p>
                          <p className="flex items-center text-sm font-medium text-gray-500">
                            Exp: <span className="text-gray-900 ml-1">{doctor.experienceYears}y</span>
                          </p>
                        </div>
                      </div>
                      <div className="flex sm:w-auto w-full">
                        <button
                          onClick={() => handleVerify(doctor._id)}
                          className="w-full sm:w-auto inline-flex items-center justify-center px-6 py-2.5 border border-transparent shadow-md text-sm font-bold rounded-xl text-white bg-secondary-600 hover:bg-secondary-500 transition-colors active:scale-95"
                        >
                          <CheckCircle className="h-4 w-4 mr-2" />
                          Verify Provider
                        </button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {activeTab === 'analytics' && (
        <div className="space-y-6 slide-down">
          {analyticsLoading ? (
            <div className="p-12 text-center font-bold text-gray-500">Loading Enterprise Analytics...</div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Specialty Heatmap Chart */}
              <div className="bg-white rounded-3xl shadow-sm border border-gray-200 p-6 md:p-8 flex flex-col">
                <h3 className="text-xl font-black text-gray-900 mb-6 flex items-center gap-2 tracking-tight">
                  <Activity className="h-6 w-6 text-primary-600" />
                  Demand Distribution
                </h3>
                <div className="h-80 w-full flex-1">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={specialtyTrends} margin={{ top: 20, right: 30, left: 0, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
                      <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#6B7280', fontSize: 12, fontWeight: 600 }} />
                      <YAxis axisLine={false} tickLine={false} tick={{ fill: '#6B7280', fontSize: 12, fontWeight: 600 }} />
                      <Tooltip 
                        cursor={{ fill: 'rgba(243, 244, 246, 0.4)' }}
                        contentStyle={{ borderRadius: '12px', border: '1px solid #e5e7eb', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)' }}
                      />
                      <Bar dataKey="count" radius={[8, 8, 8, 8]}>
                         {specialtyTrends.map((entry, index) => (
                           <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                         ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Regional Heatmap */}
              <div className="bg-white rounded-3xl shadow-sm border border-gray-200 p-6 md:p-8 flex flex-col md:col-span-2">
                <h3 className="text-xl font-black text-gray-900 mb-6 flex items-center gap-2 tracking-tight">
                  <Activity className="h-6 w-6 text-primary-600" />
                  Regional Disease Clusters (Live)
                </h3>
                <RegionalHeatmap data={heatmapData} />
              </div>

              {/* Doctor Performance Table */}
              <div className="bg-white rounded-3xl shadow-sm border border-gray-200 overflow-hidden flex flex-col">
                <div className="px-6 py-6 border-b border-gray-200 bg-gray-50/50">
                  <h3 className="text-xl leading-6 font-black tracking-tight text-gray-900 flex items-center">
                    <Users className="h-6 w-6 text-secondary-500 mr-2" />
                    Provider Performance
                  </h3>
                </div>
                <div className="overflow-x-auto flex-1">
                  <table className="min-w-full divide-y divide-gray-100">
                    <thead className="bg-white">
                      <tr>
                        <th className="px-6 py-4 text-left text-xs font-bold text-gray-400 uppercase tracking-wider">Rank</th>
                        <th className="px-6 py-4 text-left text-xs font-bold text-gray-400 uppercase tracking-wider">Provider</th>
                        <th className="px-6 py-4 text-left text-xs font-bold text-gray-400 uppercase tracking-wider">Cases Finished</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-50">
                      {doctorPerformance.map((doc, idx) => (
                        <tr key={doc._id} className="hover:bg-primary-50/30 transition-colors">
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-black text-gray-400">#{idx + 1}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-gray-900">Dr. {doc.name}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-secondary-600 font-black">{doc.consultationsCompleted} Cases</td>
                        </tr>
                      ))}
                      {doctorPerformance.length === 0 && (
                        <tr><td colSpan={3} className="px-6 py-12 text-center text-gray-400 font-medium">No performance data compiled yet.</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
