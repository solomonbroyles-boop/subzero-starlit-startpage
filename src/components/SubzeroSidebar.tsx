import {
  Clapperboard,
  FileText,
  Gamepad2,
  Home,
  LayoutGrid,
  MessageSquare,
  Music,
  PanelLeft,
  Plus,
  Settings,
  Sparkles,
  User,
  type LucideIcon,
} from "lucide-react";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";

type Item = { label: string; icon: LucideIcon; isNew?: boolean };

const MENU: Item[] = [
  { label: "Music", icon: Music },
  { label: "Movies", icon: Clapperboard },
  { label: "AI", icon: Sparkles },
  { label: "Chat & Friends", icon: MessageSquare },
  { label: "Games", icon: Gamepad2, isNew: true },
  { label: "Update Log", icon: FileText },
  { label: "Apps", icon: LayoutGrid },
  { label: "Sign In", icon: User },
  { label: "Settings", icon: Settings },
];

const itemClass =
  "flex h-10 w-full items-center gap-3 rounded-lg px-2.5 text-sm text-sidebar-foreground transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:outline-2 focus-visible:outline-sidebar-ring";

type Props = {
  open: boolean;
  onToggle: () => void;
  activePage?: "home" | "games" | "settings";
  /** Called with the name of an unfinished side menu feature. */
  onPlaceholder: (label: string) => void;
  onMovies: () => void;
};

export function SubzeroSidebar({ open, onToggle, onPlaceholder, onMovies, activePage = "home" }: Props) {
  const label = (text: string) => (open ? <span className="truncate">{text}</span> : null);

  return (
    <aside
      aria-label="Side menu"
      className={`fixed inset-y-0 left-0 z-20 flex flex-col gap-1 overflow-hidden border-r border-sidebar-border bg-sidebar/90 p-2 backdrop-blur-xl transition-[width] duration-200 select-none ${
        open ? "w-56" : "w-14"
      }`}
    >
      <Button
        variant="ghost"
        onClick={onToggle}
        aria-label={open ? "Collapse side menu" : "Expand side menu"}
        aria-expanded={open}
        className={itemClass}
      >
        <PanelLeft className="size-5 shrink-0" />
      </Button>

      <div className="my-1 h-px bg-sidebar-border" />

      <Button
        variant="ghost"
        title="New Tab"
        aria-label="New Tab"
        onClick={() => onPlaceholder("New Tab")}
        className={`${itemClass} border border-sidebar-border bg-sidebar-accent/40`}
      >
        <Plus className="size-5 shrink-0" />
        {label("New Tab")}
      </Button>

      <Button
        asChild
        variant="ghost"
        className={`${itemClass} mt-1 ${activePage === "home" ? "bg-sidebar-accent text-sidebar-accent-foreground" : ""}`}
      >
      <Link
        to="/"
        title="Home"
        aria-label="Home"
        aria-current={activePage === "home" ? "page" : undefined}
      >
        <Home className="size-5 shrink-0" />
        {label("Home")}
      </Link>
      </Button>

      <div className="flex-1" />

      <nav aria-label="Side menu shortcuts" className="flex flex-col gap-0.5">
        {MENU.map(({ label: text, icon: Icon, isNew }) => (
          text === "Movies" ? (
            <Button
              key={text}
              variant="ghost"
              title={text}
              aria-label={text}
              onClick={onMovies}
              className={itemClass}
            >
              <Icon className="size-5 shrink-0" />
              {label(text)}
            </Button>
          ) : text === "Games" || text === "Settings" ? (
            <Button key={text} asChild variant="ghost" className={`${itemClass} relative ${activePage === (text === "Games" ? "games" : "settings") ? "bg-sidebar-accent text-sidebar-accent-foreground" : ""}`}>
              <Link to={text === "Games" ? "/games" : "/settings"} title={text} aria-label={text} aria-current={activePage === (text === "Games" ? "games" : "settings") ? "page" : undefined}>
                <Icon className="size-5 shrink-0" />
                {label(text)}
              </Link>
            </Button>
          ) : <Button
            key={text}
            variant="ghost"
            title={text}
            aria-label={text}
            onClick={() => onPlaceholder(text)}
            className={`${itemClass} relative`}
          >
            <Icon className="size-5 shrink-0" />
            {label(text)}
            {isNew ? (
              open ? (
                <span className="ml-auto rounded-full border border-primary/40 px-1.5 text-[10px] font-semibold text-primary uppercase">
                  New
                </span>
              ) : (
                <span className="absolute top-1.5 right-1.5 size-1.5 rounded-full bg-primary" />
              )
            ) : null}
          </Button>
        ))}
        <Button
          variant="ghost"
          title="Status"
          aria-label="Status"
          onClick={() => onPlaceholder("Status")}
          className={itemClass}
        >
          <span className="grid size-5 shrink-0 place-items-center">
            <span className="size-2 rounded-full bg-online" />
          </span>
          {label("Online")}
        </Button>
      </nav>
    </aside>
  );
}
