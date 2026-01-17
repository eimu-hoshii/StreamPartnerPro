import { useState, useEffect, useRef } from 'react';
import { useSocket } from './hooks/useSocket';
import { Layout } from './components/Layout';
import { DraggableWrapper } from './components/DraggableWrapper';
import { AvatarRenderer } from './components/AvatarRenderer';
import { SubtitleLayer } from './components/SubtitleLayer';
import { SettingsPanel } from './components/SettingsPanel'; // Restore missing import
import { RightSidebar } from './components/RightSidebar';
import { SocketProvider } from './contexts/SocketContext';
import './components/components.css';

export interface TranscriptMessage {
    id: string;
    type: 'user' | 'ai';
    text: string;
    translations?: { [key: string]: string }; // Updated to support multiple languages
    timestamp: number;
}

// Default config with system prompt
const DEFAULT_CONFIG = {
    system: { prompt: "You are a helpful streaming partner AI." },
    api_keys: { openai: "", deepl: "" },
    translation: { enabled: true, user_enabled: true, ai_enabled: true, target_langs: ["EN"] },
    audio: { input_device: "Default" },
    display: { background_color: "#0f172a" },
    layout: {
        avatar: { x: 500, y: 300 },
        userMain: {
            x: 100, y: 700,
            style: { fontSize: 32, color: "#FFFFFF", strokeColor: "#000000", strokeWidth: 4 }
        },
        // We will generate default layout for languages on the fly if missing, 
        // using userSub/aiSub as base templates or offsets.
        userSub: {
            x: 100, y: 750,
            style: { fontSize: 24, color: "#AAAAAA", strokeColor: "#000000", strokeWidth: 2 }
        },
        aiMain: {
            x: 100, y: 850,
            style: { fontSize: 32, color: "#FFEE00", strokeColor: "#000000", strokeWidth: 4 }
        },
        aiSub: {
            x: 100, y: 900,
            style: { fontSize: 24, color: "#EEEEEE", strokeColor: "#000000", strokeWidth: 2 }
        },
    }
};

import { LanguageProvider } from './contexts/LanguageContext';

