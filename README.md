# Unstructured Korean Data to JSON API

A premium, high-performance API for converting unstructured Korean text (receipts, business information, memos, etc.) into structured JSON objects.

## Features

- **Zero-Cost Architecture**: Powered by Cloudflare Workers AI (Llama-3-8b-instruct).
- **Korean Specific Post-processing**: Automated formatting for Business Registration Numbers and Monetary values.
- **Embedded OCR**: Client-side OCR using Tesseract.js for zero server-side processing costs.
- **Ultra-low Latency**: Integrated infrastructure on Cloudflare network.

## Deployment

1. Install dependencies:
   ```bash
   npm install
   ```

2. Deploy to Cloudflare Workers:
   ```bash
   npm run deploy
   ```

## API Specification

The API follows the OpenAPI 3.0 specification. You can find the full spec in `openapi.yaml`.

---
Built for the B2B API Marketplace on RapidAPI.
