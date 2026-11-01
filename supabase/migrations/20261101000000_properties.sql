-- Public demonstration listings. Administrative writes are intentionally not exposed.
create table public.properties (
  id text primary key,
  slug text not null unique,
  name text not null,
  location text not null,
  bedrooms integer not null check (bedrooms >= 0),
  bathrooms integer not null check (bathrooms >= 0),
  description text not null,
  features text[] not null default '{}',
  image text not null,
  featured boolean not null default false,
  status text not null default 'draft' check (status in ('draft', 'published'))
);
alter table public.properties enable row level security;
grant select on public.properties to anon, authenticated;
create policy "Public can read published properties" on public.properties for select to anon, authenticated using (status = 'published');

insert into public.properties (id,slug,name,location,bedrooms,bathrooms,description,features,image,featured,status) values
('1','grand-imperial-mansion','Grand Imperial Mansion','District 1, Ho Chi Minh City',4,3,'A spacious city stay with room to gather, unwind, and feel at home.',array['4 king beds','2 living rooms','2 kitchens','2 balconies','Washing machine and dryer'],'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1400&q=80',true,'published'),
('2','grand-legacy','Grand Legacy','Ho Chi Minh City',3,2,'A welcoming apartment with generous space for time together.',array['Large balcony','Separate laundry area'],'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1400&q=80',true,'published'),
('3','sunrise-riverside','Sunrise Riverside','Ho Chi Minh City',3,2,'A relaxed retreat with views across the river and city.',array['River and city views','Washing machine and dryer'],'https://images.unsplash.com/photo-1600566753086-00f18fb6b3ea?auto=format&fit=crop&w=1400&q=80',true,'published'),
('4','vincom-dong-khoi-apartment','Vincom Dong Khoi Apartment','District 1, Ho Chi Minh City',3,2,'A central city apartment with a large living area and balcony.',array['Large living area','Balcony','Washing machine and dryer'],'https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&w=1400&q=80',false,'published'),
('5','the-tresor-apartment','The Tresor Apartment','District 4, Ho Chi Minh City',2,2,'A comfortable base for discovering the city at your own pace.',array['Balcony','Separate laundry area'],'https://images.unsplash.com/photo-1600607687644-c7171b42498f?auto=format&fit=crop&w=1400&q=80',false,'published');
