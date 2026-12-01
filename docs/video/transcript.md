# Regarder video transcript

Regarder is a reusable, config-driven map viewer for ArcGIS. The name is French for "to look at." I
built it so you can point a single JSON file at your layers and have a finished viewer: a map, a
layer list, search, selection, export, and print. It is written in TypeScript on the ArcGIS Maps SDK
for JavaScript, and it is public on GitHub under an MIT license.

Here is the problem it solves. GIS teams often rebuild a one-off web map for every project. Each
viewer starts from scratch: a new page, a new set of widgets, another round of sign-in work, and
another deployment. Regarder turns that into configuration. There is no backend. A new deployment is
a new config file.

Here is how you use it, step by step.

First, you clone the repository and install it. You need Node.js 20 or newer. Run npm install, then
npm run dev, and open the local address Vite prints. Two public examples ship with the repo, with no
login required. You can switch between a United States reference map and a natural-hazards map from
the header.

Second, you make it yours. Copy the example configuration to public/config.json and edit it. That
file describes the title, the portal, the basemap, the extent, and every layer. You can add a
feature service, a map image service, vector tiles, a web map, GeoJSON, or a CSV. Per layer, you set
visibility, a definition query, popup fields, and the attributes that can be exported. Refresh the
browser to pick up the changes.

Third, you set up sign-in when the data is not public. Regarder supports a public mode, ArcGIS
OAuth, and Integrated Windows Authentication. If your organization uses SAML, you do not add a SAML
library. The portal is the authorization server, and its login sends the user to that identity
provider. Regarder starts the portal's OAuth flow and receives an ArcGIS token. Put the client ID in
the config or in an environment variable. Do not put a client secret in the site.

Fourth, you use the tools. You can select by click, rectangle, or lasso, or by an attribute query.
Results are highlighted and listed in a table. Export the selection, or the whole filtered layer, to
CSV and GeoJSON in the browser. When the service supports it, you can also request a shapefile or a
geodatabase. Print uses a configurable print service. Search, a legend, and a basemap gallery are
included, and the layout works on a desktop and on a phone.

Fifth, you deploy it. Run npm run build, and you get a static site. The public demo is already on
GitHub Pages. For a private map, build with your own config present, or generate that file in CI
from a secret store. Tokens stay in the user's browser.

If you want to try it, open the live demo, or clone the repository and follow the README. Issues and
contributions are welcome. Regarder lives at github.com/hplendl/regarder.
