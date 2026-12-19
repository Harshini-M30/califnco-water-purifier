import { View } from 'react-native';
import { Redirect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../context/AuthContext';
import { AppText, Button, Card, EmptyState, Screen } from '../components/ui';

// Shown until an admin approves the dealer; the live profile listener redirects automatically on approval.
export default function DealerPending() {
  const { user, profile, logout } = useAuth();
  const insets = useSafeAreaInsets();
  if (!user) return <Redirect href="/login" />;
  if (profile?.dealerStatus === 'approved') return <Redirect href="/shop" />;
  const rejected = profile?.dealerStatus === 'rejected';

  return (
    <Screen style={{ paddingHorizontal: 24, paddingTop: insets.top + 24, paddingBottom: insets.bottom + 20 }}>
      <EmptyState
        icon={rejected ? 'close-circle-outline' : 'hourglass-outline'}
        title={rejected ? 'Application not approved' : 'We are reviewing your application'}
        subtitle={
          rejected
            ? profile?.rejectionReason || 'Please contact Califnco support for details.'
            : `Hi ${profile?.name?.split(' ')[0] || ''}, this screen opens your wholesale catalogue as soon as ${profile?.businessName || 'your business'} is approved.`
        }
      />
      <Card style={{ marginBottom: 16 }}>
        <AppText variant="label">What you get as a dealer</AppText>
        <AppText muted style={{ marginTop: 6 }}>Wholesale prices on 50+ products{'\n'}Free delivery on bulk orders{'\n'}Your own order history</AppText>
      </Card>
      <View>
        <Button title="Sign out" variant="outline" onPress={logout} />
      </View>
    </Screen>
  );
}
