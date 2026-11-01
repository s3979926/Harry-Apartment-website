import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getProperties, getPropertyAmenities, getPropertyImages, getPropertySpecifications } from '@/services/properties';
import { PropertyCard } from '@/components/cards';

export default async function Detail({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const properties = await getProperties();
  const p = properties.find(property => property.slug === slug);
  if (!p) notFound();
  const [selectedAmenities, images, details] = await Promise.all([getPropertyAmenities(p.id), getPropertyImages(p.id), getPropertySpecifications(p.id)]);
  const amenities = [...new Map([...selectedAmenities, 'Kitchen', 'Hair dryer'].map(name => [name.toLowerCase(), name])).values()].sort();
  const specs = [p.bedrooms !== null ? `${p.bedrooms} bedrooms` : null, p.bathrooms !== null ? `${p.bathrooms} bathrooms` : null].filter(Boolean);
  const additional = ([['beds', 'Beds'], ['max_guests', 'Guests'], ['size_sqm', 'Size (m²)'], ['floor_number', 'Floor'], ['living_rooms', 'Living rooms'], ['kitchens', 'Kitchens'], ['balconies', 'Balconies']] as const).filter(([name]) => details[name] != null);
  return <main><section className="wrap section"><Link className="text-link" href="/properties">← All properties</Link>
    <div style={{ marginTop: 35 }}>{p.location && <p className="eyebrow">{p.location}</p>}<h1>{p.name}</h1>{specs.length > 0 && <p>{specs.join(' · ')}</p>}</div>
    <img className="detail-image" src={p.image} alt={images.length ? `${p.name} interior` : 'Demonstration apartment interior'}/>{!images.length && <p style={{ fontSize: 12 }}>Demonstration image, not a photograph of this property.</p>}
    {images.length > 1 && <div className="property-grid">{images.filter(image => image !== p.image).map(image => <img key={image} src={image} alt={`${p.name} interior`} style={{ width: '100%' }}/>)}</div>}
    <div className="content-grid" style={{ marginTop: 55 }}><div>
      {p.description && <><h2>A place to settle in</h2><p>{p.description}</p></>}
      {p.features.length > 0 && <><h3>Property highlights</h3><ul>{p.features.map(feature => <li key={feature}>{feature}</li>)}</ul></>}
      {additional.length > 0 && <><h3>Property details</h3><ul>{additional.map(([name, label]) => <li key={name}>{label}: {details[name]}</li>)}</ul></>}
      {amenities.length > 0 && <><h3>Amenities</h3><ul>{amenities.map(name => <li key={name}>{name}</li>)}</ul></>}
      {p.location && <><h3 style={{ marginTop: 45 }}>Location</h3><p>{p.location}</p><div className="notice">Map integration will be available in a future update.</div></>}
    </div><aside className="panel"><h3>Interested in this stay?</h3><p>Get in touch to ask about {p.name} and your travel plans.</p><Link className="button" href={`/contact?property=${encodeURIComponent(p.name)}`}>Enquire about this property →</Link><p className="notice" style={{ marginTop: 20 }}>Availability is not live. Please enquire for details.</p></aside></div>
    <div style={{ marginTop: 100 }}><h2>You May Also Like</h2><div className="property-grid">{properties.filter(other => other.id !== p.id).slice(0, 3).map(other => <PropertyCard key={other.id} property={other}/>)}</div></div>
  </section></main>;
}
