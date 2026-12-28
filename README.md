# Wind Ads

Website for Wind Ads, a growth marketing agency in Perinthalmanna, Kerala. The landing page is one screen with an animated photo, a headline and contact links. Services, About and Contact are separate pages.

## Run locally

Open `index.html` in your browser, or run `python -m http.server 8000` from the project directory and visit [localhost:8000](http://localhost:8000). The site uses HTML, CSS and plain JavaScript, with no build step or external dependencies.

## Update the site

- `index.html` holds the copy, links, contact details and search metadata.
- `services.html`, `about.html` and `contact.html` share `css/pages.css`. `js/look.js` applies the colour choice made on the landing page, `js/about.js` moves the ball along the line, and `js/contact.js` turns the form into an email draft.
- `css/style.css` holds the landing page layout. `[data-look="mono"]` turns the colour photo black and white.
- `js/hero.js` animates the photo with WebGL, plays an animation on the white light like a curved outdoor LED screen, and runs the black and white or colour switch. Without WebGL the still photo shows.
- `assets/hero/horizon-flow.png` tells the animation which way the light runs. It only fits `horizon.webp`.
- `assets/clients` holds the client logos. `assets/wind-ads.svg` is the site icon.
- The fonts are Geist and Geist Mono, under the licence in `assets/fonts/OFL.txt`.

## Contact

- Email [windadsdigital@gmail.com](mailto:windadsdigital@gmail.com)
- Phone [+91 85908 11026](tel:+918590811026)
- Phone [+91 85890 36673](tel:+918589036673)
- Instagram [@wind_ads](https://www.instagram.com/wind_ads/)
