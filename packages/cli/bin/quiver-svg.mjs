#!/usr/bin/env node
import { run } from "../src/cli.mjs";

run(process.argv.slice(2)).then(
  (code) => {
    process.exitCode = code;
  },
  (error) => {
    console.error(`quiver-svg: ${error instanceof Error ? error.message : String(error)}`);
    process.exitCode = 1;
  },
);
