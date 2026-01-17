import React, { createContext, useContext } from 'react';

interface LayoutContextType {
    scale: number;
}

const LayoutContext = createContext<LayoutContextType>({ scale: 1 });

export const useLayoutContext = () => useContext(LayoutContext);

export const LayoutProvider: React.FC<{ scale: number; children: React.ReactNode }> = ({ scale, children }) => {
    return (
        <LayoutContext.Provider value={{ scale }}>
            {children}
        </LayoutContext.Provider>
    );
};
