// Entry router: first-time visitors see the welcome slides, everyone else goes to their own area.
import { useEffect, useState } from 'react';
import { Redirect } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from '../context/AuthContext';
import { Loader } from '../components/ui';
import { WELCOME_KEY } from '../constants/theme';

export default function Index() {
  const { user, profile, loading } = useAuth();
  const [seenWelcome, setSeenWelcome] = useState(null);
  useEffect(() => {
    AsyncStorage.getItem(WELCOME_KEY).then((v) => setSeenWelcome(!!v), () => setSeenWelcome(true));
  }, []);

  if (loading || seenWelcome === null) return <Loader />;
  if (!user) return <Redirect href={seenWelcome ? '/login' : '/welcome'} />;
  if (!profile) return <Loader label="Setting up your account…" />;
  if (profile.role === 'admin') return <Redirect href="/admin" />;
  if (profile.role === 'dealer' && profile.dealerStatus !== 'approved') return <Redirect href="/dealer-pending" />;
  return <Redirect href="/shop" />;
}
