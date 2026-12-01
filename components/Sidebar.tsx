"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { groupByDate, modeOf, sessionMatches, type Session } from "@/lib/sessions";
import Orb from "./Orb";
import { BookIcon, BugIcon, FileTextIcon, PlusIcon, SearchIcon, SidebarIcon, TrashIcon } from "./icons";

interface Props {
  sessions: Session[];
  activeId: string | null;
  onSelect: (id: string) => void;
  onNew: () => void;
  onDelete: (id: string) => void;
  onCollapse: () => void;
  onShowExamples: () => void;
}

export default function Sidebar({ sessions, activeId, onSelect, onNew, onDelete, onCollapse, onShowExamples }: Props) {
  const [query, setQuery] = useState("");

  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    return groupByDate(q ? sessions.filter((s) => sessionMatches(s, q)) : sessions);
  }, [sessions, query]);

  return (
    <aside className="flex h-full w-[272px] shrink-0 flex-col border-r border-line bg-ground px-3 py-4">
      <div className="mb-5 flex items-center justify-between px-1">
        <Link href="/" title="Home" className="flex items-center gap-2">
          <div className="h-[44px] w-[44px] overflow-hidden">
            <Orb />
          </div>
          <span className="font-display text-[26px] leading-none">debuggr.</span>
        </Link>
        <button onClick={onCollapse} title="Collapse sidebar" className="p-1.5 text-quiet hover:text-ink">
          <SidebarIcon width={18} height={18} />
        </button>
      </div>

      <button onClick={onNew} className="chip chip-primary chrome flex items-center justify-center gap-2 py-2.5">
        <PlusIcon width={14} height={14} /> new chat
      </button>

      <label className="chrome mt-4 flex items-center gap-2 border border-line px-3 py-2 text-quiet focus-within:border-quiet">
        <SearchIcon width={13} height={13} className="shrink-0" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="search"
          className="w-full bg-transparent text-ink placeholder:text-quiet focus:outline-none"
        />
      </label>

      <button onClick={onShowExamples} className="chrome mt-2 flex items-center gap-2 px-1 py-2 text-quiet hover:text-ink">
        <BookIcon width={14} height={14} /> examples
        {sessions.length > 0 && <span className="ml-auto text-dim">{sessions.length} chats</span>}
      </button>

      <div className="mt-3 -mr-1 flex-1 space-y-5 overflow-y-auto pr-1">
        {groups.length === 0 && (
          <p className="chrome px-1 text-[11px] leading-relaxed text-dim">
            {query ? "no chats match your search." : "your chats will show up here."}
          </p>
        )}
        {groups.map((g) => (
          <div key={g.label}>
            <div className="chrome mb-1.5 px-1 text-[11px] text-dim uppercase">{g.label}</div>
            <ul>
              {g.items.map((s) => {
                const Icon = modeOf(s) === "doc" ? FileTextIcon : BugIcon;
                return (
                  <li key={s.id} className="group relative">
                    <button
                      onClick={() => onSelect(s.id)}
                      className={`flex w-full items-center gap-2 border-l-2 px-2 py-1.5 pr-8 text-left text-[13px] transition ${
                        s.id === activeId
                          ? "border-accent bg-white/[0.06] text-ink"
                          : "border-transparent text-quiet hover:bg-white/[0.03] hover:text-ink"
                      }`}
                    >
                      <Icon width={13} height={13} className="shrink-0 opacity-70" />
                      <span className="truncate">{s.title}</span>
                    </button>
                    <button
                      onClick={() => onDelete(s.id)}
                      title="Delete chat"
                      className="absolute top-1/2 right-1.5 hidden -translate-y-1/2 p-1 text-quiet group-hover:block hover:text-bad"
                    >
                      <TrashIcon width={13} height={13} />
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>

      <p className="chrome mt-3 border-t border-line px-1 pt-3 text-[11px] leading-relaxed text-dim">
        groq inference · effects by{" "}
        <a href="https://github.com/patch-gg/pixelfx" target="_blank" rel="noreferrer" className="underline hover:text-ink">
          pixelfx
        </a>
      </p>
    </aside>
  );
}
