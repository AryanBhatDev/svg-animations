import { describe, expect, it } from "vitest";
import { type AnimatedIconConfig, defaultConfig, defaultLayer } from "@/lib/config";
import { applyPanelAction, layerFolders, NEW_LAYER, panelAction, RESET_ACTION } from "./panel";

const tuned: AnimatedIconConfig = {
  trigger: "loop",
  style: { size: 48, strokeWidth: 1.5, absoluteStrokeWidth: true, color: "#ff0000" },
  layers: [
    { ...defaultLayer, stagger: 0.2, delay: 0.5, repeat: 2 },
    { ...NEW_LAYER, preset: "rotate", start: "together", delay: 0.3 },
  ],
};

describe("panel reset actions", () => {
  it("Reset to default sits at the top of the panel and restores the default config", () => {
    expect(Object.values(RESET_ACTION)).toEqual([{ type: "action", label: "Reset to default" }]);
    expect(panelAction(Object.keys(RESET_ACTION)[0])).toEqual({ type: "reset" });
    expect(applyPanelAction(tuned, { type: "reset" })).toEqual(defaultConfig);
  });

  it("every layer folder has a Reset layer action", () => {
    const folders = layerFolders(tuned.layers) as Record<string, Record<string, unknown>>;
    expect(folders["Layer 1"].reset).toEqual({ type: "action", label: "Reset layer 1" });
    expect(folders["Layer 2"].reset).toEqual({ type: "action", label: "Reset layer 2" });
    expect(panelAction("Layer 2.reset")).toEqual({ type: "reset-layer", index: 1 });
  });

  it("Reset layer 1 restores the default layer and keeps everything else", () => {
    const next = applyPanelAction(tuned, { type: "reset-layer", index: 0 });
    expect(next).toEqual({ ...tuned, layers: [defaultLayer, tuned.layers[1]] });
  });

  it("a later layer resets to the layer Add layer appends", () => {
    const next = applyPanelAction(tuned, { type: "reset-layer", index: 1 });
    expect(next.layers).toEqual([tuned.layers[0], { ...defaultLayer, preset: "pop", target: "whole", stagger: 0 }]);
  });

  it("add and remove still stack and unstack layers", () => {
    expect(applyPanelAction(tuned, { type: "add" }).layers).toHaveLength(3);
    expect(applyPanelAction(tuned, { type: "remove", index: 0 }).layers).toEqual([tuned.layers[1]]);
  });
});
