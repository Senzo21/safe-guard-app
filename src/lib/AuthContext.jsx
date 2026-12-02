import { createContext, useContext, useEffect, useState } from "react";
import { getIdTokenResult, onIdTokenChanged, signOut } from "firebase/auth";
import { auth } from "@/api/firebase";

const AuthContext = createContext();

const toSafeGuardUser = (firebaseUser, claims = {}) => firebaseUser && ({
  id: firebaseUser.uid,
  full_name: firebaseUser.displayName || firebaseUser.email?.split("@")[0] || "SafeGuard user",
  email: firebaseUser.email,
  role: claims.admin === true ? "admin" : "user",
  isAdmin: claims.admin === true,
  emailVerified: firebaseUser.emailVerified,
});

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isLoadingAuth, setIsLoadingAuth] = useState(true);

  useEffect(() => {
    let active = true;
    const unsubscribe = onIdTokenChanged(auth, async (firebaseUser) => {
      try {
        const token = firebaseUser ? await getIdTokenResult(firebaseUser) : null;
        if (!active) return;
        setUser(toSafeGuardUser(firebaseUser, token?.claims));
        setIsLoadingAuth(false);
      } catch {
        if (!active) return;
        setUser(toSafeGuardUser(firebaseUser));
        setIsLoadingAuth(false);
      }
    }, () => {
      if (!active) return;
      setUser(null);
      setIsLoadingAuth(false);
    });

    return () => { active = false; unsubscribe(); };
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
