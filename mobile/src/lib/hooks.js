import { useEffect, useState } from 'react';
import { collection, doc, limit, onSnapshot, orderBy, query, where } from 'firebase/firestore';
import { db } from './firebase';
import { sortByCreatedDesc } from './format';
import { useAuth } from '../context/AuthContext';

/** Live list of the signed-in user's documents in a collection (sorted newest first, no composite index needed). */
export function useMyDocs(collectionName) {
  const { user } = useAuth();
  const [state, setState] = useState({ data: [], loading: true });
  useEffect(() => {
    if (!user) return;
    const q = query(collection(db, collectionName), where('userId', '==', user.uid));
    return onSnapshot(
      q,
      (snap) => setState({ data: sortByCreatedDesc(snap.docs.map((d) => ({ id: d.id, ...d.data() }))), loading: false }),
      () => setState((s) => ({ ...s, loading: false })),
    );
  }, [user, collectionName]);
  return state;
}

/** Live list of a whole collection, newest first (admin only, enforced by rules). */
export function useAllDocs(collectionName, max = 200) {
  const [state, setState] = useState({ data: [], loading: true });
  useEffect(() => {
    const q = query(collection(db, collectionName), orderBy('createdAt', 'desc'), limit(max));
    return onSnapshot(
      q,
      (snap) => setState({ data: snap.docs.map((d) => ({ id: d.id, ...d.data() })), loading: false }),
      () => setState((s) => ({ ...s, loading: false })),
    );
  }, [collectionName, max]);
  return state;
}

export function useDocument(path, id) {
  const [state, setState] = useState({ data: null, loading: true });
  useEffect(() => {
    if (!id) return;
    return onSnapshot(
      doc(db, path, id),
      (snap) => setState({ data: snap.exists() ? { id: snap.id, ...snap.data() } : null, loading: false }),
      () => setState({ data: null, loading: false }),
    );
  }, [path, id]);
  return state;
}
