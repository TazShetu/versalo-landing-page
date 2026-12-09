# Versalo landing page

A one-page landing page for Versalo, a fictional app that translates Shopify stores into 30 languages in one click.

It is plain HTML, CSS and JavaScript, with no build step, no frameworks and no requests to outside servers. The fonts are self-hosted.

![Versalo: Sell in 30 languages by Friday](assets/og-image.png)

## What's on the page

- **Hero** with the headline and an interactive product page preview. Visitors switch it between English, French, German, Spanish and Japanese.
- **Language list** with 10 featured languages and a control that shows all 30. It works without JavaScript.
- **Three benefit blocks**: one-click translation, localized URLs and search metadata, automatic catalog sync.
- **Pricing card** for the Starter plan at $19/month.
- **Signup form** that checks the name and email next to each field and shows a success message without reloading the page.
- **Link previews**: Open Graph and Twitter card tags with a 1200×630 image.

The layout is mobile-first and doesn't scroll sideways on screens 320px wide or wider.

## Run it locally

You don't need to install or build anything. Serve the folder with any static web server, for example:

```sh
python -m http.server 8000
```

Then open <http://localhost:8000>.

## Project structure

```text
index.html          Page content and metadata
styles.css          All styles (mobile-first)
script.js           Signup form and language preview
_headers            Security and caching headers (Cloudflare Pages and Netlify)
assets/
  favicon.svg               Site icon
  favicon.ico               Same icon for browsers that ignore SVG icons
  apple-touch-icon.png      Home screen icon for iPhone and iPad
  og-image.png              Link preview image (1200×630)
  carafe-product.webp       Product photo in the hero preview
  carafe-product-2x.webp    Same photo for high-resolution screens
  fonts/                    Bricolage Grotesque and Figtree, with their licenses
```

## How it works

- **Page address.** The canonical link and the `og:url`, `og:image` and `twitter:image` tags in `index.html` use the full address `https://versalo-aqq.pages.dev`. They must match the address the page is served from.
- **Signup form.** The form checks the name and email in the browser and shows a success message. Versalo is fictional, so the form is a demo: it doesn't send the name or email anywhere, and no email goes out.
- **Analytics.** Each new signup pushes `{event: "generate_lead", plan: "starter"}` to `window.dataLayer`, once per email address. The page doesn't load a tag manager.
- **Security.** `index.html` sets a Content Security Policy that only allows the page's own files. On Cloudflare Pages and Netlify, `_headers` also stops other sites from showing the page inside a frame. To add an outside script such as a tag manager, allow its address in the policy first.

## License

The code and original artwork are released under the [MIT License](LICENSE), Copyright (c) 2026 Tanmoon Taz. This covers `index.html`, `styles.css`, `script.js`, `assets/favicon.svg`, `assets/favicon.ico`, `assets/apple-touch-icon.png` and `assets/og-image.png`, except the carafe photo inside it.

The MIT License does not cover:

- **Fonts** in `assets/fonts/`: Bricolage Grotesque and Figtree are licensed under the SIL Open Font License 1.1. See the `OFL-*.txt` files next to the fonts.
- **Carafe photo** in `assets/carafe-product.webp`, `assets/carafe-product-2x.webp` and inside `assets/og-image.png`: from Gemini Neon, used under its terms.
