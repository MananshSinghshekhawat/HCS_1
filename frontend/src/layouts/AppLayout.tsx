import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { HeartPulse, LogOut, LayoutDashboard } from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import { logout } from '../store/slices/authSlice';
import type { RootState } from '../store/store';
import { cn } from '../utils/cn';

const AppLayout = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { userInfo } = useSelector((state: RootState) => state.auth);

  const handleLogout = () => {
    dispatch(logout());
    navigate('/login');
  };

  const NavLinks = () => {
    const role = userInfo?.role;
    
    // Base links everyone gets
    let links = [
      { name: 'Dashboard', path: `/${role?.toLowerCase()}`, icon: <LayoutDashboard className="w-5 h-5" /> },
    ];

    return (
      <>
        {links.map((link) => {
          const isActive = location.pathname.startsWith(link.path);
          return (
            <Link
              key={link.name}
              to={link.path}
              className={cn(
                "flex flex-col md:flex-row items-center gap-1 md:gap-3 p-2 md:px-4 md:py-3 rounded-xl transition-all duration-300",
                isActive 
                  ? "text-primary-600 bg-primary-50 md:bg-white/80 md:shadow-sm" 
                  : "text-gray-500 hover:text-primary-600 hover:bg-gray-50"
              )}
            >
              <div className={cn("p-1.5 rounded-full transition-transform", isActive && "md:scale-110")}>
                {link.icon}
              </div>
              <span className={cn(
                "text-[10px] md:text-sm font-semibold tracking-wide",
                isActive && "font-bold text-primary-700"
              )}>
                {link.name}
              </span>
            </Link>
          );
        })}
      </>
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 flex overflow-hidden">
      {/* BACKGROUND ELEMENTS FOR GLASSMORPHISM */}
      <div className="fixed inset-0 pointer-events-none z-0">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-primary-200/40 rounded-full blur-3xl opacity-50" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-secondary-200/40 rounded-full blur-3xl opacity-50" />
      </div>

      {/* DESKTOP SIDEBAR */}
      <aside className="hidden md:flex flex-col w-64 bg-white/70 backdrop-blur-xl border-r border-white/40 shadow-[4px_0_24px_rgba(0,0,0,0.02)] z-20">
        <div className="p-6">
          <Link to="/" className="flex items-center gap-3 group">
            <div className="p-2.5 bg-gradient-to-br from-primary-500 to-primary-700 rounded-xl shadow-lg group-hover:shadow-primary-500/30 transition-shadow">
              <HeartPulse className="h-6 w-6 text-white" />
            </div>
            <div>
              <span className="text-xl font-black bg-gradient-to-r from-primary-700 to-primary-900 bg-clip-text text-transparent">HCS</span>
              <p className="text-[10px] font-bold text-gray-400 tracking-widest uppercase">MedTech</p>
            </div>
          </Link>
        </div>

        <nav className="flex-1 px-4 py-6 space-y-2">
          <NavLinks />
        </nav>

        <div className="p-4 border-t border-gray-100">
          <div className="bg-gray-50/50 rounded-2xl p-4 mb-4 border border-gray-100/50 backdrop-blur-sm">
            <p className="text-sm font-bold text-gray-900 truncate">
              {userInfo?.firstName} {userInfo?.lastName}
            </p>
            <p className="text-xs font-medium text-primary-600 mt-0.5">{userInfo?.role}</p>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-4 py-3 text-sm font-bold text-red-600 bg-red-50 hover:bg-red-100 rounded-xl transition-colors"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT AREA */}
      <main className="flex-1 relative z-10 w-full overflow-y-auto overflow-x-hidden md:p-6 pb-24 md:pb-6 h-screen">
        <div className="max-w-7xl mx-auto w-full min-h-full">
            <Outlet />
        </div>
      </main>

      {/* MOBILE BOTTOM NAVIGATION */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white/80 backdrop-blur-lg border-t border-gray-100 z-50 pb-safe">
        <div className="flex items-center justify-around h-16 px-2">
          <NavLinks />
          <button
            onClick={handleLogout}
            className="flex flex-col items-center gap-1 p-2 text-gray-500 hover:text-red-500 transition-colors"
          >
            <div className="p-1.5">
              <LogOut className="w-5 h-5" />
            </div>
            <span className="text-[10px] font-semibold tracking-wide">Logout</span>
          </button>
        </div>
      </nav>
    </div>
  );
};

export default AppLayout;
