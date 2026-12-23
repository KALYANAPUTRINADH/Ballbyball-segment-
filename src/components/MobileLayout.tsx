import { useToast } from './ToastContext';
import React, { useState } from 'react';
import { ProBadge } from "./ProBadge";
import { useAuth } from '../contexts/AuthContext';
import { PlayerSearchModal } from './PlayerSearchModal';
import { ProUpgradeModal } from './ProUpgradeModal';
import { Menu, Search, MessageSquare, Home as HomeIcon, Search as LookingIcon, Activity, Users, ShoppingBag, Check } from 'lucide-react';
import { NotificationCenter } from './NotificationCenter';
import { detectUserCurrency } from '../utils/currency';

interface MobileLayoutProps {
  children: React.ReactNode;
  currentTab: string;
  setCurrentTab: (tab: string) => void;
  setFullScreenView: (view: string | null) => void;
  isProOpen: boolean;
  setIsProOpen: (v: boolean) => void;
}

import { Logo } from './Logo';

export const MobileLayout: React.FC<MobileLayoutProps> = ({ children, currentTab, setCurrentTab, setFullScreenView, isProOpen, setIsProOpen }) => {
  const { showToast } = useToast();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const { user, isPro, isAdmin } = useAuth();
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  const currencyInfo = React.useMemo(() => detectUserCurrency(), []);

  const tabs = [
    { id: 'home', label: 'Home', icon: HomeIcon },
    { id: 'looking', label: 'Looking', icon: LookingIcon },
    { id: 'mycricket', label: 'My Sports', icon: Activity },
    { id: 'community', label: 'Community', icon: Users },
    { id: 'store', label: 'Store', icon: ShoppingBag },
  ];

  const handleMenuAction = (action: string) => {
    if (action === 'Share the app') {
      if (navigator.share) {
        navigator.share({ title: 'Streamlify', url: window.location.href });
      } else {
        showToast('App URL copied to clipboard');
      }
      setIsSidebarOpen(false);
      return;
    }
    if (action === 'Rate us') {
      showToast('Thank you for rating us!');
      setIsSidebarOpen(false);
      return;
    }
    
    if (['Add a Tournament/Series'].includes(action)) {
      if (!user) {
        showToast('Please sign in first');
        return;
      }
      if (isPro || isAdmin) {
        setFullScreenView('Tournament Hub');
      } else {
        setIsProOpen(true);
      }
      setIsSidebarOpen(false);
      return;
    }
    
    if (['Start A Match'].includes(action)) {
      if (!user) {
        showToast('Please sign in to start a match');
        return;
      }
      setFullScreenView(action);
      setIsSidebarOpen(false);
      return;
    }
    
    if (['Admin Panel', 'Store Admin'].includes(action) && !(user && isAdmin)) {
      setIsSidebarOpen(false);
      return;
    }
    if (['Go Live', 'Pro Dashboard', 'My Performance', 'Leaderboards', 'Streamlify Awards', 'Video Segmentation', 'Profile', 'Team Chat', 'Coach Portal', 'Calendar & Schedule', 'App code', 'Clubs', 'Associations', 'Contact', 'More', 'Admin Panel', 'Store Admin', 'Help Center & FAQ', 'Help Center', 'About Us', 'Rules Handbook'].includes(action)) {
      if (['My Performance'].includes(action) && !isPro && !isAdmin) {
        setIsProOpen(true);
        setIsSidebarOpen(false);
        return;
      }
      setFullScreenView(action);
    } else if (action === 'Store') {
      setCurrentTab('store');
    } else if (action === 'My Sports' || action === 'My Cricket') {
      setCurrentTab('mycricket');
    } else if (action === 'Looking') {
      setCurrentTab('looking');
    } else {
      showToast('Action triggered: ' + action);
    }
    setIsSidebarOpen(false);
  };

  return (
    <div className="flex justify-center bg-gray-50 min-h-screen">
      <div className="w-full h-screen flex flex-col md:flex-row relative overflow-hidden bg-white shadow-2xl max-w-[1920px] mx-auto">
        
        {/* Desktop Sidebar (Left) */}
        <div className="hidden md:flex flex-col w-64 bg-white border-r border-gray-200 z-30 shrink-0 shadow-sm">
            <div className="h-16 flex items-center px-4 bg-[#d11a2a] text-white">
              <div className="flex items-center space-x-3">
                <Menu className="cursor-pointer hover:bg-red-700 p-1 rounded transition-colors" size={28} onClick={() => setIsSidebarOpen(true)} />
                <Logo size={32} className="text-white" />
              </div>
            </div>
           
           <nav className="flex-1 overflow-y-auto py-6 space-y-1">
             <div className="px-6 mb-4 text-xs font-bold text-gray-400 uppercase tracking-wider">Menu</div>
             {tabs.map((tab) => {
               const Icon = tab.icon;
               const isActive = currentTab === tab.id;
               return (
                 <button 
                   key={tab.id}
                   onClick={() => setCurrentTab(tab.id)}
                   className={`flex items-center w-full space-x-4 px-6 py-3 transition-colors ${isActive ? 'bg-red-50 text-[#d11a2a] border-r-4 border-[#d11a2a] font-bold' : 'text-gray-600 hover:bg-gray-50 font-medium'}`}
                 >
                   <Icon size={24} strokeWidth={isActive ? 2.5 : 2} />
                   <span>{tab.label}</span>
                 </button>
               );
             })}
           </nav>
        </div>

        {/* Right Content Area */}
        <div className="flex-1 flex flex-col h-full relative overflow-hidden">
          
          {/* Mobile Header (Top) */}
          <header className="md:hidden bg-[#d11a2a] h-16 shrink-0 flex items-center justify-between px-4 text-white z-20 shadow-md">
            <div className="flex items-center space-x-3">
              <Menu className="cursor-pointer" size={24} onClick={() => setIsSidebarOpen(true)} />
              <Logo size={28} className="text-white" />
            </div>
            <div className="flex items-center space-x-4">
              <button className="hover:opacity-80 transition-opacity" onClick={() => setIsSearchOpen(true)}><Search size={20} /></button>
              {user && <NotificationCenter setFullScreenView={setFullScreenView} />}
              <button className="relative hover:opacity-80 transition-opacity" onClick={() => { setFullScreenView('Team Chat'); setIsSidebarOpen(false); }}>
                <MessageSquare size={20} />
              </button>
            </div>
          </header>

          {/* Desktop Top Bar */}
          <header className="hidden md:flex bg-white h-16 shrink-0 items-center justify-between px-8 border-b border-gray-200 z-20">
             <div className="font-bold text-xl text-gray-800">
               {tabs.find(t => t.id === currentTab)?.label || 'Overview'}
             </div>
             <div className="flex items-center space-x-6 text-gray-500">
                <button className="hover:text-gray-900 transition-colors bg-gray-100 p-2 rounded-full" onClick={() => setIsSearchOpen(true)}><Search size={20} /></button>
                {user && <NotificationCenter setFullScreenView={setFullScreenView} />}
                <button className="relative hover:text-gray-900 transition-colors bg-gray-100 p-2 rounded-full" onClick={() => setFullScreenView('Team Chat')}>
                  <MessageSquare size={20} />
                </button>
                
                <div className="h-8 w-px bg-gray-200 mx-2"></div>
                
                <button onClick={() => setFullScreenView('Profile')} className="flex items-center space-x-3 hover:bg-gray-50 p-1.5 rounded-lg transition-colors border border-transparent hover:border-gray-200">
                  {user?.photoURL ? (
                    <img src={user.photoURL} alt="Profile" className="w-8 h-8 rounded-full border border-gray-200 object-cover" />
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-teal-100 flex items-center justify-center border border-gray-200 shrink-0">
                      <span className="text-teal-700 font-bold text-xs">{user?.displayName ? user.displayName.charAt(0).toUpperCase() : 'U'}</span>
                    </div>
                  )}
                  <div className="text-sm font-medium text-gray-700 hidden lg:flex items-center gap-1.5">
                    <span>{user?.displayName ? user.displayName.split(" ")[0] : "User"}</span>
                    {(isPro || isAdmin) && (
                      <span className="bg-gradient-to-r from-amber-200 to-yellow-400 text-yellow-950 text-[10px] font-black px-1.5 py-0.5 rounded border border-amber-300">
                        PRO
                      </span>
                    )}
                  </div>
                </button>
             </div>
          </header>

          {/* Main Content Area */}
          <main className="flex-1 overflow-y-auto relative bg-gray-100/50 pb-16 md:pb-0">
            <div className="max-w-7xl mx-auto w-full h-full min-h-full">
              {children}
  
      
      {isSearchOpen && (
        <PlayerSearchModal 
          onClose={() => setIsSearchOpen(false)}
          onSelectPlayer={(player) => {
            setIsSearchOpen(false);
            window.dispatchEvent(new CustomEvent('openPlayerProfile', { detail: player }));
          }}
        />
      )}

  


  
      <ProUpgradeModal
        isOpen={isProOpen}
        onClose={() => setIsProOpen(false)}
        featureName="Streamlify Pro"
      />

            </div>
          </main>

          {/* Bottom Navigation (Mobile Only) */}
          <nav className="md:hidden bg-white border-t border-gray-200 flex justify-around items-center absolute bottom-0 w-full h-16 px-2 z-20 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)]">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = currentTab === tab.id;
              return (
                <button 
                  key={tab.id}
                  onClick={() => setCurrentTab(tab.id)}
                  className={`flex flex-col items-center justify-center w-16 space-y-1 transition-colors hover:bg-gray-50 rounded-lg p-1 ${isActive ? 'text-[#d11a2a]' : 'text-gray-500'}`}
                >
                  <Icon size={22} strokeWidth={isActive ? 2.5 : 2} />
                  <span className="text-[10px] font-semibold">{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Sidebar Overlay (Mobile & Desktop Global Menu) */}
        {isSidebarOpen && (
          <div className="absolute inset-0 z-[100] flex">
            {/* Dark overlay */}
            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity" onClick={() => setIsSidebarOpen(false)} />
            
            {/* Sidebar panel */}
            <div className="w-[85%] max-w-sm bg-white h-full shadow-2xl relative z-10 flex flex-col transform transition-transform duration-300 translate-x-0 overflow-y-auto hide-scrollbar">
              
              {/* Sidebar Header */}
              <div 
                className="bg-[#333333] text-white p-6 flex items-center space-x-4 cursor-pointer hover:bg-[#2a2a2a] transition-colors"
                onClick={() => { setFullScreenView('Profile'); setIsSidebarOpen(false); }}
              >
                <div className="w-16 h-16 rounded-full overflow-hidden shrink-0 border-2 border-white/20 flex items-center justify-center bg-teal-600">
                  {user?.photoURL ? (
                    <img src={user.photoURL} alt="Profile" className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-2xl font-bold text-white">{user?.displayName ? user.displayName.charAt(0).toUpperCase() : 'U'}</span>
                  )}
                </div>
                <div className="flex-1">
                  <h2 className="font-bold text-xl leading-tight">{user?.displayName || "User"}</h2>
                  <p className="text-gray-300 text-sm mt-0.5">{user?.phoneNumber || "No mobile linked"}</p>
                  
                </div>
                <button className="text-white shrink-0 bg-white/10 hover:bg-white/20 p-2 rounded-full transition-colors">
                  <span className="text-sm font-bold">&gt;</span>
                </button>
              </div>
              
              {/* Progress bar */}
              <div className="bg-[#333333] px-6 pb-6">
                <div className="w-full bg-gray-600 h-1.5 rounded-full relative cursor-help" title="Profile completion">
                  <div className="absolute left-0 top-0 h-full bg-blue-400 w-[75%] rounded-full shadow-[0_0_8px_rgba(96,165,250,0.5)]" />
                </div>
                <div className="text-right text-emerald-400 text-xs mt-2 font-bold flex items-center justify-end"><Check className="w-3 h-3 mr-1" /> Profile Verified</div>
              </div>

              {/* Sidebar Menu Items */}
              <div className="flex-1 py-4 bg-gray-50">
                <div 
                  className="px-6 py-4 bg-white border-b border-gray-100 flex items-center justify-between hover:bg-gray-50 transition-colors mb-2 shadow-sm"
                >
                  <div className="flex flex-col w-full">
                    <div
                      className="flex items-center justify-between cursor-pointer group"
                      onClick={(e) => {
                        e.stopPropagation();
                        setFullScreenView('Profile');
                        setIsSidebarOpen(false);
                      }}
                    >
                      <div className="flex items-center space-x-4">
                        {user ? (
                          <div className="flex items-center space-x-4">
                            <div className="w-12 h-12 bg-emerald-500 rounded-full flex items-center justify-center shrink-0">
                              <span className="text-xl font-bold text-white">
                                {user.displayName ? user.displayName.charAt(0).toUpperCase() : 'U'}
                              </span>
                            </div>
                            <div>
                              <div className="font-bold text-gray-900 text-lg">{user.displayName ? user.displayName.split(' ')[0] : 'User'}</div>
                              
                            </div>
                          </div>
                        ) : (
                          <div className="flex items-center space-x-4">
                            <div className="w-12 h-12 bg-gray-200 rounded-full flex items-center justify-center shrink-0">
                              <span className="text-xl font-bold text-gray-400">?</span>
                            </div>
                            <div>
                              <div className="font-bold text-gray-900 text-lg">Guest</div>
                              <div className="text-[10px] font-bold border border-gray-300 text-gray-600 rounded-full px-2 py-0.5 inline-block mt-1">Not logged in</div>
                            </div>
                          </div>
                        )}
                      </div>
                      <div className="text-gray-400 group-hover:text-gray-600 transition-colors">
                        <span className="text-xl">&gt;</span>
                      </div>
                    </div>
                    <div
                      className="mt-4 pt-4 border-t border-gray-100 cursor-pointer hover:bg-gray-50 rounded transition-colors -mx-6 px-6 pb-2"
                      onClick={(e) => {
                        e.stopPropagation();
                        setIsSidebarOpen(false);
                        setIsProOpen(true);
                      }}
                    >
                      <div className="flex items-center justify-between w-full">
                        <div className="flex items-center space-x-3 text-gray-800">
                          <span className="bg-gradient-to-r from-amber-200 to-yellow-400 text-yellow-900 text-[10px] font-bold px-2 py-1 rounded shadow-sm">PRO</span>
                          <span className="font-bold text-sm">
                            {(isPro || isAdmin)
                              ? 'Pro Member · Modify Plan'
                              : `PRO at ${currencyInfo.formattedMonthly}/mo, ${currencyInfo.formattedYearly}/yr`}
                          </span>
                        </div>
                        <span className="text-xs text-gray-500">{(isPro || isAdmin) ? 'Manage' : 'No autopay'}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="bg-white border-y border-gray-100">
                  {[
                    ...(user && isAdmin ? [
                      { icon: '🛠️', label: 'Admin Panel', badge: 'System' },
                      { icon: '📦', label: 'Store Admin', badge: 'Store' },
                    ] : []),
                    { icon: '🛍️', label: 'Store', badge: 'Gear' },
                    { icon: 'ℹ️', label: 'About Us' },
                    { icon: '❓', label: 'Help Center & FAQ' },
                    { icon: '🏆', label: 'Add a Tournament/Series', badge: 'Pro ($2.99/m)' },
                    { icon: '🏏', label: 'Start A Match', badge: 'Free' },
                    { icon: '✂️', label: 'Video Segmentation' },
                    { icon: '🏏', label: 'My Sports' },
                    { icon: '📈', label: 'Pro Dashboard', badge: 'Pro ($2.99/m)' },
                    { icon: '📊', label: 'My Performance', badge: 'Pro ($2.99/m)' },
                    { icon: '⭐', label: 'Leaderboards' },
                    { icon: '🏅', label: 'Streamlify Awards' },
                    { icon: '🔗', label: 'Associations' },
                    { icon: '🏛️', label: 'Clubs' },
                    { icon: '📞', label: 'Contact' },
                    { icon: '📤', label: 'Share the app' },
                    { icon: '⭐', label: 'Rate us' },
                    { icon: '🎫', label: 'App code' },
                    { icon: '•••', label: 'More', isMore: true },
                  ].map((item, idx) => (
                    <div 
                      key={idx} 
                      onClick={() => handleMenuAction(item.label)}
                      className="px-6 py-3.5 border-b border-gray-50 flex items-center justify-between hover:bg-gray-50 active:bg-gray-100 cursor-pointer transition-colors"
                    >
                      <div className="flex items-center space-x-4">
                        <span className="text-xl text-gray-600 w-6 text-center">{item.icon}</span>
                        <span className="text-[15px] text-gray-800 font-medium">{item.label}</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        {item.badge?.startsWith("Pro") ? <ProBadge /> : item.badge && (
                          <span className="bg-gray-100 text-gray-600 text-[10px] px-2 py-0.5 rounded-full font-bold uppercase">{item.badge}</span>
                        )}

                        {item.isMore && (
                          <span className="text-gray-400 font-bold">&gt;</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
