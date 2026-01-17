import React, { useState, useEffect } from 'react';
import { useSocket } from '../hooks/useSocket';
import { useLanguage } from '../contexts/LanguageContext';

interface Config {
    system?: {
        prompt: string;
        max_history?: number;
        ui_language?: 'en' | 'ja';
        user_dictionary?: string[];
        llm_provider?: 'openai' | 'gemini';
    };
    api_keys: {
        openai: string;
        deepl: string;
        gemini?: string;
    };
    translation: {
        enabled: boolean;
        provider?: 'deepl' | 'google';
        user_enabled: boolean;
        ai_enabled: boolean;
        target_langs: string[];
    };
    audio: {
        input_device: string;
        output_device?: string;
        tts_provider?: 'aivisspeech' | 'edge-tts';
        tts_speaker_id?: number;
        tts_url?: string;
        edge_tts_voice?: string;
    };
    display: {
        background_color: string;
        subtitle_duration?: number;
        show_placeholders?: boolean;
    };
    avatar?: {
        enabled: boolean;
        idle_image?: string;
        blinking_image?: string;
        speaking_image?: string;
        scale: number;
        threshold: number;
        lipsync_source?: 'mic' | 'tts';
        is_flipped?: boolean;
    };
    layout?: any;
}

interface SettingsPanelProps {
    currentConfig: any;
}



