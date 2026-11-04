import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getProperties, getPropertyAmenities, getPropertyImages, getPropertySpecifications, getCustomPropertyAmenities } from '@/services/properties';
import { PropertyCard } from '@/components/cards';
import { amenityGroups } from '@/lib/amenities';
import { PhotoGallery } from './photo-gallery';
import { ContactLinks } from '@/components/contact-links';
import { PropertyCheckIn, PropertyRules } from '@/components/property-policies';
import styles from './property-detail.module.css';

export default async function Detail({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const properties = await getProperties();
  const p = properties.find(property => property.slug === slug);
  if (!p) notFound();
  const [selectedAmenities, images, details, customAmenities] = await Promise.all([getPropertyAmenities(p.id), getPropertyImages(p.id), getPropertySpecifications(p.id), getCustomPropertyAmenities(p.id)]);
  const amenities = [...new Map([...selectedAmenities, 'Kitchen', 'Hair dryer'].map(name => [name.toLowerCase(), name])).values()].sort();
  const categories: Record<string, string[]> = { Essentials: [], Entertainment: [], 'Building Facilities': [], 'Property Features': [] };
  for (const amenity of amenities) {
    const group = Object.entries(amenityGroups).find(([, names]) => names.some(name => name.toLowerCase() === amenity.toLowerCase()))?.[0];
    const target = group === 'Entertainment' ? 'Entertainment' : group === 'Building facilities' ? 'Building Facilities' : group === 'Property features' ? 'Property Features' : 'Essentials';
    categories[target].push(amenity);
  }
  for (const item of customAmenities) {
    const target = item.category === 'Building facilities' ? 'Building Facilities' : item.category === 'Property features' ? 'Property Features' : item.category;
    if (!Object.values(categories).some(names => names.some(name => name.toLowerCase() === item.name.toLowerCase()))) categories[target].push(item.name);
  }
  const gallery = images.length ? (images.includes(p.image) ? [p.image, ...images.filter(image => image !== p.image)] : images) : [p.image];
  const specs = [p.bedrooms !== null ? `${p.bedrooms} bedrooms` : null, p.bathrooms !== null ? `${p.bathrooms} bathrooms` : null].filter(Boolean);
  const additional = ([['beds', 'Beds'], ['max_guests', 'Guests'], ['size_sqm', 'Size (m²)'], ['floor_number', 'Floor'], ['living_rooms', 'Living rooms'], ['kitchens', 'Kitchens'], ['balconies', 'Balconies']] as const).filter(([name]) => details[name] != null);
  return <main><section className="wrap section"><Link className="text-link" href="/properties">← All properties</Link>
    <div className={styles.layout}><div className={styles.main}><div className={styles.intro}>{p.location && <p className="eyebrow">{p.location}</p>}<h1>{p.name}</h1>{specs.length > 0 && <p>{specs.join(' · ')}</p>}</div>
    <PhotoGallery images={gallery} name={p.name} demo={!images.length}/>
    <div className={styles.copy}>
      {p.description && <><h2>A place to settle in</h2><p>{p.description}</p></>}
      {p.features.some(feature => feature.trim()) && <><h3>Property highlights</h3><ul>{p.features.filter(feature => feature.trim()).map((feature, index) => <li key={index}>{feature}</li>)}</ul></>}
      {additional.length > 0 && <><h3>Property details</h3><ul className={styles.specGrid}>{additional.map(([name, label]) => <li key={name}>{label}: {details[name]}</li>)}</ul></>}
      {p.location && <div className={styles.location}><h3>Location</h3><p>{p.location}</p><div className="notice">Map integration will be available in a future update.</div></div>}
    </div><PropertyRules/></div><aside className={styles.side}><section className={styles.amenities}><h2>Amenities</h2><div className={styles.amenityGrid}>{Object.entries(categories).filter(([, names]) => names.length > 0).map(([category, names]) => <section className={styles.amenityCard} key={category}><h3>{category}</h3><ul>{names.map(name => <li key={name}><span className={styles.check} aria-hidden="true">✓</span>{name}</li>)}</ul></section>)}</div></section><PropertyCheckIn property={p.name}/><div className={`panel ${styles.enquiry}`}><h3>Interested in this stay?</h3><p>Have questions about this apartment or want to check availability? Contact us directly.</p><ContactLinks property={p.name}/><p className="notice" style={{ marginTop: 20 }}>Availability is not live yet. Please contact us to confirm your dates.</p></div></aside></div>
    <div style={{ marginTop: 100 }}><h2>You May Also Like</h2><div className="property-grid">{properties.filter(other => other.id !== p.id).slice(0, 3).map(other => <PropertyCard key={other.id} property={other}/>)}</div></div>
  </section></main>;
}
