"use client";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { CommandText } from "@/components/site/command-text";
import { CopyButton } from "@/components/site/copy-button";
import { Segmented } from "@/components/site/segmented";
import { StaticIcon } from "@/components/site/static-icon";
import {
  AnimatedIcon,
  componentName,
  generateComponent,
  type IconHandle,
  INSTALL_COMMAND,
  type Trigger,
} from "@/lib/engine";
import { type LandingIcon, landingEditorHref, WALKTHROUGH_TRIGGERS } from "@/lib/landing";
import { installCommand, installsByName, namespaceCommand, PACKAGE_MANAGERS } from "@/lib/registry";
import { setPackageManager, usePackageManager } from "@/lib/registry/use-package-manager";
import { useSiteUrl } from "@/lib/registry/use-site-url";

type Way = "cli" | "manual";

const cap = (word: string) => word[0].toUpperCase() + word.slice(1);
const options = <T extends string>(values: readonly T[], label: (value: T) => string = cap) =>
  values.map((value) => ({ value, label: label(value) }));

const TRIGGER_OPTIONS = options(WALKTHROUGH_TRIGGERS);
const WAY_OPTIONS = [
  { value: "cli", label: "CLI" },
  { value: "manual", label: "Manual" },
] as const;
const PACKAGE_MANAGER_OPTIONS = options(PACKAGE_MANAGERS, (pm) => pm);

/**
 * Pick, tune, copy: the editor's three steps in one panel. The preview runs
 * the real Engine, the install command comes from the registry helper, and
 * the file is the real generated component, generated here (Prettier loads
 * on first use) once the Manual tab is open.
 */
export function Walkthrough({ icons }: { icons: readonly LandingIcon[] }) {
  const [name, setName] = useState(icons[0].name);
  const current = icons.find((item) => item.name === name) ?? icons[0];
  const [trigger, setTrigger] = useState<Trigger>(WALKTHROUGH_TRIGGERS[0]);
  const [way, setWay] = useState<Way>("cli");
  // The same choice as the editor's install tabs, remembered across visits.
  const pm = usePackageManager();
  const config = useMemo(() => ({ ...current.defaults, trigger }), [current, trigger]);
  const siteUrl = useSiteUrl();
  const command = installCommand({ name, config, defaults: current.defaults, siteUrl }, pm);
  // The default config installs by name, which needs the namespace once.
  const setup = installsByName(config, current) ? namespaceCommand(siteUrl, pm) : undefined;
  const fileName = `${componentName(name)}.tsx`;

  // The generated file for the current picks, kept per pick.
  const key = `${name}|${trigger}`;
  const [files, setFiles] = useState<Record<string, string>>({});
  const code = files[key];
  useEffect(() => {
    if (way !== "manual" || files[key] !== undefined) return;
    let live = true;
    generateComponent({ name, art: current.art, motion: current.motion, config, language: "ts" }).then((source) => {
      if (live) setFiles((all) => ({ ...all, [key]: source }));
    });
    return () => {
      live = false;
    };
  }, [way, files, key, name, current, config]);

  // Each change plays the preview once, whatever its trigger.
  const icon = useRef<IconHandle>(null);
  const changed = useRef(false);
  useEffect(() => {
    if (!changed.current) return;
    const timer = setTimeout(() => icon.current?.play(), 60);
    return () => clearTimeout(timer);
  }, [key]);
  const change = <T,>(set: (value: T) => void) => (value: T) => {
    changed.current = true;
    set(value);
  };

  return (
    <div className="fill split">
      <ol className="steps">
        <li>
          <h3 className="l-h3">Pick an icon</h3>
          <p>In the library, search every icon by name, tag or alias.</p>
          <div role="group" aria-label="Icon" className="step-row">
            {icons.map((item) => (
              <button
                key={item.name}
                type="button"
                aria-pressed={item.name === name}
                aria-label={item.name}
                title={item.name}
                onClick={() => change(setName)(item.name)}
                className="pick"
              >
                <StaticIcon art={item.art} size={20} />
              </button>
            ))}
          </div>
        </li>
        <li>
          <h3 className="l-h3">Choose the trigger</h3>
          <p>Each icon has one motion of its own. Choose what starts it; the editor adds duration, easing, intensity and loop.</p>
          <div className="step-row">
            <Segmented label="Trigger" options={TRIGGER_OPTIONS} value={trigger} onChange={change(setTrigger)} />
          </div>
        </li>
        <li>
          <h3 className="l-h3">Install it</h3>
          <p>
            The shadcn CLI writes one file into your project and adds motion, its one dependency. Or copy the
            file by hand.
          </p>
        </li>
      </ol>

      <div data-ui className="walk-panel card">
        <div className="walk-preview">
          <AnimatedIcon
            key={key}
            ref={icon}
            art={current.art}
            motion={current.motion}
            config={config}
            size={72}
            className="walk-icon"
            role="img"
            aria-label={`${name} icon, on ${trigger}`}
          />
          <Link href={landingEditorHref(current, config)} className="link walk-open hit-area text-label">
            Open in editor
          </Link>
        </div>
        <div className="code-block__bar walk-bar">
          <Segmented label="How to install" options={WAY_OPTIONS} value={way} onChange={setWay} />
          {way === "cli" ? (
            <Segmented label="Package manager" options={PACKAGE_MANAGER_OPTIONS} value={pm} onChange={setPackageManager} />
          ) : (
            <span className="walk-file font-mono">{fileName}</span>
          )}
          <span className="ml-auto">
            <CopyButton
              text={way === "cli" ? (setup ? `${setup}\n${command}` : command) : (code ?? "")}
              label={way === "cli" ? "install command" : fileName}
            />
          </span>
        </div>
        {way === "cli" ? (
          <div className="walk-cli">
            {setup && (
              <pre tabIndex={0} aria-label="Registry setup command" className="walk-code walk-code--cli walk-code--setup">
                <code>
                  <span className="text-muted">{"# Once per project\n"}</span>
                  <span className="text-muted" aria-hidden="true">
                    ${" "}
                  </span>
                  <CommandText>{setup}</CommandText>
                </code>
              </pre>
            )}
            <pre tabIndex={0} aria-label="Install command" className="walk-code walk-code--cli">
              <code>
                <span className="text-muted" aria-hidden="true">
                  ${" "}
                </span>
                <CommandText>{command}</CommandText>
              </code>
            </pre>
            <pre tabIndex={0} aria-label="Using the installed component" className="walk-code walk-code--use">
              <code>
                <span className="text-muted">{`// Written to components/icons/${name}.tsx\n`}</span>
                {`import { ${componentName(name)} } from "@/components/icons/${name}";\n\n<${componentName(name)} size={32} />`}
              </code>
            </pre>
          </div>
        ) : (
          <pre tabIndex={0} aria-label={`${fileName}, the generated component`} className="walk-code">
            <code>
              <span className="text-muted">{`// ${INSTALL_COMMAND}\n`}</span>
              {code ?? "Generating…"}
            </code>
          </pre>
        )}
      </div>
    </div>
  );
}
