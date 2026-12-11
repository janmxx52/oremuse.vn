# Image replacements

Runway and product artwork is configured in `src/data/lookbook.ts`. Replace a model or product `image` value with a public path, for example `/images/models/model-15.png` or `/images/products/feather-jacket.png`.

Model images should be transparent PNG or WebP full-body cutouts. Product images should be portrait cutouts on transparent or pale backgrounds. An empty `image` value uses the built-in neutral silhouette placeholder.

Image folders are grouped by use: `models`, `products`, `editorial`, `collections`, and `icons`.
