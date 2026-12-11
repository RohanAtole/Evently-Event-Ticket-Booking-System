export const CATEGORY_OPTIONS = [
  { value: 'all', label: 'All Categories' },
  { value: 'conference', label: 'Conference' },
  { value: 'concert', label: 'Concert' },
  { value: 'sports', label: 'Sports' },
  { value: 'theatre', label: 'Theatre' },
  { value: 'workshop', label: 'Workshop' },
  { value: 'festival', label: 'Festival' },
];

const FALLBACK_IMAGES = {
  conference:
    'https://lh3.googleusercontent.com/aida/ALJJyrBHucC4gmBZu2ECY4C9hVGzCJ-k6F7hELDmGxF1x9eKietE3MbvkYxRJPW0YrvvxBbpeAizRvIyjYd8EMUXhOugS_BwUwLw_frvIxn6mTcw-qZQw5xZxfUBRQtRcsaxvX1V9TZ9nsWYKIN4pbudmFCCREIGuHKqJ3jMgOAVLyiLvYTQhkPP7gx4rp9gBVs6ZmleLKCd6eq566DSN0VJhrUZQMBsFO41XnVUW9lOwNVYD5W8-OF7BEkCxtiN',
  concert:
    'https://lh3.googleusercontent.com/aida/ALJJyrDBYLRU8lHcuZM5d1iv2DKKpDntpSO5Ei-XMV4OpTWzTptwAdTDxYc14MGgXhVvsq87IcAYC73SHXCUH-JeWpvtjcRiVVW3bHpnAO6BLBYiywpXOpTX3Nh6ttRevx719Uy93Ilmrycl0ry8yP_lAJpxrWsbD_gqECEyiaht7N3y6D7lOS1G8ZM0xz97llMg2ZMTv8uZj4T4KZW-dsmZIqm-wH_WEZJRF4tJihJQkMp-BShQWG-GgDNB_RuU8k4',
  sports:
    'https://lh3.googleusercontent.com/aida/ALJJyrDlb1zfCrrw2Ng9SIs1rl_CzIAR2Bmr7I-Z4KQfy6XcpYWkqOE4SFpxnA5A2Ju0nBakTZnh5TWyUgmaO5NfNjGCjvP5Kb55rSNM_wjMLWqwGLJt16pCQQX6lO9Ngex4fyEv3Uu99XZ9Cwaci_gQuJgsOvlHx3OakLKbf37DEegIqVQEGQDY_m2kxN4ld_UbR7mcRFO6qWyFe6FFlL22csZ27Gi_aMcoNqFFP-RNBYYqYSthejRKcZpSHZpB',
  theatre:
    'https://lh3.googleusercontent.com/aida/ALJJyrBGxIlGyOflQ0xfidY2kc4WPhCUFQU135SFtS550uArlmJeLSGujedAWJQjWWFPARnoxaMOarvOFav3jIzsws89yYcZChVizo8SpR_noJZjIc_wRcFTbO1qqKHaTYDMBfkh2E-0vCtpRariOMgbeZhtKNw1Bb_JH2L-v9yqypJVf20k-AQ6lSAsQNVdOLhkyQ52-gy5PweaaXkxwFdqJ9uIDDtYvGclMvhMWheyOaDYLxORAUYs_dQxWEYLKwi1',
  workshop:
    'https://lh3.googleusercontent.com/aida/ALJJyrAGDfs_ukSzqbPo3ly09UC5vbD58R9ABtPzAErcntGHcrFLfd4ZusfgC6DJBhP2Fze4OEGMg6_wbc-G-WaKuAr2-LG-1Xk76zXGHVzKo3bNE0KnA3wfSSqdlCUrapAyHDlztB1evVQ8Sv-PuO-_QXdLmb3IS97jpzEJ2zrkhQoMVoD6H_dJiIZI9Lj7ixakiE80fJwVmq7hLDfXqX5jDDx7MeoHp7AZtdrSyEukUUqmXBUrSus35O59W0DRheL6Mw',
  festival:
    'https://lh3.googleusercontent.com/aida/ALJJyrDJlloZXi1xAbBetBtXG81CkOFb8Y3a8pluPXMFjznknDSsiU8AmAK3znQ-hn80rImjbVXUDG3mDEgHjc-NvNQ9EWsdv1d_T-TpWQgy0uFsOKkZS_4ym_NtcTrMi7U4V35vIZGDWrZWfFnPb6qBzxCE1L1ljC6Ub8HtEMcdmDbU1_XXb5iS8-D7MBeEMqOu2TrVIBPFeGTczq2vMm5NFgffiLmMB2xRlxnLglP-lmPCVRvjHYaufw',
};

export function getEventImage(event) {
  if (event?.image_url) return event.image_url;
  const key = (event?.category || '').toLowerCase();
  return FALLBACK_IMAGES[key] || FALLBACK_IMAGES.conference;
}

export function formatEventDate(isoString) {
  if (!isoString) return '';
  const date = new Date(isoString);
  return new Intl.DateTimeFormat('en-IN', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatPrice(amount) {
  const num = Number(amount || 0);
  return `₹${num.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
}

export function isEventBookable(event) {
  if (!event) return false;
  const started = new Date(event.date_time) <= new Date();
  return !started && Number(event.seats_available) > 0;
}

export function capitalizeCategory(category) {
  if (!category) return 'Event';
  return category.charAt(0).toUpperCase() + category.slice(1);
}
