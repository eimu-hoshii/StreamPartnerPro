import React, { useEffect, useState } from 'react';
import { useSocket } from '../hooks/useSocket';

export interface SubtitleStyle {
    fontSize: number;
    color: string;
    strokeColor?: string;
    strokeWidth?: number;
    fontFamily?: string;
    backgroundColor?: string;
    maxWidth?: number | string;
    textAlign?: 'left' | 'center' | 'right';
    transform?: string;
}

interface SubtitleLayerProps {
    type: 'user' | 'ai';
    mode: 'main' | 'sub';
    lang?: string; // Target language code (e.g., 'EN', 'KO')
    styleConfig?: SubtitleStyle;
    duration?: number; // Auto-hide duration in seconds (0 = Infinity)
    showPlaceholders?: boolean; // Toggle to show/hide waiting text
}

export const SubtitleLayer: React.FC<SubtitleLayerProps> = ({ type, mode, lang, styleConfig, duration = 0, showPlaceholders = true }) => {
    const { socket } = useSocket();
    const [text, setText] = useState("");
    const [translation, setTranslation] = useState(""); // For backward compat, or use just display text

    // Style logic ...
    const style: React.CSSProperties = {
        fontSize: `${styleConfig?.fontSize || 24}px`,
        color: styleConfig?.color || '#FFFFFF',
        fontFamily: styleConfig?.fontFamily || 'sans-serif',
        WebkitTextStroke: styleConfig?.strokeWidth ? `${styleConfig.strokeWidth}px ${styleConfig.strokeColor}` : undefined,
        textShadow: '0px 2px 4px rgba(0,0,0,0.5)',
        backgroundColor: styleConfig?.backgroundColor || 'transparent',
        maxWidth: styleConfig?.maxWidth
            ? (typeof styleConfig.maxWidth === 'number' ? `${styleConfig.maxWidth}px` : styleConfig.maxWidth)
            : '800px', // Default 800px if not set
        textAlign: styleConfig?.textAlign || 'left',
        width: '100%', // Take up max width
        transform: styleConfig?.transform, // Allow custom transform (e.g. translateX(-50%))
    };

    useEffect(() => {
        if (!socket) return;
        let timer: NodeJS.Timeout;

        const handleUpdate = (data: any) => {
            if (data.type === type) {
                if (mode === 'main') {
                    setText(data.text);
                } else if (mode === 'sub' && lang && data.translations) {
                    setTranslation(data.translations[lang] || "");
                } else {
                    setTranslation(data.translation || "");
                }

                // Reset auto-hide timer
                if (duration > 0) {
                    if (timer) clearTimeout(timer);
                    timer = setTimeout(() => {
                        setText("");
                        setTranslation("");
                    }, duration * 1000);
                }
            }
        };

        const eventName = type === 'user' ? 'transcript_update' : 'ai_response';
        socket.on(eventName, handleUpdate);

        return () => {
            socket.off(eventName, handleUpdate);
            if (timer) clearTimeout(timer);
        };
    }, [socket, type, mode, lang, duration]);

    const content = mode === 'main' ? text : translation;
    const placeholder = mode === 'main'
        ? (type === 'user' ? "Waiting for speech..." : "AI Response...")
        : (lang ? `${lang} Translation...` : "Translation...");

    const hasContent = !!content;

    // Visual feedback: Show border if content exists OR placeholders are enabled (for layout editing)
    const showBorder = hasContent || showPlaceholders;
    const borderClass = showBorder
        ? 'border border-dashed border-white/20 hover:border-white/50 bg-black/10'
        : '';

    const containerClass = `subtitle-layer p-2 rounded whitespace-pre-wrap break-words pointer-events-none transition-all duration-200 ${borderClass}`;

    return (
        <div
            className={containerClass}
            style={style}
        >
            <span className="pointer-events-auto">
                {content || (showPlaceholders && <span className="opacity-50 italic text-sm">{placeholder}</span>)}
            </span>
        </div>
    );
};
