// A page that sets its own `openGraph` (pageMetadata) no longer inherits the
// root's file-based image, so /icons names the site's image itself. Icon pages
// keep their own ((editor)/[name]/opengraph-image.tsx).
export { alt, contentType, default, size } from "../opengraph-image";
