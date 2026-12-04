import prettier from "gulp-prettier";
import pkg from "gulp";
import replace from 'gulp-replace';
import sharp from "sharp";
import { cp, mkdir, readdir, readFile, writeFile } from "node:fs/promises";
// css
import postcss from "gulp-postcss";
import autoprefixer from "autoprefixer";
import cssnano from "cssnano";
// js
import eslint from "gulp-eslint-new";
import terser from "gulp-terser";

const { series, parallel, src, dest } = pkg;

// make sure js uses single quotes sprinkle with eslint and js use double space
export default function clean() {
  return src("app/js/*.js")
    .pipe(prettier({ singleQuotes: true }))
    .pipe(dest((file) => file.base))
}

// lint the js file
function validate () {
  return src("app/js/*.js")
    .pipe(eslint())
    .pipe(eslint.format())
    .pipe(eslint.failAfterError())
}

// update css and js folder locations
function html() {
  return src("index.html")
    .pipe(replace("app/js/main.js", "js/main.js"))
    .pipe(replace("app/css/styles.css", "css/styles.css"))
    .pipe(dest("dist/"))
}

// improve browser support and minify
function css() {
  return src("app/css/styles.css", { sourcemaps: true })
    .pipe(postcss([autoprefixer(), cssnano()]))
    .pipe(dest("dist/css", { sourcemaps: "." }))
}

// lets take terser and minify the js
function javascript() {
  return src("app/js/*.js", { sourcemaps: true })
    .pipe(terser())
    .pipe(dest("dist/js", { sourcemaps: "." }))
}

// copy images, re-encoding jpegs with mozjpeg when that makes them smaller
async function minifyImages() {
  await mkdir("dist/images", { recursive: true });
  for (const entry of await readdir("images", { withFileTypes: true })) {
    const from = `images/${entry.name}`;
    const to = `dist/images/${entry.name}`;
    if (entry.isDirectory()) {
      continue;
    } else if (/\.jpe?g$/i.test(entry.name)) {
      const original = await readFile(from);
      const optimised = await sharp(original).jpeg({ quality: 80, mozjpeg: true }).toBuffer();
      await writeFile(to, optimised.length < original.length ? optimised : original);
    } else {
      await cp(from, to);
    }
  }
}

// build the site
export const build = parallel(series(clean, validate, css, javascript, html), minifyImages);
