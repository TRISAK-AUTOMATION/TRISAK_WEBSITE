import { useState, useEffect, useRef } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { useLanguage } from "../i18n/LanguageContext.jsx";
import { useSiteSettings } from "../contexts/SiteSettingsContext.jsx";
import { useMenu } from "../contexts/MenuContext.jsx";
import MenuLink from "./MenuLink.jsx";
import GlobalSearch, { SearchButton } from "./GlobalSearch.jsx";
import { prefetchHistory } from "../api/historyData.js";
import { cachedGuide, loadGuide, seriesHref, typeHref, typeName } from "../utils/guide.js";

// Pointer, keyboard focus or a touch reaching a menu link to /history starts
// loading that page's data and opening photo before the click lands.
const PREFETCH = { "/history": prefetchHistory };
function prefetchFromEvent(e) {
  const href = e.target.closest?.("a")?.getAttribute("href");
  PREFETCH[href]?.();
}
const prefetchProps = {
  onPointerOver: prefetchFromEvent,
  onFocus: prefetchFromEvent,
  onTouchStart: prefetchFromEvent,
};

// Used only until the admin-managed menu has loaded (or if it ever
// fails to load), so the header never renders with no navigation at
// all. Matches the default items seeded into menu_items.
const FALLBACK_NAV_ITEMS = [
  { id: "home", label_en: "Home", label_th: "หน้าแรก", url: "/" },
  { id: "history", label_en: "History", label_th: "ประวัติบริษัท", url: "/history" },
  { id: "products", label_en: "Products", label_th: "สินค้า", url: "/products" },
  {
    id: "automationSolution",
    label_en: "Automation Solution",
    label_th: "โซลูชันระบบอัตโนมัติ",
    url: "/automation-solution",
  },
  { id: "contacts", label_en: "Contacts", label_th: "ติดต่อเรา", url: "/contacts" },
];

// Menu items with a small dropdown (matched by URL, so they work with the
// admin-managed menu). An item is active when its path is the longest one
// matching the current page, e.g. /products/series/plc/x → that category.
const PRODUCTS_URL = "/products";
const SOLUTIONS_URL = "/automation-solution";

// A category's series grouped by its first-level subcategory (one level only), each
// group capped at 10 with "View all"; series with no subcategory group under the type.
const GROUP_LIMIT = 10;
function typeGroups(tp, subcategories, lang) {
  const link = (s) => ({ to: seriesHref(s), title: s.name });
  const series = tp.series || [];
  const groups = subcategories
    .filter((c) => c.parent_id === tp.id)
    .map((c) => ({
      id: c.id,
      title: (lang === "th" && c.name_th ? c.name_th : c.name).trim(),
      to: `${typeHref(tp.slug)}#cat-${c.slug}`,
      series: series.filter((s) => s.category_path?.[0] === c.id),
    }))
    .filter((g) => g.series.length);
  const grouped = new Set(groups.map((g) => g.id));
  const direct = series.filter((s) => !grouped.has(s.category_path?.[0]));
  if (direct.length) groups.unshift({ id: 0, title: typeName(tp, lang), to: typeHref(tp.slug), series: direct });
  return groups.map((g) => ({ ...g, more: g.series.length > GROUP_LIMIT, series: g.series.slice(0, GROUP_LIMIT).map(link) }));
}

// guide: the products guide (main categories with their series, subcategory names)
function dropdownItems(url, t, guide, lang = "en") {
  const types = guide?.types || [];
  if (url === PRODUCTS_URL)
    return [
      { to: PRODUCTS_URL, title: t("nav.productsAll"), hint: t("nav.productsAllHint") },
      // every main category at top level, its series in the hover submenu
      ...types.map((tp) => ({
        to: typeHref(tp.slug),
        title: typeName(tp, lang),
        groups: typeGroups(tp, guide?.subcategories || [], lang),
      })),
    ];
  if (url === SOLUTIONS_URL)
    return [
      { to: SOLUTIONS_URL, title: t("automationSolution.heroTitle") },
      ...t("automationSolution.solutions").map((s) => {
        const to = `${SOLUTIONS_URL}/${s.slug}`;
        // "Our services" of that solution page, each jumping to its own unit
        const services = t("automationSolution.details")?.[s.slug]?.services || [];
        return { to, title: s.name, children: services.map((svc, i) => ({ to: `${to}#svc-${i}`, title: svc.title })) };
      }),
    ];
  return null;
}

