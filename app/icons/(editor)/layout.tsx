import "dialkit/styles.css";
import "./editor.css";
import { getIconSummaries } from "@/lib/catalog";
import { EditorSidebar, IconSummariesProvider } from "./sidebar";

// The editor's shell, shared by every /icons/<name> page. A layout above the
// [name] segment never re-renders on navigation between icons, so the icon
// list keeps its DOM node, scroll, search text and focus while only the page
// (playground, controls, code) swaps. (A layout inside [name] would be a new
// instance per icon.) The route group keeps /icons itself free of it.
//
// The icon summaries are sent once, from here: the pages carry only their own
// icon, and the phone's icon dialog reads the same summaries from context.
export default function EditorLayout({ children }: { children: React.ReactNode }) {
  const icons = getIconSummaries();
  return (
    <IconSummariesProvider icons={icons}>
      <div className="editor-shell grid flex-1 grid-cols-1 lg:grid-cols-[15rem_minmax(0,1fr)]">
        <nav aria-label="Icons" className="hidden border-r border-line lg:block">
          <div className="flex flex-col lg:sticky lg:top-(--header-h) lg:h-[calc(100dvh-var(--header-h))]">
            <EditorSidebar />
          </div>
        </nav>
        {children}
      </div>
    </IconSummariesProvider>
  );
}
