// App-wide settings. Change these before launch.
export const config = {
  // Where "Submit your event" and "Post a deal" requests go.
  // TODO before launch: replace with a real inbox you check.
  contactEmail: 'hello@example.com',
};

export function mailto(subject) {
  return `mailto:${config.contactEmail}?subject=${encodeURIComponent(subject)}`;
}
