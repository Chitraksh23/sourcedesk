# SourceDesk

[Open the demo](https://chitraksh23.github.io/sourcedesk/)

SourceDesk is a browser-based knowledge assistant for searching workplace documents with local embeddings, hybrid retrieval, reranking and verifiable citations. Six fictional company documents are included. The demo requires no API key or paid service.

## Run it

Extract the ZIP. On Windows double-click **Start SourceDesk.cmd** with Python 3.10 or newer installed. On macOS or Linux run `python3 launch.py`. Keep the terminal open. The launcher starts a loopback HTTP server on a free port. For hosting, serve the contents of dist/ on a static site over HTTPS. Serve .mjs files as JavaScript and .wasm as application/wasm. Opening the HTML through file:// will not work.

## Demo

1. Select **How many vacation days can I carry over?**. The fictional policy allows 5 days. Click the cited passage to review its March expiry date.
2. Ask **What is the parking fee?**. Expect an insufficient evidence message.
3. Open **Evaluation** and run the 30 questions. Download the JSON results to inspect each source ID.
4. Choose **Add documents** to replace the demo with your own files. Scope a question to a single file, inspect the highlighted page, and save the answer with its evidence.
5. Optionally enable **Use Qwen** before asking. The first use downloads about 800 MB of model files from Hugging Face. The model runs locally and may be slow on CPU. An unavailable model or invalid quote triggers an explicit source-text fallback.

## Architecture

- files.mjs reads text-based PDFs by page, Word and text files by paragraph, and CSV or Excel files by row. The first spreadsheet row supplies headers. Use UTF-8 text. Only the first Excel sheet is processed.
- search.mjs divides text into 115-word passages with 25 words of overlap, preserving page and section metadata. A Web Worker builds an in-memory BM25 index and 384-dimensional normalized MiniLM embeddings.
- The worker combines lexical and cosine search with reciprocal rank fusion. A feature-based reranker weighs similarity, term coverage, ordered pairs and fused rank. It retains up to three passages above heuristic thresholds. Weak evidence can lead to an abstention.
- The default response quotes the top passage. Optional Qwen retrieval-augmented generation selects a numbered sentence from the top-ranked passage after a term-coverage check. Additional passages are marked as related for manual review. The app copies the source text and attaches the matching citation. When only one sentence qualifies, it is highlighted directly. The full top passage stays visible even if the highlight misses context. A validator requires each generated line to occur verbatim in its indicated source and checks the citation number. This prevents unsupported wording from being displayed as a verified quote. It does not guarantee relevance or truth. Inspect the source before relying on any answer.

## Reproduce the evaluation

The browser evaluation uses a fixed fictional dataset regardless of the user's active library. For the Node version use Node 22+ and run `npm ci --ignore-scripts` followed by `npm test`. Tests use the bundled MiniLM weights and include negative citation checks.

| Metric | Local result |
| --- | --- |
| BM25 first passage correct | 22 of 24 |
| Hybrid first passage correct | 24 of 24 |
| Hybrid recall at 3 | 24 of 24 |
| Out-of-scope questions declined | 6 of 6 |

This is a small regression suite on synthetic policies. There is no held-out accuracy or production-scale claim. Results measure retrieval and abstention, not generative model quality.

## Boundaries and privacy

SourceDesk is a single-session portfolio demo. Documents and queries remain in browser memory and refresh clears the library. Downloaded models can remain in cache. The static host receives normal asset requests. Qwen downloads expose ordinary network metadata to Hugging Face. No shared index, user management, role permissions, OCR or external document connectors are configured. Use only trusted files. This demo is not approved for confidential company records.

Limit each import to 20 files and 10 MB per file. The text limit is 350,000 characters per file, 150 pages per PDF and 600 passages across the library. English works best. Numerical aggregation and complex table reconstruction are outside the scope.

## Dependencies and attribution

Bundled assets include Transformers.js 3.7.6, ONNX Runtime Web, the [quantized MiniLM model](https://huggingface.co/Xenova/all-MiniLM-L6-v2), PDF.js 5.4.624, Mammoth 1.11.0, Papa Parse 5.5.3 and read-excel-file 5.8.8. License files are included alongside the assets. Optional [Qwen2.5-0.5B-Instruct q4](https://huggingface.co/onnx-community/Qwen2.5-0.5B-Instruct) weights are downloaded on request.

## Publishing

GitHub Pages serves the bundled files in `dist/`. Push changes to that folder on `main` to redeploy automatically. To deploy again manually, open **Actions**, select **Publish GitHub Pages** and choose **Run workflow**.
