// [TechGuild Update: 13-10-2026] Join Party — Step 1 browse/discover (Figma "1", node 197:5639)
import React, { useEffect, useMemo, useState } from "react";
import { useDispatch } from "react-redux";
import { Cards, TextInput, SecondaryButton, Loader } from "@/Components";
import Icon from "@/Components/icons/Icon";
import PartyCard from "../PartyCard";
import { normalizePartyRecord } from "../partyData";
import { partyApi, getPartyApiError } from "@/services/api/modules/partyApi";
import { showSnackbar } from "@/store";
import { APP_STRINGS } from "@/constants/string";
import { ICON_SIZES } from "@/constants/sizes";
import "./browse.css";
import { COLORS } from "@/constants";

const { BROWSE } = APP_STRINGS.JOIN_PARTY;
const PAGE_SIZE = 4;

function buildPaginationItems(currentPage, totalPages, hasNext) {
  if (totalPages !== null) {
    if (totalPages <= 5) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }
    const items = [1];
    if (currentPage > 3) items.push("ellipsis-left");
    const start = Math.max(2, currentPage - 1);
    const end = Math.min(totalPages - 1, currentPage + 1);
    for (let p = start; p <= end; p += 1) {
      items.push(p);
    }
    if (currentPage < totalPages - 2) items.push("ellipsis-right");
    items.push(totalPages);
    return items;
  }

  const maxVisible = hasNext ? currentPage + 1 : currentPage;
  if (maxVisible <= 4) {
    return Array.from({ length: maxVisible }, (_, i) => i + 1);
  }
  return [1, "ellipsis-left", currentPage - 1, currentPage, ...(hasNext ? [currentPage + 1] : [])];
}

