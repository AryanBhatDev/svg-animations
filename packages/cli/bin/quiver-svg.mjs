#!/usr/bin/env node
import { run } from "../src/cli.mjs";

// `quiver-svg list | head` closes the pipe early: stop quietly, like other CLIs.
process.stdout.on("error", (error) => {
  if (error.code === "EPIPE") process.exit(0);
  throw error;
});

run(process.argv.slice(2)).then(
  (code) => {
    process.exitCode = code;
  },
  (error) => {
    console.error(`quiver-svg: ${error instanceof Error ? error.message : String(error)}`);
    process.exitCode = 1;
  },
);
