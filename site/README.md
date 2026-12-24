# The Local Index

Run `node site/serve.mjs` from the repository root. Open [The Local Index](http://127.0.0.1:8612/). No npm install is required.

The page starts with the tier list, then model families and remixes. Its light or dark mode and palette are stored independently. The color selector lives in `palette.js`. Append `?clean=1` for a preview without the selector, or remove the script tag for a build using the default palettes.

## Updating text runs

GitHub Pages publishes the static files in `docs/` from main. After updating the repository CSVs, run `python site/build_data.py` to refresh the shared bundle. Add the exact model reference to `lineage.js` with family, version, size, release type and creator. Unknown builds remain searchable. A build needs both MMLU-Pro and MATH-500 scores for a tier. Register new suites in the bundler and provide guide copy in `guide.js`.

`docs/studies.js` holds the pages for the smaller tests in `thinking/`, `qwen-3.8-vs-3.6/` and `ocr/`. The build bundles their CSVs too.

## Size references

`docs/weights.js` lists GGUF bytes by model and format from pinned Unsloth Hugging Face revisions. Sum all shards for each weight file, excluding projectors, draft models and auxiliary files. Count each quant format once. BF16 is the baseline except on gpt-oss, where the original expert weights already use MXFP4. Reference builds are never included in scoring.

## Recorded replies

The site loads `docs/replies.js` only on model profiles. Run `node site/check_replies.mjs` to check all recorded replies and prompt wrappers using the site's own formatter. The **Original text** disclosure and JSON download preserve the unformatted model output.

To regenerate the archive with PyYAML and the original Hearth data, run `python site/import_profiles.py PATH_TO_QA_SUITES PATH_TO_EVALS_SQLITE`. The importer opens SQLite read-only and checks the model digest, question ID, score and timing against the five CSV suites. It also imports complete no-tool BIG-Bench Hard and hard letter-counting runs. These additional results stay separate from the main rankings.

## Adding media

Run `python site/build_data.py` after editing `site/media.json`. Populate the appropriate task array (`generate`, `edit`, `audio`, or `video`) with records shaped like the example below. Store files in `docs/media/` using letters, digits, hyphens and underscores in file names. Use PNG, JPG, WebP, AVIF, MP3, WAV, OGG, MP4 or WebM. Omit `input` for tasks without a source image.

```json
{
  "id": "fox-scarf",
  "prompt": "The exact prompt from the run",
  "input": "media/source.webp",
  "outputs": [
    {
      "model": "Setup name",
      "src": "media/result.webp",
      "note": "Optional observation"
    }
  ]
}
```

For `generate`, each `id` must exist in `images/prompts.csv` and each `model` in `images/results.csv`. The build adds the prompt group, time and checks from there. For the other tasks, add `seconds`, `passed` and `checks` to an output by hand. Video outputs also take `width`, `height`, `fps` and an optional `poster` picture. Give every clip in an entry the same length where possible, because one timeline drives them all.

## Updating the lineup

Edit `lineup.csv` and run `python site/build_data.py`. `kind` is `text`, `image`, `video`, `lora` or `reading`. `status` is `running`, `partial`, `queued`, `considering` or `published`. A `running` row also needs a source link and `progress`, written as `label done/total` and separated by semicolons. `results` is an optional link to a page on the site.

The manifest is a preview format. There is no live Hearth connector or cross-task scoring. Keep text accuracy separate from media evaluations.

## Attribution

Dataset credits are in the repository's NOTICE.md and in each guide. KaTeX renders the math as MathML. The bundled KaTeX and font licenses are alongside the assets.
