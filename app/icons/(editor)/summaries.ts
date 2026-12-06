// The editor's icon list data: every icon's summary (name, search terms,
// still art), in one static JSON file prerendered at build
// (./summaries.json/route.ts), fetched once per page load (sidebar.tsx).
//
// It used to come down in the editor layout's RSC payload. A switch between
// icons can need the whole route's payload rather than only the page segment
// (once the route's App Shell is cached, Next serves a later switch with a
// navigation request, and a fully static route answers it with the full
// prerendered payload), so 300 icons' art rode along on every switch: 31 KB
// gzip each. Out of the payload, a switch carries only the open icon.
export const SUMMARIES_PATH = "/icons/summaries.json";
