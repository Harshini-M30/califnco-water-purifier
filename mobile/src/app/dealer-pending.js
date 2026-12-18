import { View } from 'react-native';
import { Redirect } from 'expo-router';
import { useAuth } from '../context/AuthContext';
import { AppText, Button, Card, EmptyState, Screen } from '../components/ui';

// Shown until an admin approves the dealer; the live profile listener redirects automatically on approval.
export default function DealerPending() {
  const { user, profile, logout } = useAuth();
  if (!user) return <Redirect href="/login" />;
  if (profile?.dealerStatus === 'approved') return <Redirect href="/shop" />;
  const rejected = profile?.dealerStatus === 'rejected';

  return (
    <Screen style={{ padding: 24, justifyContent: 'center' }}>
      <EmptyState
        icon={rejected ? 'close-circle-outline' : 'hourglass-outline'}
        title={rejected ? 'Application not approved' : 'Approval pending'}
        subtitle={
          rejected
            ? profile?.rejectionReason || 'Please contact Califnco support for details.'
            : `Hi ${profile?.name?.split(' ')[0] || ''}, your dealer account for ${profile?.businessName || 'your business'} is under review. This screen will update automatically once approved.`
        }
      />
      <Card style={{ marginBottom: 16 }}>
        <AppText variant="label">What you get as a dealer</AppText>
        <AppText muted style={{ marginTop: 6 }}>• Wholesale pricing on 50+ products{'\n'}• Bulk ordering with free delivery{'\n'}• Dedicated order history</AppText>
      </Card>
      <View>
        <Button title="Sign out" variant="outline" onPress={logout} />
      </View>
    </Screen>
  );
}
