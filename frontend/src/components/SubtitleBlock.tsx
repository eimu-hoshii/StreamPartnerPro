import React, { useEffect, useState } from 'react';
import { useSocket } from '../hooks/useSocket';

interface SubtitleProps {
    type: 'user' | 'ai';
}

export const SubtitleBlock: React.FC<SubtitleProps> = ({ type }) => {
    const { socket } = useSocket();
    const [text, setText] = useState("");
    const [translation, setTranslation] = useState("");


    useEffect(() => {
        if (!socket) return;

        const handleUpdate = (data: any) => {
            if (data.type === type) {
                setText(data.text);
                setTranslation(data.translation);


                // 一定時間後に消える処理などを入れても良い
                // SetTimeout...
            }
        };

        const eventName = type === 'user' ? 'transcript_update' : 'ai_response';
        socket.on(eventName, handleUpdate);

        return () => {
            socket.off(eventName);
        };
    }, [socket, type]);

    // 編集モードやデバッグ用に常時表示したい場合はここを調整
    // if (!isVisible && !text) return null; 

    return (
        <div className={`subtitle-block ${type} min-w-[300px] min-h-[100px] p-4 rounded border border-transparent hover:border-slate-500/30 transition-colors`}>
            <div className={`main-text text-2xl font-bold drop-shadow-md ${!text && 'text-slate-600 italic'}`}>
                {text || (type === 'user' ? "Waiting for speech..." : "AI Response area")}
            </div>
            {(translation || !text) && (
                <div className={`sub-text text-lg text-slate-300 ${!text && 'text-slate-700'}`}>
                    {translation || (type === 'user' ? "Translation here..." : "Translation here...")}
                </div>
            )}
        </div>
    );
};
