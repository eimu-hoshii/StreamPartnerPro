import React, { useState, useEffect } from 'react';
import { useSocket } from '../hooks/useSocket';

interface AvatarRendererProps {
    config?: {
        idle_image?: string;
        blinking_image?: string; // Eyes Closed, Mouth Closed
        speaking_image?: string;
        scale?: number;
        is_flipped?: boolean;
    };
}

export const AvatarRenderer: React.FC<AvatarRendererProps> = ({ config }) => {
    const { socket } = useSocket();
    const [lipsyncState, setLipsyncState] = useState<'idle' | 'open' | 'closed'>('idle');
    const [isBlinking, setIsBlinking] = useState(false);

    // Default assets (fallback)
    const DEFAULT_IMAGES = {
        idle: 'assets/avatars/idle.png',
        open: 'assets/avatars/open.png',
        closed: 'assets/avatars/closed.png'
    };

    // LipSync Event Listener
    useEffect(() => {
        if (!socket) return;

        const handler = (data: { state: string, volume: number }) => {
            if (['idle', 'open', 'closed'].includes(data.state)) {
                setLipsyncState(data.state as any);
            }
        };
        socket.on('lipsync_event', handler);
        return () => { socket.off('lipsync_event', handler); };
    }, [socket]);

    // Blinking Logic
    useEffect(() => {
        if (lipsyncState !== 'idle') {
            setIsBlinking(false);
            return;
        }

        // Random blink interval between 2s and 6s
        // We use a recursive timeout to ensure variable intervals
        let timer: NodeJS.Timeout;

        const scheduleBlink = () => {
            const nextBlinkInterval = Math.random() * 4000 + 2000; // 2000-6000ms
            timer = setTimeout(() => {
                setIsBlinking(true);
                // Close eyes for 150ms
                setTimeout(() => {
                    setIsBlinking(false);
                    scheduleBlink(); // Schedule next blink after this one finishes
                }, 150);
            }, nextBlinkInterval);
        };

        scheduleBlink();

        return () => clearTimeout(timer);
    }, [lipsyncState]);

    // Determine current image source
    const getSrc = () => {
        let path = "";

        if (lipsyncState === 'open') {
            path = config?.speaking_image || DEFAULT_IMAGES.open;
        } else {
            // Idle state: check if blinking
            if (isBlinking && config?.blinking_image) {
                path = config.blinking_image;
            } else {
                path = config?.idle_image || DEFAULT_IMAGES.idle;
            }
        }

        // Add file:// protocol for local paths if needed
        if (path && !path.startsWith('http') && !path.startsWith('file://') && (path.includes(':') || path.startsWith('/'))) {
            return `file://${path}`;
        }
        return path;
    };

    const currentImage = getSrc();
    const scale = config?.scale || 1.0;
    const flippedTransform = config?.is_flipped ? 'scaleX(-1)' : '';

    return (
        <div className="avatar-container flex justify-center items-center" style={{ transform: `scale(${scale}) ${flippedTransform}`, transformOrigin: 'center center' }}>
            {/* Using key to force re-render if src changes might cause flicker, but standard img src update should be fine. */}
            <img
                src={currentImage}
                alt="Avatar"
                className="avatar-image max-w-none transform transition-opacity duration-75"
                style={{ height: 'auto', display: 'block' }}
                onError={(e) => {
                    const target = e.currentTarget;
                    //console.error("Avatar Load Error:", target.src);
                    if (target.src !== DEFAULT_IMAGES.idle && !target.src.includes("idle.png")) {
                        // Fallback attempt to default idle
                        // target.src = DEFAULT_IMAGES.idle; 
                    }
                }}
            />
        </div>
    );
};
