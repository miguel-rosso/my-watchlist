import type { Strings } from '@/i18n/strings';
import type { DecoratedInstrument } from '@/models/domain/instrument';

import { SearchRow } from './search-row';

// Renders a list of SearchRow from `rows`. Shared by the search-results and top-movers
// branches in SearchView — both produced identical SearchRow props per row.
export function SearchResultsList({
  rows,
  locale,
  isWatched,
  onOpen,
  onPeek,
  onToggle,
  t,
}: {
  rows: DecoratedInstrument[];
  locale: string;
  isWatched: (id: string) => boolean;
  onOpen: (id: string) => void;
  onPeek: (id: string) => void;
  onToggle: (id: string) => void;
  t: Strings;
}) {
  return (
    <>
      {rows.map((row) => (
        <SearchRow
          key={row.id}
          item={row}
          locale={locale}
          added={isWatched(row.id)}
          onOpen={() => onOpen(row.id)}
          onPeek={() => onPeek(row.id)}
          onToggle={() => onToggle(row.id)}
          t={t}
        />
      ))}
    </>
  );
}
