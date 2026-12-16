# The Local Index

Run `node site/serve.mjs` from the repository root. Open [The Local Index](http://127.0.0.1:8612/). No npm install is required.

The page starts with the tier list, then model families and remixes. Its light or dark mode and palette are stored independently. The color selector lives in `palette.js`. Append `?clean=1` for a preview without the selector, or remove the script tag for a build using the default palettes.

## Updating text runs

GitHub Pages publishes the static files in `docs/` from main. After updating the repository CSVs, run `python site/build_data.py` to refresh the shared bundle. Add the exact model reference to `lineage.js` with family, version, size, release type and creator. Unknown builds remain searchable. A build needs both MMLU-Pro and MATH-500 scores for a tier. Register new suites in the bundler and provide guide copy in `guide.js`.

## Size references

`docs/weights.js` lists GGUF bytes by model and format from pinned Unsloth Hugging Face revisions. Sum all shards for each weight file, excluding projectors, draft models and auxiliary files. Count each quant format once. BF16 is the baseline except on gpt-oss, where the original expert weights already use MXFP4. Reference builds are never included in scoring.

## Recorded replies

The site loads `docs/replies.js` only on model profiles. Run `node site/check_replies.mjs` to check all recorded replies and prompt wrappers using the site's own formatter. The **Original text** disclosure and JSON download preserve the unformatted model output.

To regenerate the archive with PyYAML and the original Hearth data, run `python site/import_profiles.py PATH_TO_QA_SUITES PATH_TO_EVALS_SQLITE`. The importer opens SQLite read-only and checks the model digest, question ID, score and timing against the three CSV suites. It also imports complete no-tool BIG-Bench Hard and hard letter-counting runs. These additional results stay separate from the main rankings.

## Adding media

Run `python site/build_data.py` after editing `site/media.json`. Populate the appropriate task array (`generate`, `edit`, `audio`, or `video`) with records shaped like the example below. Store files in `docs/media/` using letters, digits, hyphens and underscores in file names. Use PNG, JPG, WebP, AVIF, MP3, WAV, OGG, MP4 or WebM. Omit `input` for tasks without a source image.

```json
{
  "prompt": "The exact prompt from the run",
  "input": "media/source.png",
  "outputs": [
    {
      "model": "Build identifier",
      "src": "media/result.png",
      "alt": "Description of the output",
      "note": "Observation from the evaluation"
    }
  ]
}
```

The manifest is a preview format. There is no live Hearth connector or cross-task scoring. Keep text accuracy separate from media evaluations.

## Attribution

Dataset credits are in the repository's NOTICE.md and in each guide. KaTeX renders the math as MathML. The bundled KaTeX and font licenses are alongside the assets.
