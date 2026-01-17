import React, { useRef } from 'react';
import Draggable, { DraggableEventHandler } from 'react-draggable';
import { useLayoutContext } from '../contexts/LayoutContext';

interface DraggableWrapperProps {
    children: React.ReactNode;
    defaultPosition: { x: number; y: number };
    onStop?: (x: number, y: number) => void;
    className?: string;
    enable?: boolean;
    style?: React.CSSProperties;
}

export const DraggableWrapper: React.FC<DraggableWrapperProps> = ({
    children,
    defaultPosition,
    onStop,
    className = "",
    enable = true,
    style
}) => {
    const nodeRef = useRef(null);
    const { scale } = useLayoutContext(); // Get the current stage scale

    const handleStop: DraggableEventHandler = (_e, data) => {
        if (onStop) {
            onStop(data.x, data.y);
        }
    };

    if (!enable) {
        return (
            <div
                className={`absolute ${className}`}
                style={{ left: defaultPosition.x, top: defaultPosition.y, ...style }}
            >
                {children}
            </div>
        );
    }

    return (
        <Draggable
            nodeRef={nodeRef}
            defaultPosition={defaultPosition}
            onStop={handleStop}
            bounds="parent"
            scale={scale} // CRITICAL: Adjust drag deltas based on CSS transform scale
        >
            <div
                ref={nodeRef}
                className={`absolute cursor-move ${className} hover:ring-2 hover:ring-blue-500 hover:ring-opacity-50 rounded`}
                style={{ zIndex: 10, ...style }}
            >
                {children}
            </div>
        </Draggable>
    );
};