export const SettingsPanel: React.FC<SettingsPanelProps> = ({ currentConfig }) => {
    const { socket } = useSocket();
    const { t, setLanguage } = useLanguage();

    // Helper to merge config (defined inside to access default props if needed, or outside is fine too)
    function mergeConfig(cfg: any): Config {
        let startLangs = cfg.translation?.target_langs || ["EN"];
        if (startLangs.includes("CH")) {
            startLangs = startLangs.filter((l: string) => l !== "CH");
            if (!startLangs.includes("ZH")) startLangs.push("ZH");
        }
        return {
            system: {
                prompt: "You are a helpful streaming partner AI.",
                max_history: 0,
                ui_language: 'ja',
                user_dictionary: [],
                llm_provider: 'openai',
                ...cfg.system
            },
            api_keys: { openai: "", deepl: "", gemini: "", ...cfg.api_keys },
            translation: {
                enabled: true,
                provider: 'deepl',
                user_enabled: true,
                ai_enabled: true,
                target_langs: startLangs,
                ...cfg.translation
            },
            audio: {
                input_device: "Default",
                output_device: "Default",
                tts_provider: 'aivisspeech',
                tts_speaker_id: 0,
                tts_url: "http://127.0.0.1:10101",
                edge_tts_voice: "ja-JP-NanamiNeural",
                ...cfg.audio
            },
            display: {
                background_color: "#0f172a",
                subtitle_duration: 0,
                show_placeholders: true,
                ...cfg.display
            },
            avatar: {
                enabled: true,
                idle_image: "",
                blinking_image: "",
                speaking_image: "",
                scale: 1.0,
                threshold: 0.01,
                lipsync_source: 'mic',
                is_flipped: false,
                ...cfg.avatar
            },
            layout: { ...cfg.layout }
        };
    }

    const [localConfig, setLocalConfig] = useState<Config>(() => {
        return mergeConfig(currentConfig);
    });

    // Update local config when parent config changes
    useEffect(() => {
        setLocalConfig(mergeConfig(currentConfig));
    }, [currentConfig]);

    const [availableDevices, setAvailableDevices] = useState<string[]>([]);
    const [availableOutputDevices, setAvailableOutputDevices] = useState<string[]>([]);


    useEffect(() => {
        if (!socket) return;
        socket.on('input_devices_list', (devices: string[]) => {
            setAvailableDevices(devices);
        });
        socket.on('output_devices_list', (devices: string[]) => {
            setAvailableOutputDevices(devices);
        });

        socket.emit('get_input_devices');
        socket.emit('get_output_devices');

        return () => {
            socket.off('input_devices_list');
            socket.off('output_devices_list');
        };
    }, [socket]);

    const handleChange = (section: keyof Config, key: string, value: any) => {
        setLocalConfig(prev => ({
            ...prev,
            [section]: {
                ...prev[section as keyof Config],
                [key]: value
            }
        }));
    };



    const handleSave = () => {
        if (!socket) return;
        const payload = {
            ...currentConfig,
            ...localConfig,
            api_keys: { ...currentConfig.api_keys, ...localConfig.api_keys },
            translation: { ...currentConfig.translation, ...localConfig.translation },
            audio: { ...currentConfig.audio, ...localConfig.audio },
            display: { ...currentConfig.display, ...localConfig.display },
            system: { ...currentConfig.system, ...localConfig.system },
            avatar: { ...currentConfig.avatar, ...localConfig.avatar },
        };
        console.log("Saving Config Payload:", payload);
        socket.emit('update_config', payload);
        alert("Settings Saved!");
    };

    // File Picker Handler
    const handleFileSelect = (key: 'idle_image' | 'blinking_image' | 'speaking_image', e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files.length > 0) {
            const file = e.target.files[0];
            // In Electron, 'file.path' gives the absolute path on the filesystem.
            const path = (file as any).path;
            if (path) {
                handleChange('avatar', key, path);
            } else {
                alert("Could not get file path. Please ensure you are running in the App (Electron), not a browser.");
            }
        }
    };

    // Helper to format file path for preview
    const getPreviewSrc = (path?: string) => {
        if (!path) return undefined;
        if (path.startsWith('http') || path.startsWith('file://')) return path;
        // Try adding file protocol for local files
        return `file://${path}`;
    };


    return (
        <div className="bg-slate-800 p-6 rounded-lg shadow-lg max-w-4xl mx-auto text-white">
            <div className="flex justify-between items-center mb-6 border-b border-slate-700 pb-2">
                <h2 className="text-3xl font-bold">{t('settings.title')}</h2>

                <div className="flex items-center">
                    <select
                        className="bg-slate-700 text-white text-sm rounded px-2 py-1 border border-slate-600 mr-4 cursor-pointer outline-none focus:ring-1 focus:ring-blue-500"
                        value={localConfig.system?.ui_language || 'ja'}
                        onChange={(e) => {
                            const lang = e.target.value as 'en' | 'ja';
                            setLanguage(lang);
                            handleChange("system", "ui_language", lang);
                        }}
                    >
                        <option value="ja">日本語</option>
                        <option value="en">English</option>
                    </select>

                    <div className={`px-3 py-1 rounded-full text-sm font-bold flex items-center space-x-2 ${socket?.connected ? 'bg-green-900 text-green-300' : 'bg-red-900 text-red-300'}`}>
                        <div className={`w-3 h-3 rounded-full ${socket?.connected ? 'bg-green-500' : 'bg-red-500'}`}></div>
                        <span>{socket?.connected ? t('settings.backend_connected') : t('settings.backend_disconnected')}</span>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* AI & System Settings */}
                <div className="space-y-4 md:col-span-2">
                    <textarea
                        className="w-full bg-slate-900 border border-slate-600 rounded p-2 text-white focus:ring-2 focus:ring-purple-500 outline-none h-24"
                        value={localConfig.system?.prompt}
                        onChange={(e) => handleChange("system", "prompt", e.target.value)}
                        placeholder="You are a helpful... (Define the AI's persona here)"
                    />
                    <div>
                        <label className="block text-sm font-medium text-slate-300 mb-1">
                            {t('settings.max_history')}
                        </label>
                        <input
                            type="number"
                            className="w-full bg-slate-900 border border-slate-600 rounded p-2 text-white focus:ring-2 focus:ring-purple-500 outline-none"
                            value={localConfig.system?.max_history ?? 0}
                            onChange={(e) => handleChange("system", "max_history", parseInt(e.target.value))}
                            min="0"
                        />
                        <p className="text-xs text-slate-400 mt-1">
                            *Resets context after N turns to save tokens. 0 means keep history until manual reset/restart.
                        </p>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-slate-300 mb-1">
                            User Dictionary (Comma separated)
                        </label>
                        <textarea
                            className="w-full bg-slate-900 border border-slate-600 rounded p-2 text-white focus:ring-2 focus:ring-purple-500 outline-none h-24"
                            value={(localConfig.system?.user_dictionary || []).join(', ')}
                            onChange={(e) => {
                                const val = e.target.value;
                                const list = val.split(',').map(s => s.trim()).filter(s => s.length > 0);
                                handleChange("system", "user_dictionary", list);
                            }}
                            placeholder="e.g. Apex, Valorant, Pokémon"
                        />
                        <p className="text-xs text-slate-400 mt-1">
                            *Add words here to improve recognition of specific terms.
                        </p>
                    </div>
                </div>

                {/* LLM Provider Selection */}
                <div className="pt-4 border-t border-slate-700 mt-4">
                    <h3 className="text-xl font-semibold text-purple-400 mb-2">{t('settings.llm_provider')}</h3>
                    <select
                        className="w-full bg-slate-900 border border-slate-600 rounded p-2 text-white focus:ring-2 focus:ring-purple-500 outline-none"
                        value={localConfig.system?.llm_provider || 'openai'}
                        onChange={(e) => handleChange("system", "llm_provider", e.target.value)}
                    >
                        <option value="openai">OpenAI (Paid/High Quality)</option>
                        <option value="gemini">Google Gemini (Free/Fast)</option>
                    </select>
                </div>

                {/* Translation Settings Block */}
                <div className="pt-4 border-t border-slate-700 mt-4">
                    <h3 className="text-xl font-semibold text-green-400 mb-2">{t('settings.translation_provider')}</h3>
                    <div>
                        <select
                            className="w-full bg-slate-900 border border-slate-600 rounded p-2 text-white focus:ring-2 focus:ring-green-500 outline-none"
                            value={localConfig.translation?.provider || 'deepl'}
                            onChange={(e) => handleChange("translation", "provider", e.target.value)}
                        >
                            <option value="deepl">DeepL (Paid/Higher Quality)</option>
                            <option value="google">Google Translate (Free)</option>
                        </select>
                    </div>
                </div>

                <div className="space-y-4">
                    <h3 className="text-xl font-semibold text-blue-400 border-b border-slate-600 pb-2">{t('settings.api_keys')}</h3>
                    <div>
                        <label className="block text-sm font-medium text-slate-300 mb-1">OpenAI Key</label>
                        <input
                            type="password"
                            className="w-full bg-slate-900 border border-slate-600 rounded p-2 text-white focus:ring-2 focus:ring-blue-500 outline-none"
                            value={localConfig.api_keys.openai}
                            onChange={(e) => handleChange("api_keys", "openai", e.target.value)}
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-slate-300 mb-1">DeepL Key</label>
                        <input
                            type="password"
                            className="w-full bg-slate-900 border border-slate-600 rounded p-2 text-white focus:ring-2 focus:ring-blue-500 outline-none"
                            value={localConfig.api_keys.deepl}
                            onChange={(e) => handleChange("api_keys", "deepl", e.target.value)}
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-slate-300 mb-1">{t('settings.gemini_key')}</label>
                        <input
                            type="password"
                            className="w-full bg-slate-900 border border-slate-600 rounded p-2 text-white focus:ring-2 focus:ring-blue-500 outline-none"
                            value={localConfig.api_keys.gemini || ""}
                            onChange={(e) => handleChange("api_keys", "gemini", e.target.value)}
                        />
                    </div>
                </div>



                <div className="space-y-4">
                    <h3 className="text-xl font-semibold text-red-400 border-b border-slate-600 pb-2">{t('settings.audio_tts')}</h3>
                    <div>
                        <label className="block text-sm font-medium text-slate-300 mb-1">{t('settings.input_device')}</label>
                        <div className="flex space-x-2">
                            <select
                                className="w-full bg-slate-900 border border-slate-600 rounded p-2 text-white focus:ring-2 focus:ring-blue-500 outline-none"
                                value={localConfig.audio.input_device}
                                onChange={(e) => handleChange("audio", "input_device", e.target.value)}
                            >
                                <option value="Default">Default System Device</option>
                                {availableDevices.map((device, idx) => (
                                    <option key={idx} value={device}>{device}</option>
                                ))}
                            </select>
                            <button
                                onClick={() => {
                                    socket?.emit('get_input_devices');
                                    socket?.emit('get_output_devices');
                                }}
                                className="bg-slate-700 hover:bg-slate-600 text-white px-3 rounded border border-slate-500"
                                title="Refresh Devices"
                            >
                                ↻
                            </button>
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-slate-300 mb-1">{t('settings.output_device')}</label>
                        <div className="flex space-x-2">
                            <select
                                className="w-full bg-slate-900 border border-slate-600 rounded p-2 text-white focus:ring-2 focus:ring-blue-500 outline-none"
                                value={localConfig.audio.output_device || "Default"}
                                onChange={(e) => handleChange("audio", "output_device", e.target.value)}
                            >
                                <option value="Default">Default System Device</option>
                                {availableOutputDevices.map((device, idx) => (
                                    <option key={idx} value={device}>{device}</option>
                                ))}
                            </select>
                        </div>
                        <p className="text-xs text-slate-400 mt-1">
                            *This app plays the audio received from AivisSpeech. Select where you want to hear it (e.g., Virtual Cable for OBS).
                        </p>
                    </div>

                    {/* TTS Settings */}
                    <div className="border-t border-slate-700 pt-4 mt-4">
                        <label className="block text-sm font-medium text-slate-300 mb-1">{t('settings.tts_provider')}</label>
                        <select
                            className="w-full bg-slate-900 border border-slate-600 rounded p-2 text-white focus:ring-2 focus:ring-red-500 outline-none mb-4"
                            value={localConfig.audio?.tts_provider || 'aivisspeech'}
                            onChange={(e) => handleChange("audio", "tts_provider", e.target.value)}
                        >
                            <option value="aivisspeech">AivisSpeech (Local App)</option>
                            <option value="edge-tts">Edge-TTS (Free/No App)</option>
                        </select>

                        {localConfig.audio?.tts_provider === 'edge-tts' ? (
                            <div>
                                <label className="block text-sm font-medium text-slate-300 mb-1">{t('settings.edge_voice')}</label>
                                <input
                                    type="text"
                                    className="w-full bg-slate-900 border border-slate-600 rounded p-2 text-white focus:ring-2 focus:ring-red-500 outline-none"
                                    value={localConfig.audio.edge_tts_voice ?? "ja-JP-NanamiNeural"}
                                    onChange={(e) => handleChange("audio", "edge_tts_voice", e.target.value)}
                                    placeholder="e.g. ja-JP-NanamiNeural"
                                />
                                <p className="text-xs text-slate-400 mt-1">
                                    *Common voices: ja-JP-NanamiNeural, ja-JP-KeitaNeural, en-US-AriaNeural
                                </p>
                            </div>
                        ) : (
                            <>
                                <div className="mb-2">
                                    <label className="block text-sm font-medium text-slate-300 mb-1">{t('settings.tts_speaker_id')}</label>
                                    <input
                                        type="number"
                                        className="w-full bg-slate-900 border border-slate-600 rounded p-2 text-white focus:ring-2 focus:ring-blue-500 outline-none"
                                        value={localConfig.audio.tts_speaker_id ?? 0}
                                        onChange={(e) => handleChange("audio", "tts_speaker_id", parseInt(e.target.value))}
                                        min="0"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-300 mb-1">{t('settings.tts_url')}</label>
                                    <input
                                        type="text"
                                        className="w-full bg-slate-900 border border-slate-600 rounded p-2 text-white focus:ring-2 focus:ring-blue-500 outline-none"
                                        value={localConfig.audio.tts_url ?? "http://127.0.0.1:10101"}
                                        onChange={(e) => handleChange("audio", "tts_url", e.target.value)}
                                    />
                                </div>
                            </>
                        )}
                    </div>
                </div>

                {/* Avatar Settings Section (Enhanced) */}
                <div className="space-y-4 md:col-span-2">
                    <h3 className="text-xl font-semibold text-orange-400 border-b border-slate-600 pb-2">{t('settings.avatar_settings')}</h3>

                    <div className="flex items-center space-x-4 mb-4 bg-slate-900 p-3 rounded">
                        <label className="font-medium text-slate-300">{t('settings.lipsync_source')}:</label>
                        <select
                            className="bg-slate-800 border border-slate-600 rounded px-2 py-1 text-white focus:ring-2 focus:ring-orange-500 outline-none"
                            value={localConfig.avatar?.lipsync_source || 'mic'}
                            onChange={(e) => handleChange("avatar", "lipsync_source", e.target.value)}
                        >
                            <option value="mic">User Microphone (Sync to User)</option>
                            <option value="tts">AI Speech (Sync to TTS)</option>
                        </select>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        {/* Idle Image */}
                        <div className="bg-slate-900 p-3 rounded border border-slate-700 flex flex-col items-center">
                            <label className="block text-sm font-bold text-slate-300 mb-2">{t('settings.idle_image')}</label>
                            <div className="w-24 h-24 bg-slate-800 mb-2 flex items-center justify-center overflow-hidden rounded border border-slate-600 relative">
                                {localConfig.avatar?.idle_image ? (
                                    <img
                                        src={getPreviewSrc(localConfig.avatar?.idle_image)}
                                        alt="Idle"
                                        className="object-contain w-full h-full"
                                        style={{ transform: localConfig.avatar?.is_flipped ? 'scaleX(-1)' : 'none' }}
                                    />
                                ) : <span className="text-xs text-slate-500">No Image</span>}
                            </div>
                            <label className="cursor-pointer bg-blue-600 hover:bg-blue-700 text-white text-xs px-3 py-1 rounded">
                                <input type="file" accept="image/*" className="hidden" onChange={(e) => handleFileSelect('idle_image', e)} />
                            </label>
                            <input type="text" className="w-full bg-transparent text-xs text-slate-500 mt-1 text-center truncate" value={localConfig.avatar?.idle_image || ""} readOnly title={localConfig.avatar?.idle_image} />
                        </div>

                        {/* Blinking Image */}
                        <div className="bg-slate-900 p-3 rounded border border-slate-700 flex flex-col items-center">
                            <label className="block text-sm font-bold text-slate-300 mb-2">{t('settings.blink_image')}</label>
                            <div className="w-24 h-24 bg-slate-800 mb-2 flex items-center justify-center overflow-hidden rounded border border-slate-600">
                                {localConfig.avatar?.blinking_image ? (
                                    <img
                                        src={getPreviewSrc(localConfig.avatar?.blinking_image)}
                                        alt="Blink"
                                        className="object-contain w-full h-full"
                                        style={{ transform: localConfig.avatar?.is_flipped ? 'scaleX(-1)' : 'none' }}
                                    />
                                ) : <span className="text-xs text-slate-500">No Image</span>}
                            </div>
                            <label className="cursor-pointer bg-blue-600 hover:bg-blue-700 text-white text-xs px-3 py-1 rounded">
                                <input type="file" accept="image/*" className="hidden" onChange={(e) => handleFileSelect('blinking_image', e)} />
                            </label>
                            <input type="text" className="w-full bg-transparent text-xs text-slate-500 mt-1 text-center truncate" value={localConfig.avatar?.blinking_image || ""} readOnly title={localConfig.avatar?.blinking_image} />
                        </div>

                        {/* Speaking Image */}
                        <div className="bg-slate-900 p-3 rounded border border-slate-700 flex flex-col items-center">
                            <label className="block text-sm font-bold text-slate-300 mb-2">{t('settings.speaking_image')}</label>
                            <div className="w-24 h-24 bg-slate-800 mb-2 flex items-center justify-center overflow-hidden rounded border border-slate-600">
                                {localConfig.avatar?.speaking_image ? (
                                    <img
                                        src={getPreviewSrc(localConfig.avatar?.speaking_image)}
                                        alt="Speak"
                                        className="object-contain w-full h-full"
                                        style={{ transform: localConfig.avatar?.is_flipped ? 'scaleX(-1)' : 'none' }}
                                    />
                                ) : <span className="text-xs text-slate-500">No Image</span>}
                            </div>
                            <label className="cursor-pointer bg-blue-600 hover:bg-blue-700 text-white text-xs px-3 py-1 rounded">
                                <input type="file" accept="image/*" className="hidden" onChange={(e) => handleFileSelect('speaking_image', e)} />
                            </label>
                            <input type="text" className="w-full bg-transparent text-xs text-slate-500 mt-1 text-center truncate" value={localConfig.avatar?.speaking_image || ""} readOnly title={localConfig.avatar?.speaking_image} />
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4 mt-2">
                        <div>
                            <label className="block text-sm font-medium text-slate-300 mb-1">{t('settings.scale')}: {localConfig.avatar?.scale?.toFixed(1) || 1.0}</label>
                            <input
                                type="range"
                                min="0.1"
                                max="5.0"
                                step="0.1"
                                className="w-full"
                                value={localConfig.avatar?.scale || 1.0}
                                onChange={(e) => handleChange("avatar", "scale", parseFloat(e.target.value))}
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-slate-300 mb-1">{t('settings.threshold')}: {localConfig.avatar?.threshold || 0.01}</label>
                            <input
                                type="range"
                                min="0.0001"
                                max="0.1"
                                step="0.0001"
                                className="w-full"
                                value={localConfig.avatar?.threshold || 0.01}
                                onChange={(e) => handleChange("avatar", "threshold", parseFloat(e.target.value))}
                            />
                        </div>

                        <div className="col-span-2">
                            <label className="flex items-center space-x-2 cursor-pointer bg-slate-900 p-3 rounded border border-slate-700 max-w-xs">
                                <input
                                    type="checkbox"
                                    className="w-5 h-5 text-orange-600 rounded focus:ring-orange-500"
                                    checked={localConfig.avatar?.is_flipped ?? false}
                                    onChange={(e) => handleChange("avatar", "is_flipped", e.target.checked)}
                                />
                                <span className="font-medium text-slate-300">{t('settings.flip_mirror')}</span>
                            </label>
                        </div>
                    </div>
                </div>
            </div>

            <div className="mt-8 flex justify-end space-x-4 border-t border-slate-700 pt-4">
                <button
                    onClick={handleSave}
                    className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded shadow transition-colors"
                >
                    {t('settings.save_changes')}
                </button>
            </div>
        </div >
    );
};
