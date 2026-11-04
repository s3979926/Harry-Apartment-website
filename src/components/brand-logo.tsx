import Image from 'next/image';

export function BrandLogo({ light = false, className }: { light?: boolean; className?: string }) {
  return <Image className={className} src={light ? '/haristen-logo-light-transparent.png' : '/haristen-logo-transparent.png'} alt="Haristen Living" width={209} height={131} priority={!light}/>;
}
