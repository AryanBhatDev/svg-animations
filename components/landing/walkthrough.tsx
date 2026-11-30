"use client";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { CopyButton } from "@/components/site/copy-button";
import { Segmented } from "@/components/site/segmented";
import { StaticIcon } from "@/components/site/static-icon";
import {
  AnimatedIcon,
  type AnimatedIconHandle,
  componentName,
  generateComponent,
  type IconNode,
  INSTALL_COMMAND,
  type Preset,
  type Trigger,
} from "@/lib/engine";
import { WALKTHROUGH, walkthroughConfig } from "@/lib/landing";
import { installCommand, installsByName, namespaceCommand, PACKAGE_MANAGERS } from "@/lib/registry";
import { setPackageManager, usePackageManager } from "@/lib/registry/use-package-manager";
import { useSiteUrl } from "@/lib/registry/use-site-url";
import { editorHref } from "@/lib/url-state";

type IconName = (typeof WALKTHROUGH.icons)[number];
type Way = "cli" | "manual";

const cap = (word: string) => word[0].toUpperCase() + word.slice(1);
const options = <T extends string>(values: readonly T[], label: (value: T) => string = cap) =>
  values.map((value) => ({ value, label: label(value) }));

const PRESET_OPTIONS = options(WALKTHROUGH.presets);
const TRIGGER_OPTIONS = options(WALKTHROUGH.triggers);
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
export function Walkthrough({ nodes }: { nodes: Record<IconName, IconNode> }) {
  const [name, setName] = useState<IconName>(WALKTHROUGH.icons[0]);
  const [preset, setPreset] = useState<Preset>(WALKTHROUGH.presets[0]);
  const [trigger, setTrigger] = useState<Trigger>(WALKTHROUGH.triggers[0]);
  const [way, setWay] = useState<Way>("cli");
  // The same choice as the editor's install tabs, remembered across visits.
  const pm = usePackageManager();
  const config = useMemo(() => walkthroughConfig(preset, trigger), [preset, trigger]);
  const siteUrl = useSiteUrl();
  const command = installCommand({ name, config, siteUrl }, pm);
  // The default config installs by name, which needs the namespace once.
  const setup = installsByName(config) ? namespaceCommand(siteUrl, pm) : undefined;
  const fileName = `${componentName(name)}.tsx`;

  // The generated file for the current picks, kept per pick.
  const key = `${name}|${preset}|${trigger}`;
  const [files, setFiles] = useState<Record<string, string>>({});
  const code = files[key];
  useEffect(() => {
    if (way !== "manual" || files[key] !== undefined) return;
    let live = true;
    generateComponent({ name, nodes: nodes[name], config, language: "ts" }).then((source) => {
      if (live) setFiles((all) => ({ ...all, [key]: source }));
    });
    return () => {
      live = false;
    };
  }, [way, files, key, name, nodes, config]);

  // Each change plays the preview once, whatever its trigger.
  const icon = useRef<AnimatedIconHandle>(null);
  const changed = useRef(false);
  useEffect(() => {
    if (!changed.current) return;
    const timer = setTimeout(() => icon.current?.start(), 60);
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
          <h3 className="l-h3">
            <span className="step-n">1</span> Pick an icon
          </h3>
          <p>Search every Lucide icon by name, tag or alias, or try one of these six.</p>
          <div role="group" aria-label="Icon" className="step-row">
            {WALKTHROUGH.icons.map((item) => (
              <button
                key={item}
                type="button"
                aria-pressed={item === name}
                aria-label={item}
                title={item}
                onClick={() => change(setName)(item)}
                className="btn btn-secondary btn-icon pick"
              >
                <StaticIcon nodes={nodes[item]} size={20} />
              </button>
            ))}
          </div>
        </li>
        <li>
          <h3 className="l-h3">
            <span className="step-n">2</span> Tune its motion
          </h3>
          <p>A preset and what starts it. The editor adds springs, easing and two more layers.</p>
          <div className="step-row">
            <Segmented label="Preset" options={PRESET_OPTIONS} value={preset} onChange={change(setPreset)} />
            <Segmented label="Trigger" options={TRIGGER_OPTIONS} value={trigger} onChange={change(setTrigger)} />
          </div>
        </li>
        <li>
          <h3 className="l-h3">
            <span className="step-n">3</span> Install it
          </h3>
          <p>
            The shadcn CLI writes the component into your project and adds motion, its one dependency. Or
            copy the file.
          </p>
        </li>
      </ol>

      <div data-ui className="walk-panel card">
        <div className="walk-preview stage" data-bg="checker">
          <AnimatedIcon
            key={key}
            ref={icon}
            nodes={nodes[name]}
            defaults={config}
            size={72}
            className="walk-icon"
            role="img"
            aria-label={`${name} icon, ${preset} on ${trigger}`}
          />
          <Link href={editorHref(name, config)} prefetch={false} className="link walk-open text-label">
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
                  {setup}
                </code>
              </pre>
            )}
            <pre tabIndex={0} aria-label="Install command" className="walk-code walk-code--cli">
              <code>
                <span className="text-muted" aria-hidden="true">
                  ${" "}
                </span>
                {command}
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
