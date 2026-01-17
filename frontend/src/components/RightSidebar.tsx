import React, { useState, useEffect, useRef } from 'react';
import { TranscriptMessage } from '../App';
import { useSocket } from '../hooks/useSocket';
import { TranslationSettings } from './settings/TranslationSettings';
import { useLanguage } from '../contexts/LanguageContext';
import { DisplaySettings } from './settings/DisplaySettings';
import { SubtitleStyleSettings } from './settings/SubtitleStyleSettings';

interface RightSidebarProps {
    logs: string[];
    transcript?: TranscriptMessage[];
    config?: any;
    onConfigUpdate?: (newConfig: any) => void;
    historyStats?: { current_turns: number, max_turns: number };
}

export const RightSidebar: React.FC<RightSidebarProps> = ({ logs, transcript = [], config, onConfigUpdate, historyStats }) => {
    const { t } = useLanguage();
    const { socket } = useSocket();
    const [activeTab, setActiveTab] = useState<'log' | 'transcript' | 'config'>('transcript'); // Default to transcript
    const messagesEndRef = useRef<HTMLDivElement>(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    useEffect(() => {
        if (activeTab !== 'config') {
            scrollToBottom();
        }
    }, [transcript, logs, activeTab]);

    return (
        <div className="w-full h-full flex flex-col bg-slate-900 text-white overflow-hidden">
            {/* Header Tabs */}
            <div className="flex border-b border-slate-700">
                <button
                    className={`flex-1 py-2 text-xs font-medium transition-colors ${activeTab === 'transcript' ? 'bg-slate-800 text-green-400 border-b-2 border-green-400' : 'text-slate-400 hover:text-slate-200'}`}
                    onClick={() => setActiveTab('transcript')}
                >
                    {t('right_sidebar.transcript')}
                </button>
                <button
                    className={`flex-1 py-2 text-xs font-medium transition-colors ${activeTab === 'config' ? 'bg-slate-800 text-teal-400 border-b-2 border-teal-400' : 'text-slate-400 hover:text-slate-200'}`}
                    onClick={() => setActiveTab('config')}
                >
                    {t('right_sidebar.config')}
                </button>
                <button
                    className={`flex-1 py-2 text-xs font-medium transition-colors ${activeTab === 'log' ? 'bg-slate-800 text-blue-400 border-b-2 border-blue-400' : 'text-slate-400 hover:text-slate-200'}`}
                    onClick={() => setActiveTab('log')}
                >
                    {t('right_sidebar.log')}
                </button>
            </div>

            {/* Content Area */}
            <div className="flex-1 overflow-y-auto p-2 scrollbar-thin scrollbar-thumb-slate-700 scrollbar-track-transparent">
                {activeTab === 'config' && config && onConfigUpdate && (
                    <div className="space-y-6 p-1">
                        <section>
                            <h3 className="text-xs font-bold text-teal-300 uppercase tracking-wider mb-2 border-b border-slate-700 pb-1">{t('right_sidebar.translation')}</h3>
                            <TranslationSettings config={config} onUpdate={onConfigUpdate} />
                        </section>

                        <section>
                            <h3 className="text-xs font-bold text-teal-300 uppercase tracking-wider mb-2 border-b border-slate-700 pb-1">{t('right_sidebar.style_layout')}</h3>
                            <SubtitleStyleSettings config={config} onUpdate={onConfigUpdate} />
                        </section>

                        <section>
                            <h3 className="text-xs font-bold text-teal-300 uppercase tracking-wider mb-2 border-b border-slate-700 pb-1">{t('right_sidebar.display')}</h3>
                            <DisplaySettings config={config} onUpdate={onConfigUpdate} />
                        </section>
                    </div>
                )}

                {activeTab === 'log' && (
                    <div className="space-y-1 font-mono text-xs">
                        {logs.length === 0 ? (
                            <div className="text-slate-600 text-center mt-4">{t('right_sidebar.no_logs')}</div>
                        ) : (
                            logs.slice().reverse().map((msg, i) => (
                                <div key={i} className="break-all border-b border-slate-800/50 pb-1 mb-1">
                                    <span className="text-slate-500">[{logs.length - i}]</span> {msg}
                                </div>
                            ))
                        )}
                    </div>
                )}

                {activeTab === 'transcript' && (
                    <div className="flex flex-col h-full bg-slate-900">
                        {/* Stats & Reset Header */}
                        <div className="p-2 border-b border-slate-800 flex justify-between items-center bg-slate-900 sticky top-0 z-10 shrink-0">
                            <div className="text-xs text-slate-400 font-mono">
                                History: <span className="text-teal-300 font-bold">{historyStats?.current_turns ?? 0}</span> / {historyStats?.max_turns ?? '?'}
                            </div>
                            <button
                                onClick={() => {
                                    if (confirm("会話履歴をリセットしますか？ (AIの記憶が消去されます)")) {
                                        socket?.emit('reset_history');
                                    }
                                }}
                                className="bg-red-900/50 hover:bg-red-800 text-red-200 px-3 py-1 rounded text-xs border border-red-700/50 transition-colors"
                            >
                                会話リセット
                            </button>
                        </div>

                        <div className="flex-1 overflow-y-auto space-y-4 p-2">
                            {transcript.length === 0 ? (
                                <div className="text-slate-500 text-center mt-4 text-xs">
                                    {t('right_sidebar.no_conversation')}
                                </div>
                            ) : (
                                transcript.map((msg) => (
                                    <div
                                        key={msg.id}
                                        className={`flex flex-col ${msg.type === 'user' ? 'items-end' : 'items-start'}`}
                                    >
                                        <div
                                            className={`max-w-[85%] rounded-lg p-3 text-sm ${msg.type === 'user'
                                                ? 'bg-blue-600 text-white rounded-tr-none'
                                                : 'bg-slate-700 text-slate-100 rounded-tl-none border border-slate-600'
                                                }`}
                                        >
                                            <div className="mb-1">{msg.text}</div>
                                        </div>
                                        <span className="text-[10px] text-slate-500 mt-1 px-1">
                                            {msg.type === 'user' ? t('right_sidebar.user') : t('right_sidebar.ai')} • {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                                        </span>
                                    </div>
                                ))
                            )}
                            <div ref={messagesEndRef} />
                        </div>
                    </div>
                )}
            </div>

            {/* Status Footer */}
            <div className="p-2 border-t border-slate-800 text-xs text-slate-500 flex justify-between">
                <span>v1.0.0</span>
                <span>Active</span>
            </div>
        </div>
    );
};
