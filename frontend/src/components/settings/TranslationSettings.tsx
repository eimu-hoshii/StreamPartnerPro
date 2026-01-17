import React from 'react';

interface TranslationSettingsProps {
    config: any;
    onUpdate: (newConfig: any) => void;
}

const SUPPORTED_LANGUAGES = [
    { code: 'EN', name: 'English' },
    { code: 'ZH', name: 'Chinese' },
    { code: 'ES', name: 'Spanish' },
    { code: 'FR', name: 'French' },
    { code: 'DE', name: 'German' },
    { code: 'RU', name: 'Russian' },
    { code: 'AR', name: 'Arabic' },
    { code: 'KO', name: 'Korean' },
    { code: 'JA', name: 'Japanese' },
];

export const TranslationSettings: React.FC<TranslationSettingsProps> = ({ config, onUpdate }) => {
    const handleToggle = (key: string) => {
        onUpdate({
            ...config,
            translation: {
                ...config.translation,
                [key]: !config.translation[key]
            }
        });
    };

    const handleLangToggle = (langCode: string) => {
        const currentLangs = config.translation.target_langs || [];
        let newLangs;
        if (currentLangs.includes(langCode)) {
            newLangs = currentLangs.filter((l: string) => l !== langCode);
        } else {
            newLangs = [...currentLangs, langCode];
        }
        onUpdate({
            ...config,
            translation: {
                ...config.translation,
                target_langs: newLangs
            }
        });
    };

    return (
        <div className="space-y-4">
            <div className="flex items-center space-x-4">
                <label className="flex items-center space-x-2 cursor-pointer">
                    <input
                        type="checkbox"
                        checked={config.translation.user_enabled}
                        onChange={() => handleToggle('user_enabled')}
                        className="form-checkbox h-4 w-4 text-blue-600 rounded bg-slate-700 border-slate-500"
                    />
                    <span className="text-sm text-slate-300">User Translation</span>
                </label>
                <label className="flex items-center space-x-2 cursor-pointer">
                    <input
                        type="checkbox"
                        checked={config.translation.ai_enabled}
                        onChange={() => handleToggle('ai_enabled')}
                        className="form-checkbox h-4 w-4 text-blue-600 rounded bg-slate-700 border-slate-500"
                    />
                    <span className="text-sm text-slate-300">AI Translation</span>
                </label>
            </div>

            <div>
                <label className="block text-xs font-medium text-slate-400 mb-2">Target Languages</label>
                <div className="grid grid-cols-3 gap-2">
                    {SUPPORTED_LANGUAGES.map((lang) => (
                        <button
                            key={lang.code}
                            onClick={() => handleLangToggle(lang.code)}
                            className={`px-2 py-1 text-xs rounded border ${config.translation.target_langs?.includes(lang.code)
                                    ? 'bg-blue-600 border-blue-500 text-white'
                                    : 'bg-slate-800 border-slate-600 text-slate-400 hover:border-slate-500'
                                }`}
                        >
                            {lang.name}
                        </button>
                    ))}
                </div>
            </div>
        </div>
    );
};
