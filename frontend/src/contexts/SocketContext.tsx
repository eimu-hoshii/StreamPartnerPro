import React, { createContext, useContext, useEffect, useState } from 'react';
import io, { Socket } from 'socket.io-client';

const SERVER_URL = 'http://127.0.0.1:5001';

interface SocketContextType {
    socket: Socket | null;
    isConnected: boolean;
    log: string[];
}

const SocketContext = createContext<SocketContextType>({
    socket: null,
    isConnected: false,
    log: []
});

export const SocketProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [socket, setSocket] = useState<Socket | null>(null);
    const [isConnected, setIsConnected] = useState(false);
    const [log, setLog] = useState<string[]>([]);

    useEffect(() => {
        const socketInstance = io(SERVER_URL, {
            transports: ['websocket', 'polling'],
            reconnection: true,
            reconnectionAttempts: 10,
        });

        socketInstance.on('connect', () => {
            console.log('Socket Connected:', socketInstance.id);
            setIsConnected(true);
        });

        socketInstance.on('disconnect', () => {
            console.log('Socket Disconnected');
            setIsConnected(false);
        });

        socketInstance.on('system_log', (data: { message: string }) => {
            console.log("System Log:", data.message);
            setLog(prev => [...prev.slice(-4), data.message]);
        });

        setSocket(socketInstance);

        return () => {
            socketInstance.disconnect();
        };
    }, []);

    return (
        <SocketContext.Provider value={{ socket, isConnected, log }}>
            {children}
        </SocketContext.Provider>
    );
};

export const useSocket = () => useContext(SocketContext);
