import { ExternalLink } from 'lucide-react';
import about from '../../data/about.json';
import sectionsData from '../../data/experience_detail.json';
import galleryData from '../../data/gallery.json';

interface ExperienceItem {
  id: string;
  name: string;
  company: string;
  dates: string;
  tag?: string;
  description?: string;
  link?: string;
  image?: string;
}

interface ExperienceSection {
  category: string;
  items: ExperienceItem[];
}

interface GalleryItem {
  src: string;
  caption?: string;
  category: 'headshot' | 'snapshot';
}

const sections = sectionsData as ExperienceSection[];
const gallery = galleryData as GalleryItem[];

function Entry({ item }: { item: ExperienceItem }) {
  return (
    <article className={`entry ${item.image ? 'has-image' : ''}`}>
      <p className="entry-dates">{item.dates}</p>
      <div className="entry-main">
        <h4 className="entry-name">{item.name}</h4>
        <p className="entry-company">{item.company}</p>
        {item.description ? <p className="entry-desc">{item.description}</p> : null}
        {item.link ? (
          <a className="entry-link" href={item.link} target="_blank" rel="noopener noreferrer">
            <ExternalLink size={13} strokeWidth={1.5} /> view
          </a>
        ) : null}
      </div>
      {item.image ? <img className="entry-image" src={item.image} alt={`${item.name} preview`} loading="lazy" /> : null}
    </article>
  );
}

function Group({ title, items }: { title?: string; items: ExperienceItem[] }) {
  if (!items.length) return null;
  return (
    <section className="entry-group">
      {title ? <h3 className="entry-group-title">{title}</h3> : null}
      {items.map((item) => (
        <Entry key={item.id} item={item} />
      ))}
    </section>
  );
}

export function ExperienceContent({ category }: { category: string }) {
  const section = sections.find((s) => s.category === category);
  if (!section) return <p className="entry-desc">Nothing here yet.</p>;

  if (category === 'RESEARCH') {
    const by = (tag: string) => section.items.filter((i) => (i.tag ?? '').toLowerCase().includes(tag));
    const published = by('published');
    const ongoing = by('ongoing');
    const past = section.items.filter((i) => !published.includes(i) && !ongoing.includes(i));
    return (
      <>
        <Group title="Published" items={published} />
        <Group title="Ongoing" items={ongoing} />
        <Group title="Past" items={past} />
      </>
    );
  }
  return <Group items={section.items} />;
}

const TILTS = [-2.2, 1.6, -0.8, 2.4, -1.6, 1];

function Photos({ title, items }: { title: string; items: GalleryItem[] }) {
  return (
    <section className="gallery-col">
      <h3 className="entry-group-title">{title}</h3>
      {items.length ? (
        <div className="gallery-grid">
          {items.map((g, i) => (
            <figure key={g.src} className="photo" style={{ ['--tilt' as string]: `${TILTS[i % TILTS.length]}deg` }}>
              <span className="photo-tape" aria-hidden="true" />
              <img src={g.src} alt={g.caption ?? ''} loading="lazy" />
              {g.caption ? <figcaption>{g.caption}</figcaption> : null}
            </figure>
          ))}
        </div>
      ) : (
        <p className="entry-desc">Photos coming soon.</p>
      )}
    </section>
  );
}

export function GalleryContent() {
  return (
    <div className="gallery">
      <Photos title="Headshots" items={gallery.filter((g) => g.category === 'headshot')} />
      <Photos title="Snapshots" items={gallery.filter((g) => g.category === 'snapshot')} />
    </div>
  );
}

/** Google Scholar link shown at the right end of the Research panel's title row. */
export function ScholarLink() {
  return (
    <a className="entry-link scholar-link" href={about.contact.scholar} target="_blank" rel="noopener noreferrer">
      <ExternalLink size={13} strokeWidth={1.6} /> Google Scholar
    </a>
  );
}
