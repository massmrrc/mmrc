export function formatNamePrivacy(firstName: string | null, lastName: string | null, email: string): string {
  if (!firstName || !lastName) {
    const emailName = email.split('@')[0];
    return emailName.charAt(0).toUpperCase() + emailName.slice(1);
  }

  const lastInitial = lastName.charAt(0).toUpperCase();
  return `${firstName} ${lastInitial}.`;
}
