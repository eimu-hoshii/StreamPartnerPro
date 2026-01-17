// Deprecated: user src/contexts/SocketContext.tsx instead
// Keeping this file as a redirect to the context for backward compatibility 
// or if we want to change imports everywhere.

import { useSocket as useSocketContext } from '../contexts/SocketContext';

export const useSocket = useSocketContext;
