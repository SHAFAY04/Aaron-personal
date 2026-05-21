import { createContext, useState } from "react";

type responseTypes = "text" | "audio";
type responseLanguage = "en" | "es" | "fr" | "de" | "it" | "pt" | "ru" | "ja" | "zh" | "ar";

interface ChatContextType {
    responseType: responseTypes;
    responseLanguage: responseLanguage;
    handleResponseTypeChange: (type: responseTypes) => void;
    handleResponseLanguageChange: (language: responseLanguage) => void;
}

export const ChatContext = createContext<ChatContextType>({
    responseType: "text",
    responseLanguage: "en",
    handleResponseTypeChange: () => { },
    handleResponseLanguageChange: () => { }
});

export default function ChatProvider({ children }: { children: React.ReactNode }) {
    const [responseType, setResponseType] = useState<responseTypes>("text");
    const [responseLanguage, setResponseLanguage] = useState<responseLanguage>("en");

    const handleResponseTypeChange = (type: responseTypes) => {
        setResponseType(type);
    };

    const handleResponseLanguageChange = (language: responseLanguage) => {
        setResponseLanguage(language);
    };

    const store = {
        responseType,
        responseLanguage,
        handleResponseTypeChange,
        handleResponseLanguageChange
    };

    return (
        <ChatContext value={store}>
            {children}
        </ChatContext>
    );
}
