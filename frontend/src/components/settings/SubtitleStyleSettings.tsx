import React, { useState } from 'react';
import { useLanguage } from '../../contexts/LanguageContext';

interface SubtitleStyleSettingsProps {
    config: any;
    onUpdate: (newConfig: any) => void;
}

export const SubtitleStyleSettings: React.FC<SubtitleStyleSettingsProps> = ({ config, onUpdate }) => {
    const { t } = useLanguage();
    const [editingKey, setEditingKey] = useState<string>('');
    const layout = config.layout || {};

    // Helper: Snap (Removed)



    // Helper: Align Relative - Removed as per user request (Step 944)

    const updateStyle = (key: string, value: any) => {
        if (!editingKey) return;
        onUpdate({
            ...config,
            layout: {
                ...layout,
                [editingKey]: {
                    ...layout[editingKey],
                    style: { ...layout[editingKey]?.style, [key]: value }
                }
            }
        });
    };

    const updateCoord = (coord: 'x' | 'y', value: number) => {
        if (!editingKey) return;
        onUpdate({
            ...config,
            layout: {
                ...layout,
                [editingKey]: { ...layout[editingKey], [coord]: value }
            }
        });
    };

    const setAlignment = (align: 'left' | 'center' | 'right') => {
        if (!editingKey) return;

        const isFullWidthConfig = ['userMain', 'userSub'].includes(editingKey);

        // Clear transform, set align
        const updatedStyle = {
            ...layout[editingKey]?.style,
            textAlign: align,
            transform: undefined // Clear previous centering transforms
        };

        const updatedItem = {
            ...layout[editingKey],
            // For User items, force X=0. For AI items, keep current X (user drags it).
            x: isFullWidthConfig ? 0 : layout[editingKey].x,
            style: updatedStyle
        };

        onUpdate({
            ...config,
            layout: { ...layout, [editingKey]: updatedItem }
        });
    };

    return (
        <div className="space-y-4">
            <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">{t('subtitle_settings.target_element')}</label>
                <select
                    className="w-full bg-slate-800 border border-slate-600 rounded p-1 text-xs text-white"
                    value={editingKey}
                    onChange={(e) => setEditingKey(e.target.value)}
                >
                    <option value="">{t('subtitle_settings.select_element')}</option>
                    {[
                        { value: 'userMain', label: t('subtitle_settings.user_main') },
                        { value: 'userSub', label: t('subtitle_settings.user_sub') },
                        { value: 'aiMain', label: t('subtitle_settings.ai_main') },
                        { value: 'aiSub', label: t('subtitle_settings.ai_sub') }
                    ].map(opt => (
                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                </select>
            </div>

            {editingKey && layout[editingKey] && (
                <div className="space-y-3 border-t border-slate-700 pt-3">
                    {/* Manual Position */}
                    <div className="grid grid-cols-2 gap-2">
                        <div>
                            <label className="block text-[10px] text-slate-400">{t('subtitle_settings.x')}</label>
                            <input type="number" value={Math.round(layout[editingKey].x || 0)} onChange={e => updateCoord('x', parseInt(e.target.value))} className="w-full bg-slate-800 border border-slate-600 rounded px-1 text-xs" />
                        </div>
                        <div>
                            <label className="block text-[10px] text-slate-400">{t('subtitle_settings.y')}</label>
                            <input type="number" value={Math.round(layout[editingKey].y || 0)} onChange={e => updateCoord('y', parseInt(e.target.value))} className="w-full bg-slate-800 border border-slate-600 rounded px-1 text-xs" />
                        </div>
                    </div>

                    {/* Quick Tools */}
                    {['userMain', 'userSub', 'aiMain', 'aiSub'].includes(editingKey) && (
                        <div className="flex flex-col gap-2">
                            <div className="flex space-x-1">
                                <button onClick={() => setAlignment('left')} className="px-2 py-1 bg-indigo-600 rounded text-[10px] flex-1">{t('subtitle_settings.align_left')}</button>
                                <button onClick={() => setAlignment('center')} className="px-2 py-1 bg-indigo-600 rounded text-[10px] flex-1">{t('subtitle_settings.align_center')}</button>
                                <button onClick={() => setAlignment('right')} className="px-2 py-1 bg-indigo-600 rounded text-[10px] flex-1">{t('subtitle_settings.align_right')}</button>
                            </div>
                        </div>
                    )}

                    {/* Style Controls */}
                    <div>
                        <label className="block text-[10px] text-slate-400">{t('subtitle_settings.font_family')}</label>
                        <select
                            className="w-full bg-slate-800 border border-slate-600 rounded p-1 text-xs text-white mb-2"
                            style={{ fontFamily: layout[editingKey].style?.fontFamily || 'sans-serif' }}
                            value={layout[editingKey].style?.fontFamily || 'sans-serif'}
                            onChange={(e) => updateStyle('fontFamily', e.target.value)}
                        >
                            <option value="sans-serif">Default (Sans)</option>
                            <option value="'Noto Sans JP', sans-serif" style={{ fontFamily: "'Noto Sans JP', sans-serif" }}>Noto Sans JP (標準)</option>
                            <option value="'Noto Serif JP', serif" style={{ fontFamily: "'Noto Serif JP', serif" }}>Noto Serif JP (明朝)</option>
                            <option value="'M PLUS 1p', sans-serif" style={{ fontFamily: "'M PLUS 1p', sans-serif" }}>M PLUS 1p (モダン)</option>
                            <option value="'M PLUS Rounded 1c', sans-serif" style={{ fontFamily: "'M PLUS Rounded 1c', sans-serif" }}>M PLUS Rounded (丸文字)</option>
                            <option value="'Dela Gothic One', cursive" style={{ fontFamily: "'Dela Gothic One', cursive" }}>Dela Gothic (力強い)</option>
                            <option value="'DotGothic16', sans-serif" style={{ fontFamily: "'DotGothic16', sans-serif" }}>DotGothic16 (ドット絵)</option>
                            <option value="'Hachi Maru Pop', cursive" style={{ fontFamily: "'Hachi Maru Pop', cursive" }}>Hachi Maru Pop (手書き)</option>
                        </select>

                        {!['userMain', 'userSub'].includes(editingKey) && (
                            <>
                                <label className="block text-[10px] text-slate-400 mb-1">{t('subtitle_settings.max_width')}</label>
                                <input
                                    type="range" min="200" max="1800" step="50"
                                    value={layout[editingKey].style?.maxWidth || 1000}
                                    onChange={(e) => updateStyle('maxWidth', parseInt(e.target.value))}
                                    className="w-full h-1 bg-slate-600 rounded-lg appearance-none cursor-pointer mb-2"
                                />
                            </>
                        )}
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                        <div>
                            <label className="block text-[10px] text-slate-400">{t('subtitle_settings.font_size')}</label>
                            <input type="number" value={layout[editingKey].style?.fontSize || 24} onChange={e => updateStyle('fontSize', parseInt(e.target.value))} className="w-full bg-slate-800 border border-slate-600 rounded px-1 text-xs" />
                        </div>
                        <div>
                            <label className="block text-[10px] text-slate-400">{t('subtitle_settings.stroke_width')}</label>
                            <input type="number" value={layout[editingKey].style?.strokeWidth || 0} onChange={e => updateStyle('strokeWidth', parseInt(e.target.value))} className="w-full bg-slate-800 border border-slate-600 rounded px-1 text-xs" />
                        </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                        <div>
                            <label className="block text-[10px] text-slate-400">{t('subtitle_settings.text_color')}</label>
                            <input type="color" value={layout[editingKey].style?.color || '#ffffff'} onChange={e => updateStyle('color', e.target.value)} className="w-full h-6 p-0 border-0" />
                        </div>
                        <div>
                            <label className="block text-[10px] text-slate-400">{t('subtitle_settings.stroke_color')}</label>
                            <input type="color" value={layout[editingKey].style?.strokeColor || '#000000'} onChange={e => updateStyle('strokeColor', e.target.value)} className="w-full h-6 p-0 border-0" />
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};
