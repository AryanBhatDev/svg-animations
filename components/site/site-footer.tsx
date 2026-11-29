import { site } from "@/lib/site";
import { GitHubMark } from "./github-mark";

const linkClass =
  "underline decoration-line-strong underline-offset-4 transition-colors hover:text-ink hover:decoration-accent";

export function SiteFooter() {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-x-6 gap-y-2 px-4 py-6 leading-relaxed text-sm text-muted sm:flex-row sm:flex-wrap sm:items-center sm:px-6">
        <p>
          Icons from{" "}
          <a href={site.lucideUrl} className={linkClass}>
            Lucide
          </a>
          , used under the{" "}
          <a href={site.lucideLicenseUrl} className={linkClass}>
            ISC License
          </a>
          .
        </p>
        <p>
          {site.name} is open source under the{" "}
          <a href={site.licenseUrl} className={linkClass}>
            MIT License
          </a>
          .
        </p>
        <p className="sm:ml-auto">
          <a href={site.githubUrl} className={`${linkClass} inline-flex min-h-11 items-center gap-2`}>
            <GitHubMark className="size-4" />
            Source on GitHub
          </a>
        </p>
      </div>
    </footer>
  );
}
