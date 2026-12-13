"use client";
import { createStoredPreference } from "@/lib/stored-preference";
import { PACKAGE_MANAGERS, type PackageManager } from "./index";

// The package manager is a visitor preference shared by every command on the
// site (the editor's install tabs and the landing walkthrough).
const packageManager = createStoredPreference<PackageManager>("quiver:package-manager", PACKAGE_MANAGERS, "npm");

export const setPackageManager = packageManager.set;

/** The visitor's package manager (npm in the server render, until hydration). */
export const usePackageManager = packageManager.use;
