import React from 'react';

interface DisplaySettingsProps {
    config: any;
    onUpdate: (newConfig: any) => void;
}

export const DisplaySettings: React.FC<DisplaySettingsProps> = ({ config, onUpdate }) => {
    return (
        <div className="space-y-4">
            <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">
                    Background Color (Chroma Key)
                </label>
                <div className="flex items-center space-x-2">
                    <input
                        type="color"
                        value={config.display.background_color}
                        onChange={(e) => onUpdate({
                            ...config,
                            display: { ...config.display, background_color: e.target.value }
                        })}
                        className="h-8 w-16 bg-transparent cursor-pointer rounded overflow-hidden p-0 border border-slate-600"
                    />
                    <input
                        type="text"
                        value={config.display.background_color}
                        onChange={(e) => onUpdate({
                            ...config,
                            display: { ...config.display, background_color: e.target.value }
                        })}
                        className="flex-1 bg-slate-800 border border-slate-600 rounded px-2 py-1 text-xs text-white"
                    />
                </div>
                <div className="mt-2 flex space-x-2">
                    {['#00FF00', '#0000FF', '#FF00FF', '#0f172a'].map((color) => (
                        <button
                            key={color}
                            onClick={() => onUpdate({
                                ...config,
                                display: { ...config.display, background_color: color }
                            })}
                            className="w-6 h-6 rounded border border-slate-600"
                            style={{ backgroundColor: color }}
                            title={color}
                        />
                    ))}
                </div>
            </div>

            <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">
                    Subtitle Duration (ms)
                </label>
                <input
                    type="number"
                    value={config.display.subtitle_duration || 0}
                    onChange={(e) => onUpdate({
                        ...config,
                        display: { ...config.display, subtitle_duration: parseInt(e.target.value) }
                    })}
                    className="w-full bg-slate-800 border border-slate-600 rounded px-2 py-1 text-xs text-white"
                />
            </div>

            <label className="flex items-center space-x-2 cursor-pointer">
                <input
                    type="checkbox"
                    checked={config.display.show_placeholders ?? true}
                    onChange={(e) => onUpdate({
                        ...config,
                        display: { ...config.display, show_placeholders: e.target.checked }
                    })}
                    className="form-checkbox h-4 w-4 text-blue-600 rounded bg-slate-700 border-slate-500"
                />
                <span className="text-sm text-slate-300">Show Placeholders</span>
            </label>
        </div>
    );
};
