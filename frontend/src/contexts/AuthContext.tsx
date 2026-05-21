import { User } from "@/modules/auth";
import { createContext, Dispatch, SetStateAction } from "react";

interface AuthContextType {
  loading: boolean;
  user: User | null;
  // setUser: Dispatch<SetStateAction<User | null>>;
  setUser: Dispatch<SetStateAction<User |null>>;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);