const matches = (pathname, to) => pathname === to || pathname.startsWith(`${to}/`);

// Mega menu: the submenu anchors to the panel (so the scrolling list can't clip
// it); line it up with the hovered row, kept on screen at the bottom.
function alignSub(e) {
  const li = e.currentTarget;
  const sub = li.querySelector(".nav-drop__sub");
  const panel = li.offsetParent.getBoundingClientRect();
  const panelTop = panel.top;
  sub.style.maxWidth = `${window.innerWidth - panel.right - 16}px`; // grouped columns stay on screen
  const rowTop = li.offsetTop - li.parentElement.scrollTop - 6;
  const maxTop = window.innerHeight - panelTop - sub.offsetHeight - 8;
  sub.style.top = `${Math.max(0, Math.min(rowTop, maxTop))}px`;
}

// Long lists scroll with ↑/↓ buttons instead of a scrollbar, each shown while there is more that way.
function ScrollArrows({ listRef }) {
  const [more, setMore] = useState(false);
  const [less, setLess] = useState(false);
  useEffect(() => {
    const l = listRef.current;
    if (!l) return undefined;
    const check = () => {
      setMore(l.scrollTop + l.clientHeight < l.scrollHeight - 2);
      setLess(l.scrollTop > 2);
    };
    check();
    l.addEventListener("scroll", check);
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(check);
    ro?.observe(l);
    return () => {
      l.removeEventListener("scroll", check);
      ro?.disconnect();
    };
  }, [listRef]);
  const scroll = (dir) => listRef.current.scrollBy({ top: dir * listRef.current.clientHeight * 0.6, behavior: "smooth" });
  return (
    <>
      {less && (
        <button type="button" className="nav-drop__more nav-drop__more--up" aria-label="Scroll up" onClick={() => scroll(-1)}>
          <svg viewBox="0 0 12 12" aria-hidden="true">
            <path d="M3 7.5 6 4.5 9 7.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      )}
      {more && (
        <button type="button" className="nav-drop__more" aria-label="Scroll down" onClick={() => scroll(1)}>
          <svg viewBox="0 0 12 12" aria-hidden="true">
            <path d="M3 4.5 6 7.5 9 4.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      )}
    </>
  );
}

// grid: grouped columns (Products categories) instead of a single list.
// head: the parent row's own page, as the flyout's first line, so the way
// there stays in reach once the pointer has moved into the flyout.
function SubList({ children, grid, cols, head }) {
  const listRef = useRef(null);
  const List = grid ? "div" : "ul";
  const Head = grid ? "div" : "li";
  return (
    <div className={`nav-drop__sub${grid ? " nav-drop__sub--grid" : ""}`}>
      <List className={`nav-drop__list${grid ? " nav-drop__groups" : ""}`} ref={listRef} style={cols ? { "--cols": cols } : undefined} data-cols={cols || undefined}>
        {head && (
          <Head className="nav-drop__sub-head-row">
            <Link to={head.to} className="nav-drop__sub-head" onClick={head.onClick}>
              <span className="nav-drop__sub-head-title">{head.title}</span>
              <span className="nav-drop__sub-head-go">
                {head.label}
                <span aria-hidden="true">→</span>
              </span>
            </Link>
          </Head>
        )}
        {children}
      </List>
      <ScrollArrows listRef={listRef} />
    </div>
  );
}

function NavDropdown({ label, to, items, mega, viewAll, openLabel }) {
  const { pathname } = useLocation();
  const [closed, setClosed] = useState(false); // shut right after a pick, until the pointer leaves
  const activeTo = items
    .map((it) => it.to)
    .filter((p) => matches(pathname, p))
    .sort((a, b) => b.length - a.length)[0];
  const pick = (e) => {
    setClosed(true);
    e.currentTarget.blur();
  };
  const listRef = useRef(null);
  return (
    <div
      className={`nav-drop${mega ? " nav-drop--mega" : ""}${closed ? " is-closed" : ""}`}
      onPointerLeave={() => setClosed(false)}
    >
      <NavLink
        to={to}
        className={({ isActive }) => `site-header__link nav-drop__trigger${isActive ? " is-active" : ""}`}
        aria-haspopup="true"
        onClick={pick}
      >
        {label}
        <svg className="nav-drop__chevron" viewBox="0 0 12 12" aria-hidden="true">
          <path d="M3 4.5 6 7.5 9 4.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </NavLink>
      <div className="nav-drop__panel">
        <ul className="nav-drop__list" ref={listRef}>
          {items.map((it) => {
            const sub = it.children?.length > 0 || it.groups?.length > 0;
            return (
              <li
                key={it.to}
                className={sub ? "nav-drop__has-sub" : undefined}
                onPointerEnter={mega && sub ? alignSub : undefined}
                onFocus={mega && sub ? alignSub : undefined}
              >
                <Link
                  to={it.to}
                  className={`nav-drop__item${it.to === activeTo ? " is-active" : ""}`}
                  aria-current={it.to === activeTo ? "page" : undefined}
                  aria-haspopup={sub ? "true" : undefined}
                  onClick={pick}
                >
                  <span className="nav-drop__title">{it.title}</span>
                  {it.hint && <span className="nav-drop__hint">{it.hint}</span>}
                  {sub && (
                    <svg className="nav-drop__sub-chevron" viewBox="0 0 12 12" aria-hidden="true">
                      <path d="M4.5 3 7.5 6 4.5 9" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  )}
                </Link>
                {it.groups?.length > 0 && (
                  <SubList
                    grid
                    cols={Math.min(it.groups.length, 3)}
                    head={{
                      to: it.to,
                      title: it.title,
                      label: openLabel,
                      onClick: pick,
                    }}
                  >
                    {it.groups.map((g) => (
                      <div className="nav-drop__group" key={g.id}>
                        <p className="nav-drop__group-head">
                          <span className="nav-drop__group-title" title={g.title}>{g.title}</span>
                          <Link to={g.to} className="nav-drop__group-all" onClick={pick}>
                            {viewAll}
                          </Link>
                        </p>
                        <ul>
                          {g.series.map((c) => (
                            <li key={c.to}>
                              <Link to={c.to} className="nav-drop__group-link" onClick={pick}>
                                {c.title}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </SubList>
                )}
                {it.children?.length > 0 && (
                  <SubList head={{ to: it.to, title: it.title, label: openLabel, onClick: pick }}>
                      {it.children.map((c) => (
                        <li key={c.to}>
                          <Link to={c.to} className="nav-drop__item" onClick={pick}>
                            <span className="nav-drop__title nav-drop__title--sub">{c.title}</span>
                          </Link>
                        </li>
                      ))}
                  </SubList>
                )}
              </li>
            );
          })}
        </ul>
        {mega && <ScrollArrows listRef={listRef} />}
      </div>
    </div>
  );
}

export default function Header() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { lang, toggleLang, t } = useLanguage();
  const siteSettings = useSiteSettings();
  const headerLogo = siteSettings?.header_logo_url;
  const menu = useMenu();
  const navItems = menu?.header ?? FALLBACK_NAV_ITEMS;
  const headerRef = useRef(null);
  const [guide, setGuide] = useState(() => cachedGuide());
  const [searchOpen, setSearchOpen] = useState(false);

  // "/" or Ctrl/⌘+K opens the product search from any page (not while typing)
  useEffect(() => {
    const onKey = (e) => {
      const el = e.target;
      const typing = el?.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el?.tagName || "");
      if ((e.key === "k" || e.key === "K") && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        setSearchOpen(true);
      } else if (e.key === "/" && !typing && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // main product categories + their series for the Products dropdown
  useEffect(() => {
    let alive = true;
    loadGuide()
      .then((g) => alive && setGuide(g))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  // Publish the header's real rendered height as --header-height so the page
  // offset and the Home hero (100vh − header) track it if it ever changes.
  useEffect(() => {
    const el = headerRef.current;
    if (!el) return undefined;
    const root = document.documentElement;
    const publish = () => root.style.setProperty("--header-height", `${el.offsetHeight}px`);
    publish();
    if (typeof ResizeObserver === "undefined") return undefined;
    const ro = new ResizeObserver(publish);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    // a dark full-screen section under the header (History timeline) keeps it
    // transparent with white text until that section has scrolled past
    const overDark = () => {
      const el = document.querySelector("[data-header-over=\"dark\"]");
      if (!el) return false;
      const r = el.getBoundingClientRect();
      return r.top <= 0 && r.bottom > (headerRef.current?.offsetHeight || 0);
    };
    const onScroll = () => setScrolled(window.scrollY > 8 && !overDark());
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header ref={headerRef} className={`site-header ${scrolled || open ? "is-scrolled" : ""}`}>
      <GlobalSearch open={searchOpen} onClose={() => setSearchOpen(false)} />
      <div className="container site-header__inner">
        <NavLink to="/" className="site-header__logo" onClick={() => setOpen(false)}>
          {headerLogo ? (
            <img className="site-header__logo-image" src={headerLogo} alt="TRISAK GROUP" />
          ) : (
            <>
              <span className="site-header__logo-mark">T</span>
              <span className="site-header__logo-text">
                TRISAK<span className="site-header__logo-sub">GROUP</span>
              </span>
            </>
          )}
        </NavLink>

        <nav className="site-header__nav site-header__nav--desktop" aria-label="Main" {...prefetchProps}>
          {navItems.map((item) =>
            dropdownItems(item.url, t, guide, lang) ? (
              <NavDropdown
                key={item.id}
                to={item.url}
                label={lang === "en" ? item.label_en : item.label_th}
                items={dropdownItems(item.url, t, guide, lang)}
                mega={item.url === PRODUCTS_URL}
                viewAll={t("products.viewAll")}
                openLabel={t("nav.openPage")}
              />
            ) : (
              <MenuLink
                key={item.id}
                url={item.url}
                end={item.url === "/"}
                className="site-header__link"
                activeClassName="is-active"
              >
                {lang === "en" ? item.label_en : item.label_th}
              </MenuLink>
            )
          )}
        </nav>

        <div className="site-header__actions">
          <SearchButton onClick={() => setSearchOpen(true)} />
          <button
            type="button"
            className="lang-toggle"
            onClick={toggleLang}
            aria-label="Switch language"
          >
            <span className={lang === "en" ? "is-active" : ""}>EN</span>
            <span className="lang-toggle__sep">/</span>
            <span className={lang === "th" ? "is-active" : ""}>TH</span>
          </button>

          <NavLink to="/contacts" className="btn btn-primary site-header__cta">
            {t("nav.contactUs")}
          </NavLink>
        </div>

        <SearchButton
          className="site-search-btn--mobile"
          onClick={() => {
            setOpen(false);
            setSearchOpen(true);
          }}
        />
        <button
          className={`site-header__burger ${open ? "is-open" : ""}`}
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          <span />
          <span />
          <span />
        </button>
      </div>

      <nav
        className={`site-header__nav--mobile ${open ? "is-open" : ""}`}
        aria-label="Mobile"
        {...prefetchProps}
      >
        {navItems.map((item) => (
          <MenuLink
            key={item.id}
            url={item.url}
            end={item.url === "/"}
            onClick={() => setOpen(false)}
            className="site-header__mobile-link"
            activeClassName="is-active"
          >
            {lang === "en" ? item.label_en : item.label_th}
          </MenuLink>
        )).flatMap((link, i) => [
          link,
          // the dropdown's own items, minus the one the parent link already is
          ...(dropdownItems(navItems[i].url, t, guide, lang) || [])
            .filter((it) => it.to !== navItems[i].url)
            .map((it) => (
              <NavLink
                key={it.to}
                to={it.to}
                onClick={() => setOpen(false)}
                className={({ isActive }) => `site-header__mobile-sublink${isActive ? " is-active" : ""}`}
              >
                {it.title}
              </NavLink>
            )),
        ])}

        <button
          type="button"
          className="lang-toggle lang-toggle--mobile"
          onClick={toggleLang}
          aria-label="Switch language"
        >
          <span className={lang === "en" ? "is-active" : ""}>EN</span>
          <span className="lang-toggle__sep">/</span>
          <span className={lang === "th" ? "is-active" : ""}>TH</span>
        </button>

        <NavLink to="/contacts" className="btn btn-primary" onClick={() => setOpen(false)}>
          {t("nav.contactUs")}
        </NavLink>
      </nav>
    </header>
  );
}
