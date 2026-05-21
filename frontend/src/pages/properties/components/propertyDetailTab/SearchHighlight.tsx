interface SearchHighlightProps {
  text: string;
  query?: string;
}

export default function SearchHighlight({ text, query }: SearchHighlightProps) {
  if (!query || !text) return <>{text}</>;

  const normalizedQuery = query.toLowerCase().trim();
  if (!normalizedQuery) return <>{text}</>;

  const idx = text.toLowerCase().indexOf(normalizedQuery);
  if (idx === -1) return <>{text}</>;

  return (
    <>
      {text.slice(0, idx)}
      <mark className="bg-amber-200/70 text-inherit rounded-sm px-0.5">
        {text.slice(idx, idx + normalizedQuery.length)}
      </mark>
      {text.slice(idx + normalizedQuery.length)}
    </>
  );
}