export const formatINR = (n) =>
  '₹' + Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 });

export const toDate = (ts) => (ts?.toDate ? ts.toDate() : ts ? new Date(ts) : null);

export const formatDate = (ts, withTime = true) => {
  const d = toDate(ts);
  if (!d) return '';
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
  });
};

export const titleCase = (s = '') => s.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

/** Price the signed-in user pays: dealers see wholesale. Mirrors the server's pricing logic. */
export const priceFor = (product, profile) =>
  profile?.role === 'dealer' ? product.wholesalePrice : product.price;

export const minQtyFor = (product, profile) =>
  profile?.role === 'dealer' ? product.minDealerQty || 1 : 1;

export const sortByCreatedDesc = (arr) =>
  [...arr].sort((a, b) => (toDate(b.createdAt)?.getTime() || 0) - (toDate(a.createdAt)?.getTime() || 0));
