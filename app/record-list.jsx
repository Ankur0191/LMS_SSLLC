"use client";
import { useMemo, useState } from "react";
import { Search, X, FolderOpen } from "lucide-react";

export default function RecordList({
  heading,
  items,
  placeholder,
  empty,
  layout = "list",
}) {
  const [query, setQuery] = useState("");
  const filtered = useMemo(() => {
    const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return items.filter((item) => {
      const haystack = item.search.toLowerCase();
      return terms.every((term) => haystack.includes(term));
    });
  }, [items, query]);
  return (
    <section className="record-list" aria-label={heading}>
      <div className="record-list-header">
        <div className="section-heading">
          <h2>{heading}</h2>
          <span className="record-count" aria-live="polite">
            {query.trim()
              ? filtered.length + " / " + items.length
              : items.length}
          </span>
        </div>
        {items.length > 0 && (
          <div className="record-search">
            <Search size={18} aria-hidden="true" />
            <input
              type="search"
              aria-label={placeholder}
              placeholder={placeholder}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            {query && (
              <button
                className="icon-button"
                type="button"
                aria-label="Clear search"
                onClick={() => setQuery("")}
              >
                <X size={16} />
              </button>
            )}
          </div>
        )}
      </div>
      {filtered.length ? (
        <div
          className={layout === "grid" ? "grid records-grid" : "records-stack"}
        >
          {filtered.map((item) => (
            <div className="record-item" key={item.id}>
              {item.content}
            </div>
          ))}
        </div>
      ) : (
        <div className="record-empty">
          <FolderOpen size={25} aria-hidden="true" />
          {query.trim() ? "No matching results. Try another search." : empty}
        </div>
      )}
    </section>
  );
}
