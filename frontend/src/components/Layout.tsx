import React, { useRef, useState, useEffect } from 'react';
import { Sidebar } from './Sidebar';
import { LayoutProvider } from '../contexts/LayoutContext';

interface LayoutProps {
    children: React.ReactNode;
    rightPanel: React.ReactNode;
    activeTab: 'home' | 'settings'; // Removed 'log' as it moved to right panel
    onTabChange: (tab: 'home' | 'settings') => void;
    isConnected: boolean;
}

export const Layout: React.FC<LayoutProps> = ({ children, rightPanel, activeTab, onTabChange, isConnected }) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const [scale, setScale] = useState(1);

    useEffect(() => {
        const updateScale = () => {
            if (!containerRef.current) return;
            const { clientWidth, clientHeight } = containerRef.current;

            // Target: 1920x1080
            // Calculate scale to fit within the container while maintaining aspect ratio
            // Add a small padding-like efficient (0.95) if desired, or 1.0 for full fit
            const scaleX = clientWidth / 1920;
            const scaleY = clientHeight / 1080;
            const newScale = Math.min(scaleX, scaleY);

            setScale(newScale);
        };

        // Initial calculation
        updateScale();

        const observer = new ResizeObserver(updateScale);
        if (containerRef.current) {
            observer.observe(containerRef.current);
        }

        return () => observer.disconnect();
    }, []);

    return (
        <div className="flex flex-row h-screen w-screen bg-slate-950 text-white overflow-hidden">
            {/* Left Column: Navigation */}
            <Sidebar activeTab={activeTab as any} onTabChange={onTabChange as any} isConnected={isConnected} />

            {/* Center Column: Stage Container (Flexible size) */}
            <main className="flex-1 bg-[#1a1a1a] relative overflow-hidden" ref={containerRef}>
                {/* 
                  Fixed Resolution Stage (1920x1080)
                  Scaled down using CSS transform & Absolute Centering
                */}
                <div
                    className="absolute shadow-2xl border border-slate-800 overflow-hidden"
                    style={{
                        width: 1920,
                        height: 1080,
                        left: '50%',
                        top: '50%',
                        backgroundColor: 'black',
                        transform: `translate(-50%, -50%) scale(${scale})`,
                        transformOrigin: 'center center',
                    }}
                >
                    <LayoutProvider scale={scale}>
                        {children}
                    </LayoutProvider>
                </div>
            </main>

            {/* Right Column: Control Panel & Logs */}
            <aside className="w-80 h-full border-l border-slate-800 bg-slate-900 shadow-xl z-10 flex-shrink-0">
                {rightPanel}
            </aside>
        </div>
    );
};
