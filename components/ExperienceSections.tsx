'use client';

import { useMemo, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import ExperienceCard from './ExperienceCard';
import { LANTERNS } from '../src/tree/sections';

interface ExperienceItem {
  id: string;
  name: string;
  authors?: string[];
  company: string;
  dates: string;
  venue?: string;
  tag?: string;
  description?: string;
  link?: string;
  image?: string;
}

interface ExperienceSection {
  category: string;
  items: ExperienceItem[];
}

interface ExperienceSectionsProps {
  sections: ExperienceSection[];
}

type ResearchBuckets = {
  published: ExperienceItem[];
  ongoing: ExperienceItem[];
  past: ExperienceItem[];
};

/** Same heading as the matching lantern's panel in the tree view. */
function getSectionLabel(category: string) {
  const lantern = LANTERNS.find((l) => l.category === category);
  if (lantern) return lantern.title;
  return category.toLowerCase().replace(/(^|\s)\S/g, (letter) => letter.toUpperCase());
}

function splitResearchItems(items: ExperienceItem[]): ResearchBuckets {
  return items.reduce<ResearchBuckets>(
    (acc, item) => {
      const tag = item.tag?.toLowerCase() ?? '';

      if (tag.includes('published')) {
        acc.published.push(item);
      } else if (tag.includes('ongoing')) {
        acc.ongoing.push(item);
      } else {
        acc.past.push(item);
      }

      return acc;
    },
    { published: [], ongoing: [], past: [] },
  );
}

function SectionCard({
  title,
  items,
}: {
  title: string;
  items: ExperienceItem[];
}) {
  if (!items.length) {
    return null;
  }

  return (
    <section className="">
      <div className="flex items-end justify-between gap-4">
        <h3 className="font-heading text-base text-[color:var(--accent-deep)]">{title}</h3>
      </div>

      <div className="divide-y divide-[color:var(--border)]">
        {items.map((item) => (
          <ExperienceCard key={item.id} {...item} />
        ))}
      </div>
    </section>
  );
}

export default function ExperienceSections({ sections }: ExperienceSectionsProps) {
  const [expandedSections, setExpandedSections] = useState<Set<string>>(
    () => new Set(sections.map((section) => section.category)),
  );

  const toggleSection = (category: string) => {
    setExpandedSections((current) => {
      const next = new Set(current);
      if (next.has(category)) {
        next.delete(category);
      } else {
        next.add(category);
      }
      return next;
    });
  };

  const researchBuckets = useMemo(() => {
    const researchSection = sections.find((section) => section.category === 'RESEARCH');
    return researchSection ? splitResearchItems(researchSection.items) : null;
  }, [sections]);

  return (
    <div className="w-full space-y-6 pt-8">
      {sections.map((section) => {
        const isOpen = expandedSections.has(section.category);
        const isResearch = section.category === 'RESEARCH' && researchBuckets;
        const sectionLabel = getSectionLabel(section.category);

        return (
          <section
            key={section.category}
            className="py-5"
          >
            <button
              type="button"
              onClick={() => toggleSection(section.category)}
              className="flex w-full items-start justify-between gap-4 text-left"
              aria-expanded={isOpen}
              aria-label={isOpen ? `Collapse ${sectionLabel}` : `Expand ${sectionLabel}`}
            >
              <div className="">
                <h2 className="font-heading text-2xl text-[color:var(--accent-deep)] sm:text-2xl">
                  {sectionLabel}
                </h2>
              </div>

              <ChevronDown
                className={[
                  'mt-1 h-5 w-5 shrink-0 text-[color:var(--muted)] transition-transform duration-300',
                  isOpen ? 'rotate-0' : '-rotate-90',
                ].join(' ')}
              />
            </button>

            {isOpen ? (
              <div className="mt-6 space-y-5">
                {isResearch ? (
                  <>
                    <SectionCard title='Published' items={researchBuckets.published} />
                    <SectionCard title='Ongoing' items={researchBuckets.ongoing} />
                    <SectionCard title="Past" items={researchBuckets.past} />
                  </>
                ) : (
                  <div className="divide-y divide-[color:var(--border)]">
                    {section.items.map((item) => (
                      <ExperienceCard key={item.id} {...item} />
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <p className="mt-4 text-sm text-[color:var(--muted)]">Click to expand this section.</p>
            )}
          </section>
        );
      })}
    </div>
  );
}
