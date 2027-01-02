# Mindspeck

The website at [mindspeck.com](https://mindspeck.com). The app itself is in [goonsn/mindspeck](https://github.com/goonsn/mindspeck).

Plain files, no build step. The name and the download links are in `js/config.js`.

`js/main.js` draws the dots and follows the scrolling. `js/motion.js` lets words and pictures arrive, with GSAP 3.15.1 from `js/gsap` (its licence is there too). The page also works without it.

With every release: change the version and the sizes in `js/config.js` and `index.html`, add the news to `new.html`, and check that every sentence is still true for the version that is out.
