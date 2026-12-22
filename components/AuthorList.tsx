import { Fragment } from 'react';
import about from '../data/about.json';

const OWN_NAMES = [about.name, about.altName];

/** Comma-separated paper authors, with the site owner's name in bold. */
export default function AuthorList({ authors, className }: { authors?: string[]; className?: string }) {
  if (!authors?.length) return null;
  return (
    <p className={className}>
      {authors.map((author, i) => (
        <Fragment key={author}>
          {i > 0 ? ', ' : null}
          {OWN_NAMES.includes(author) ? <strong className="font-bold">{author}</strong> : author}
        </Fragment>
      ))}
    </p>
  );
}
