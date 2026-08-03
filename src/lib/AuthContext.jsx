import { createContext, useContext, useEffect, useState } from "react";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { auth } from "@/api/firebase";

const AuthContext = createContext();

const toSafeGuardUser = (firebaseUser) => firebaseUser && ({
  id: firebaseUser.uid,
  full_name: firebaseUser.displayName || firebaseUser.email?.split("@")[0] || "SafeGuard user",
  email: firebaseUser.email,
  role: "user",
  emailVerified: firebaseUser.emailVerified,
});

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isLoadingAuth, setIsLoadingAuth] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(toSafeGuardUser(firebaseUser));
      setIsLoadingAuth(false);
    }, () => {
      setUser(null);
      setIsLoadingAuth(false);
    });

    return unsubscribe;
  }, []);

  const logout = async () => {
    await signOut(auth);
  };

  return (
    <AuthContext.Provider value={{
      user,
      isAuthenticated: Boolean(user),
      isLoadingAuth,
      isLoadingPublicSettings: false,
      authError: null,
      appPublicSettings: { public_settings: { app_name: "SafeGuard", mode: "firebase" } },
      authChecked: !isLoadingAuth,
      logout,
      navigateToLogin: () => {},
      checkUserAuth: () => {},
      checkAppState: () => {},
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within an AuthProvider");
  return context;
};
