// App-wide settings.
export const config = {
  // Where "Claim your listing", "Get Featured", "Own a local business?" and
  // event submissions go.
  contactEmail: 'admin@taolproject.com',
};

export function mailto(subject) {
  return `mailto:${config.contactEmail}?subject=${encodeURIComponent(subject)}`;
}