export default function BrowseParties({ onView, onRequest, initialSearch = "", onCountChange }) {
  const dispatch = useDispatch();
  const [query, setQuery] = useState(initialSearch);
  const [category, setCategory] = useState(BROWSE.CATEGORIES[0]);
  const [sort, setSort] = useState(BROWSE.SORTS[0]);
  const [page, setPage] = useState(1);
  const [listView, setListView] = useState(false);
  const [showFilters, setShowFilters] = useState(true);
  const [showMoreCats, setShowMoreCats] = useState(false);
  const [apiParties, setApiParties] = useState([]);
  const [totalCount, setTotalCount] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      setLoading(true);
      partyApi
        .getAvailableParties({ search: query.trim(), page, limit: PAGE_SIZE })
        .then((res) => {
          if (!active) return;
          const list = res?.data?.parties ?? res?.parties ?? res?.data ?? [];
          const normalized = Array.isArray(list)
            ? list.map(normalizePartyRecord).filter(Boolean)
            : [];
          setApiParties(normalized);
          const total = res?.data?.total ?? res?.total ?? res?.pagination?.total ?? null;
          setTotalCount(typeof total === "number" ? total : null);
        })
        .catch((err) => {
          if (!active) return;
          setApiParties([]);
          setTotalCount(null);
          dispatch(showSnackbar({ message: getPartyApiError(err, "Failed to load available parties."), type: "error" }));
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 300);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query, page, dispatch]);

  const results = useMemo(() => {
    let list = apiParties.filter((p) => {
      if (category !== BROWSE.CATEGORIES[0] && p.category && p.category !== category) return false;
      if (category !== BROWSE.CATEGORIES[0] && !p.category) return false;
      return true;
    });

    list = [...list].sort((a, b) => {
      if (sort === BROWSE.SORTS[1]) return (b.rating ?? 0) - (a.rating ?? 0);
      if (sort === BROWSE.SORTS[2]) return (b.members ?? 0) - (a.members ?? 0);
      if (sort === BROWSE.SORTS[3]) return (b.projects ?? 0) - (a.projects ?? 0);
      return a.name.localeCompare(b.name);
    });

    return list;
  }, [category, sort, apiParties]);

  const totalPages = totalCount !== null ? Math.max(1, Math.ceil(totalCount / PAGE_SIZE)) : null;
  const hasPrev = page > 1;
  const hasNext = totalPages !== null ? page < totalPages : apiParties.length >= PAGE_SIZE;
  const pageItems = buildPaginationItems(page, totalPages, hasNext);

  useEffect(() => {
    if (typeof onCountChange === "function" && !loading) {
      onCountChange(totalCount ?? results.length);
    }
  }, [onCountChange, loading, totalCount, results.length]);

  const resetTo = (fn) => (v) => {
    fn(v);
    setPage(1);
  };

  return (
    <>
      {/* ---------------- Search + filters ---------------- */}
      <Cards
        variant="base"
        className="jb-filterbar"
        radius="md"
        bg="rgba(255,255,255,0.6)"
        border="1px solid #e7edf8"
        padding="20px"
      >
        <div className="jb-searchrow">
          <TextInput
            name="party-search"
            placeholder={BROWSE.SEARCH_PLACEHOLDER}
            value={query}
            onChange={(e) => resetTo(setQuery)(e.target.value)}
            leftIcon={<Icon name="Search" size={ICON_SIZES.MD} color={COLORS.slate400} stroke={COLORS.slate400} />}
            containerClassName="jb-grow"
          />
          <SecondaryButton
            className="jb-btn"
            text={BROWSE.FILTERS}
            icon={<Icon name="Settings" size={ICON_SIZES.MD} color={COLORS.slate700} stroke={COLORS.slate700} />}
            iconPosition="left"
            onClick={() => setShowFilters((v) => !v)}
          />
          <label className="jb-sort">
            <span className="jb-visually-hidden">Sort</span>
            <select value={sort} onChange={(e) => resetTo(setSort)(e.target.value)}>
              {BROWSE.SORTS.map((s) => (
                <option key={s} value={s}>
                  Sort: {s}
                </option>
              ))}
            </select>
            <Icon name="ChevronDown" size={ICON_SIZES.MD} color={COLORS.slate700} stroke={COLORS.slate700} />
          </label>
        </div>

        {showFilters && (
          <div className="jb-cats" role="group" aria-label="Category">
            {BROWSE.CATEGORIES.map((c) => (
              <button
                key={c}
                type="button"
                aria-pressed={category === c}
                className={`jb-cat ${category === c ? "is-active" : ""}`}
                onClick={() => resetTo(setCategory)(c)}
              >
                {c}
              </button>
            ))}
            {showMoreCats &&
              BROWSE.MORE_CATEGORIES.map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-pressed={category === c}
                  className={`jb-cat ${category === c ? "is-active" : ""}`}
                  onClick={() => resetTo(setCategory)(c)}
                >
                  {c}
                </button>
              ))}
            <button
              type="button"
              aria-expanded={showMoreCats}
              className={`jb-cat jb-cat--more ${showMoreCats ? "is-active" : ""}`}
              onClick={() => setShowMoreCats((v) => !v)}
            >
              {BROWSE.MORE_LABEL}
              <Icon
                name="ChevronDown"
                size={ICON_SIZES.XS}
                color={showMoreCats ? COLORS.brandBlue : COLORS.slate700}
                stroke={showMoreCats ? COLORS.brandBlue : COLORS.slate700}
              />
            </button>
          </div>
        )}
      </Cards>

      {/* ---------------- Result meta + view toggle ---------------- */}
      <div className="jb-meta">
        <span className="jb-count">
          {loading
            ? "Searching parties..."
            : BROWSE.FOUND.replace("{n}", String(totalCount ?? results.length))}
        </span>
        <div className="jb-views">
          <button
            type="button"
            aria-label={BROWSE.VIEW_TOGGLE_GRID}
            aria-pressed={!listView}
            className={`jb-view ${!listView ? "is-active" : ""}`}
            onClick={() => setListView(false)}
          >
            <Icon name="LayoutDashboard" size={ICON_SIZES.MD} color={COLORS.brandBlue} stroke={COLORS.brandBlue} />
          </button>
          <button
            type="button"
            aria-label={BROWSE.VIEW_TOGGLE_LIST}
            aria-pressed={listView}
            className={`jb-view ${listView ? "is-active" : ""}`}
            onClick={() => setListView(true)}
          >
            <Icon name="ClipboardList" size={ICON_SIZES.MD} color={COLORS.brandBlue} stroke={COLORS.brandBlue} />
          </button>
        </div>
      </div>

      {/* ---------------- Results ---------------- */}
      {loading ? (
        <div className="tg-s-18o2k5">
          <Loader size={68} />
        </div>
      ) : results.length === 0 ? (
        <p className="jb-empty">{BROWSE.NO_RESULTS}</p>
      ) : (
        <div className={`jb-grid ${listView ? "is-list" : ""}`}>
          {results.map((p) => (
            <PartyCard key={p.id} party={p} onView={onView} onRequest={onRequest} />
          ))}
        </div>
      )}

      {/* ---------------- Pagination ---------------- */}
      {(hasPrev || hasNext) && !loading && (
        <nav className="jb-pager" aria-label="Pagination">
          <button
            type="button"
            className="jb-page jb-page--nav"
            disabled={!hasPrev}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            <Icon name="ChevronRight" size={ICON_SIZES.SM} color={COLORS.slate700} stroke={COLORS.slate700} className="tg-s-1deyef" />
            {BROWSE.PREVIOUS}
          </button>
          {pageItems.map((item) =>
            typeof item === "string" ? (
              <span key={item} className="jb-page jb-page--dots" aria-hidden="true">
                {BROWSE.MORE_PAGES}
              </span>
            ) : (
              <button
                key={item}
                type="button"
                aria-current={page === item ? "page" : undefined}
                className={`jb-page ${page === item ? "is-active" : ""}`}
                onClick={() => setPage(item)}
              >
                {item}
              </button>
            ),
          )}
          <button
            type="button"
            className="jb-page jb-page--nav"
            disabled={!hasNext}
            onClick={() => setPage((p) => p + 1)}
          >
            {BROWSE.NEXT}
            <Icon name="ChevronRight" size={ICON_SIZES.SM} color={COLORS.slate700} stroke={COLORS.slate700} />
          </button>
        </nav>
      )}
    </>
  );
}
