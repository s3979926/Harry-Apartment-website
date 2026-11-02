export const contact = {
  phoneDisplay: '+84 977 934 520',
  phoneHref: 'tel:+84977934520',
  whatsapp: 'https://wa.me/84977934520',
  instagramName: '@thanhhoang.sw',
  instagramUrl: 'https://www.instagram.com/thanhhoang.sw',
  facebookName: 'Thanh Hoàng',
  facebookUrl: 'https://www.facebook.com/thanhhoang.cao.75',
  email: 'caothanhhoang00@gmail.com',
} as const;

export function whatsappUrl(property?: string) {
  const message = property
    ? `Hello Harry Apartments! I'm interested in ${property}. Could you please confirm availability for my travel dates?`
    : "Hello Harry Apartments! Could you please confirm availability for my travel dates?";
  return `${contact.whatsapp}?text=${encodeURIComponent(message)}`;
}