function App() {
    const { socket, isConnected, log } = useSocket();
    const [activeTab, setActiveTab] = useState<'home' | 'settings'>('home');
    const [config, setConfig] = useState<any>(DEFAULT_CONFIG);
    const [isConfigLoaded, setIsConfigLoaded] = useState(false);
    const [transcript, setTranscript] = useState<TranscriptMessage[]>([]);
    const [historyStats, setHistoryStats] = useState<{ current_turns: number, max_turns: number }>({ current_turns: 0, max_turns: 0 });
    const configRef = useRef(DEFAULT_CONFIG);

    useEffect(() => {
        configRef.current = config;
    }, [config]);

    useEffect(() => {
        if (!socket) return;

        const handleConfigUpdate = (newConfig: any) => {
            console.log("Config updated:", newConfig);
            const mergedConfig = {
                ...DEFAULT_CONFIG,
                ...newConfig,
                system: { ...DEFAULT_CONFIG.system, ...(newConfig.system || {}) },
                api_keys: { ...DEFAULT_CONFIG.api_keys, ...(newConfig.api_keys || {}) },
                translation: { ...DEFAULT_CONFIG.translation, ...(newConfig.translation || {}) },
                audio: { ...DEFAULT_CONFIG.audio, ...(newConfig.audio || {}) },
                display: { ...DEFAULT_CONFIG.display, ...(newConfig.display || {}) },
                layout: { ...DEFAULT_CONFIG.layout, ...(newConfig.layout || {}) }
            };
            setConfig(mergedConfig);
            setIsConfigLoaded(true);
        };

        const handleTranscriptUpdate = (data: any) => {
            setTranscript(prev => [...prev, {
                id: Date.now().toString() + Math.random(),
                type: (data.type as 'user' | 'ai') || 'user', // Type assertion
                text: data.text,
                translations: data.translations,
                timestamp: Date.now()
            }]);
            if (data.history_stats) {
                setHistoryStats(data.history_stats);
            }
        };

        const handleAiResponse = (data: any) => {
            setTranscript(prev => [...prev, {
                id: Date.now().toString() + Math.random(),
                type: (data.type as 'user' | 'ai') || 'ai', // Type assertion
                text: data.text,
                translations: data.translations,
                timestamp: Date.now()
            }]);
            if (data.history_stats) {
                setHistoryStats(data.history_stats);
            }
        };

        socket.on('config_updated', handleConfigUpdate);
        socket.on('transcript_update', handleTranscriptUpdate);
        socket.on('ai_response', handleAiResponse);

        socket.emit('request_config');

        return () => {
            socket.off('config_updated', handleConfigUpdate);
            socket.off('transcript_update', handleTranscriptUpdate);
            socket.off('ai_response', handleAiResponse);
        };
    }, [socket]);

    const getFallbackPosition = (key: string, index: number) => {
        // Shared fallback logic
        if (key.startsWith('userSub')) return { x: 100, y: 750 + (index * 50) };
        if (key.startsWith('aiSub')) return { x: 100, y: 900 + (index * 50) };
        return { x: 0, y: 0 };
    };

    const handleDragStop = (key: string, x: number, y: number) => {
        if (!socket) return;

        // Cast layout to any to allow dynamic string indexing
        const currentLayout = (configRef.current.layout || {}) as any;
        const targetLangs = configRef.current.translation?.target_langs || ["EN"];

        // Helper to find index for fallback
        // Only needed if we don't assume consistency, but let's try to match render logic
        let langIndex = 0;
        const parts = key.split('_');
        if (parts.length > 1) {
            const lang = parts[1];
            langIndex = targetLangs.indexOf(lang);
            if (langIndex === -1) langIndex = 0;
        }

        // Get Old Position to calculate Delta
        const storedItem = currentLayout[key];
        const oldX = storedItem?.x ?? getFallbackPosition(key, langIndex).x;
        const oldY = storedItem?.y ?? getFallbackPosition(key, langIndex).y;

        const deltaX = x - oldX;
        const deltaY = y - oldY;

        let mergedLayout = { ...currentLayout };

        // Update the dragged item
        mergedLayout[key] = {
            ...(storedItem || {}),
            x, y,
            style: storedItem?.style || (key.startsWith('user') ? DEFAULT_CONFIG.layout.userSub.style : DEFAULT_CONFIG.layout.aiSub.style)
        };

        // Group Dragging Logic for AI Subtitles
        if (key.startsWith('aiSub')) {
            targetLangs.forEach((lang: string, idx: number) => {
                const otherKey = `aiSub_${lang}`;
                if (otherKey !== key) {
                    const otherItem = currentLayout[otherKey];
                    const otherOldX = otherItem?.x ?? getFallbackPosition(otherKey, idx).x;
                    const otherOldY = otherItem?.y ?? getFallbackPosition(otherKey, idx).y;

                    mergedLayout[otherKey] = {
                        ...(otherItem || {}),
                        x: otherOldX + deltaX,
                        y: otherOldY + deltaY,
                        style: otherItem?.style || DEFAULT_CONFIG.layout.aiSub.style
                    };
                }
            });
        }

        const newConfig = {
            ...configRef.current,
            layout: mergedLayout
        };
        setConfig(newConfig);
        socket.emit('update_config', newConfig);
    };

    const handleTabChange = (newTab: 'home' | 'settings') => {
        if (activeTab === 'settings' && newTab === 'home') {
            // Refresh logic removed to persist logs (transcript state)
            setActiveTab('home');
        } else {
            setActiveTab(newTab);
        }
    };

    const handleRightSidebarConfigUpdate = (newConfig: any) => {
        setConfig(newConfig);
        if (socket) {
            socket.emit('update_config', newConfig);
        }
    };

    const layout = config.layout || DEFAULT_CONFIG.layout;
    const bgColor = config.display?.background_color || DEFAULT_CONFIG.display.background_color;
    const targetLangs = config.translation?.target_langs || ["EN"];

    return (
        <LanguageProvider initialLanguage={(config?.system as any)?.ui_language || 'ja'}>
            <Layout
                activeTab={activeTab}
                onTabChange={handleTabChange}
                isConnected={isConnected}
                rightPanel={
                    <RightSidebar
                        logs={log}
                        transcript={transcript}
                        config={config}
                        onConfigUpdate={handleRightSidebarConfigUpdate}
                        historyStats={historyStats}
                    />
                }
            >
                {/* HOME TAB: 配信画面 (Center Stage) */}
                {activeTab === 'home' && (
                    <div
                        className="relative w-full h-full overflow-hidden transition-colors duration-300"
                        style={{ backgroundColor: bgColor }}
                    >
                        {/* Draggable Areas - Avatar */}
                        <DraggableWrapper
                            key={isConfigLoaded ? 'loaded-avatar' : 'loading-avatar'}
                            defaultPosition={layout.avatar}
                            onStop={(x, y) => handleDragStop('avatar', x, y)}
                            className="z-20"
                        >
                            <AvatarRenderer config={config.avatar} />
                        </DraggableWrapper>

                        {/* User Main (Original) */}
                        <DraggableWrapper
                            key={isConfigLoaded ? 'loaded-userMain' : 'loading-userMain'}
                            defaultPosition={layout.userMain}
                            onStop={(x, y) => handleDragStop('userMain', x, y)}
                            className="z-30 is-text"
                            style={{ width: '100%' }}
                        >
                            <SubtitleLayer
                                type="user"
                                mode="main"
                                styleConfig={{ ...layout.userMain?.style, maxWidth: '100%' }}
                                duration={config.display?.subtitle_duration || 0}
                                showPlaceholders={config.display?.show_placeholders ?? true}
                            />
                        </DraggableWrapper>

                        {/* User Subtitles GROUP */}
                        {config.translation?.user_enabled && (
                            <DraggableWrapper
                                key={isConfigLoaded ? 'loaded-userSubGroup' : 'loading-userSubGroup'}
                                defaultPosition={layout.userSub || { x: 100, y: 750 }}
                                onStop={(x, y) => handleDragStop('userSub', x, y)}
                                className="z-30 is-text flex flex-col gap-1" // Removed items-center to allow full width stretch
                                style={{ width: '100%' }}
                            >
                                {targetLangs.map((lang: string) => {
                                    const key = `userSub_${lang}`;
                                    // Prioritize GROUP style over individual legacy style, and FORCE full width
                                    const style = {
                                        ...(layout[key]?.style || {}),
                                        ...(layout.userSub?.style || {}),
                                        maxWidth: '100%'
                                    };
                                    return (
                                        <SubtitleLayer
                                            key={lang}
                                            type="user"
                                            mode="sub"
                                            lang={lang}
                                            styleConfig={style}
                                            duration={config.display?.subtitle_duration || 0}
                                            showPlaceholders={config.display?.show_placeholders ?? true}
                                        />
                                    );
                                })}
                            </DraggableWrapper>
                        )}

                        {/* AI Main (Original) */}
                        <DraggableWrapper
                            key={isConfigLoaded ? 'loaded-aiMain' : 'loading-aiMain'}
                            defaultPosition={layout.aiMain}
                            onStop={(x, y) => handleDragStop('aiMain', x, y)}
                            className="z-30 is-text"
                            style={{ width: typeof layout.aiMain?.style?.maxWidth === 'string' ? layout.aiMain.style.maxWidth : `${layout.aiMain?.style?.maxWidth ?? 800}px` }}
                        >
                            <SubtitleLayer
                                type="ai"
                                mode="main"
                                styleConfig={layout.aiMain?.style}
                                duration={config.display?.subtitle_duration || 0}
                                showPlaceholders={config.display?.show_placeholders ?? true}
                            />
                        </DraggableWrapper>

                        {/* AI Subtitles GROUP */}
                        {config.translation?.ai_enabled && (
                            <DraggableWrapper
                                key={isConfigLoaded ? 'loaded-aiSubGroup' : 'loading-aiSubGroup'}
                                defaultPosition={layout.aiSub || { x: 100, y: 900 }}
                                onStop={(x, y) => handleDragStop('aiSub', x, y)}
                                className="z-30 is-text flex flex-col gap-1 items-center"
                                style={{ width: typeof layout.aiSub?.style?.maxWidth === 'string' ? layout.aiSub.style.maxWidth : `${layout.aiSub?.style?.maxWidth ?? 800}px` }}
                            >
                                {targetLangs.map((lang: string) => {
                                    const key = `aiSub_${lang}`;
                                    // Prioritize GROUP style over individual legacy style
                                    const style = { ...(layout[key]?.style || {}), ...(layout.aiSub?.style || {}) };
                                    return (
                                        <SubtitleLayer
                                            key={lang}
                                            type="ai"
                                            mode="sub"
                                            lang={lang}
                                            styleConfig={style}
                                            duration={config.display?.subtitle_duration || 0}
                                            showPlaceholders={config.display?.show_placeholders ?? true}
                                        />
                                    );
                                })}
                            </DraggableWrapper>
                        )}
                    </div>
                )}

                {/* SETTINGS TAB: 設定画面 (Center Stage Overlay) */}
                {activeTab === 'settings' && (
                    <div className="w-full h-full bg-slate-800 overflow-y-auto relative">
                        <div className="p-8">
                            <h1 className="text-3xl font-bold mb-6 text-white border-b border-slate-700 pb-2">Configuration</h1>
                            <SettingsPanel currentConfig={config} />
                        </div>
                    </div>
                )}
            </Layout>
        </LanguageProvider>
    );
}



// AppWrapper: SocketProviderでApp全体をラップする
export default function AppWrapper() {
    return (
        <SocketProvider>
            <App />
        </SocketProvider>
    );
}
