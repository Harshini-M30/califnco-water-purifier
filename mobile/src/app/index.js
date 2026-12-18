// Entry router: sends each role to its own area.
import { Redirect } from 'expo-router';
import { useAuth } from '../context/AuthContext';
import { Loader } from '../components/ui';

export default function Index() {
  const { user, profile, loading } = useAuth();
  if (loading) return <Loader />;
  if (!user) return <Redirect href="/login" />;
  if (!profile) return <Loader />;
  if (profile.role === 'admin') return <Redirect href="/admin" />;
  if (profile.role === 'dealer' && profile.dealerStatus !== 'approved') return <Redirect href="/dealer-pending" />;
  return <Redirect href="/shop" />;
}
