import React, { useState } from 'react';
import { useSocket } from '../hooks/useSocket';
import { useLanguage } from '../contexts/LanguageContext';

type Tab = 'home' | 'settings';

interface SidebarProps {
    activeTab: Tab;
    onTabChange: (tab: Tab) => void;
    isConnected: boolean;
}

export const Sidebar: React.FC<SidebarProps> = ({ activeTab, onTabChange, isConnected }) => {
    const { socket } = useSocket();
    const { t } = useLanguage();
    const [isMicOn, setIsMicOn] = useState(false);

    const toggleMic = () => {
        if (!socket) return;
        const newState = !isMicOn;
        setIsMicOn(newState);
        socket.emit('toggle_mic', { enabled: newState });
    };

    return (
        <aside className="w-20 bg-slate-900 border-r border-slate-800 flex flex-col items-center py-6 h-full z-10 flex-shrink-0">
            {/* Logo / Status */}
            <div className="mb-8 flex flex-col items-center">
                <div className={`w-12 h-12 rounded-full flex items-center justify-center transition-colors ${isConnected ? 'bg-blue-600 shadow-[0_0_15px_rgba(37,99,235,0.5)]' : 'bg-red-500'}`}>
                    <span className="text-xs font-bold text-white">{isConnected ? "ON" : "OFF"}</span>
                </div>
            </div>

            {/* Navigation */}
            <nav className="flex flex-col space-y-6 w-full items-center flex-1">
                <button
                    onClick={() => onTabChange('home')}
                    className={`p-3 rounded-xl transition-all ${activeTab === 'home'
                        ? 'bg-blue-600/20 text-blue-400 shadow-lg'
                        : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                        }`}
                    title={t('sidebar.home')}
                >
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><title>{t('sidebar.home')}</title><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" /></svg>
                </button>

                <button
                    onClick={() => onTabChange('settings')}
                    className={`p-3 rounded-xl transition-all ${activeTab === 'settings'
                        ? 'bg-purple-600/20 text-purple-400 shadow-lg'
                        : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                        }`}
                    title={t('sidebar.settings')}
                >
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><title>{t('sidebar.settings')}</title><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                </button>
            </nav>

            {/* Mic Toggle at Bottom */}
            <div className="mb-6">
                <button
                    onClick={toggleMic}
                    className={`p-3 rounded-full transition-all duration-300 shadow-lg ${isMicOn
                        ? 'bg-red-500/20 text-red-500 border border-red-500/50 hover:bg-red-500 hover:text-white animate-pulse'
                        : 'bg-slate-800 text-slate-500 border border-slate-700 hover:text-slate-300'
                        }`}
                    title={isMicOn ? "Mute Mic" : "Unmute Mic"}
                >
                    {isMicOn ? (
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" /></svg>
                    ) : (
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" clipRule="evenodd" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2" /></svg>
                    )}
                </button>
                <div className="text-[10px] text-center mt-1 text-slate-500 font-mono">
                    {isMicOn ? t('sidebar.mic_on') : t('sidebar.mic_muted')}
                </div>
            </div>
        </aside>
    );
};
