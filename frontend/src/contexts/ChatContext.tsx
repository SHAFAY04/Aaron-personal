import { createContext, useState } from "react";

type responseTypes = "text" | "audio";
type responseLanguage = "en" | "es" | "fr" | "de" | "it" | "pt" | "ru" | "ja" | "zh" | "ar";

interface ChatContextType {
    responseType: responseTypes;
    responseLanguage: responseLanguage;
    handleResponseTypeChange: (type: responseTypes) => void;
    handleResponseLanguageChange: (language: responseLanguage) => void;
    chatResetSignal: number;
    resetChat: () => void;
}

export const ChatContext = createContext<ChatContextType>({
    responseType: "text",
    responseLanguage: "en",
    handleResponseTypeChange: () => { },
    handleResponseLanguageChange: () => { },
    chatResetSignal: 0,
    resetChat: () => { }
});

export default function ChatProvider({ children }: { children: React.ReactNode }) {
    const [responseType, setResponseType] = useState<responseTypes>("text");
    const [responseLanguage, setResponseLanguage] = useState<responseLanguage>("en");
    const [chatResetSignal, setChatResetSignal] = useState(0);

    const handleResponseTypeChange = (type: responseTypes) => {
        setResponseType(type);
    };

    const handleResponseLanguageChange = (language: responseLanguage) => {
        setResponseLanguage(language);
    };

    const resetChat = () => {
        setChatResetSignal(prev => prev + 1);
    };

    const store = {
        responseType,
        responseLanguage,
        handleResponseTypeChange,
        handleResponseLanguageChange,
        chatResetSignal,
        resetChat
    };

    return (
        <ChatContext value={store}>
            {children}
        </ChatContext>
    );
}
