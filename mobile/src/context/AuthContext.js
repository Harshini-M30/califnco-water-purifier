import { createContext, useContext, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { doc, onSnapshot, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { auth, db } from '../lib/firebase';
import { registerForPushNotifications } from '../lib/notifications';

const AuthContext = createContext(null);

const makeReferralCode = (name, uid) =>
  `${(name || 'CAL').replace(/[^a-zA-Z]/g, '').slice(0, 4).toUpperCase().padEnd(3, 'X')}${uid.slice(0, 4).toUpperCase()}`;

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let unsubProfile = () => {};
    const unsubAuth = onAuthStateChanged(auth, (u) => {
      unsubProfile();
      setUser(u);
      if (!u) {
        setProfile(null);
        setLoading(false);
        return;
      }
      // Live profile: when the admin approves a dealer, the app reacts instantly.
      unsubProfile = onSnapshot(
        doc(db, 'users', u.uid),
        (snap) => {
          setProfile(snap.exists() ? { id: snap.id, ...snap.data() } : null);
          setLoading(false);
        },
        () => setLoading(false),
      );
      registerForPushNotifications(u.uid);
    });
    return () => {
      unsubProfile();
      unsubAuth();
    };
  }, []);

  const login = (email, password) => signInWithEmailAndPassword(auth, email.trim(), password);

  /** role: 'customer' | 'dealer'. Admin accounts are created only by a trusted script. */
  const register = async ({ name, email, password, phone, role, businessName, gstin, city, state, referredBy }) => {
    const { user: u } = await createUserWithEmailAndPassword(auth, email.trim(), password);
    await updateProfile(u, { displayName: name });
    const base = {
      uid: u.uid,
      name: name.trim(),
      email: u.email,
      phone: phone.trim(),
      role,
      referralCode: makeReferralCode(name, u.uid),
      referredBy: referredBy?.trim().toUpperCase() || null,
      createdAt: serverTimestamp(),
    };
    if (role === 'dealer') {
      await setDoc(doc(db, 'users', u.uid), { ...base, dealerStatus: 'pending', businessName, city });
      await setDoc(doc(db, 'dealers', u.uid), {
        uid: u.uid,
        name: base.name,
        businessName: businessName.trim(),
        email: u.email,
        phone: base.phone,
        city: city.trim(),
        state: (state || 'Tamil Nadu').trim(),
        gstin: (gstin || '').trim().toUpperCase(),
        status: 'pending',
        isActive: false,
        createdAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'users', u.uid), base);
    }
  };

  const updateMyProfile = (fields) => updateDoc(doc(db, 'users', user.uid), fields);
  const resetPassword = (email) => sendPasswordResetEmail(auth, email.trim());
  const logout = () => signOut(auth);

  return (
    <AuthContext.Provider
      value={{ user, profile, loading, login, register, logout, resetPassword, updateMyProfile }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
