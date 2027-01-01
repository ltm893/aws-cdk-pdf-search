"use strict";

/** Projected cost for one Textract text read plus one Nova Lite description. */

export const TEXTRACT_USD_PER_PAGE = 0.0015;
export const NOVA_INPUT_USD_PER_MILLION = 0.06;
export const NOVA_OUTPUT_USD_PER_MILLION = 0.24;
export const NOVA_MAX_EXCERPT_CHARS = 8000;
export const NOVA_MAX_OUTPUT_TOKENS = 120;
export const NOVA_PROMPT = "Write a 1-2 sentence description of this scanned document for a family archive. Mention names, places, dates, and churches when they appear. No preamble, labels, or quotation marks.";

export function currentNovaPrompt() {
  const fromEnv = String(process.env.BEDROCK_PROMPT || "").trim();
  return fromEnv || NOVA_PROMPT;
}

export function estimateTokens(chars) {
  return Math.ceil(Math.max(0, Number(chars) || 0) / 4);
}

export function novaInputTokens(prompt = currentNovaPrompt()) {
  return estimateTokens(String(prompt).length + 2 + NOVA_MAX_EXCERPT_CHARS);
}

export const NOVA_INPUT_TOKENS = novaInputTokens(NOVA_PROMPT);

function roundUsd(amount) {
  return Math.round(amount * 1e6) / 1e6;
}

export function estimateIngestCost(pageCount) {
  const pages = Math.floor(Number(pageCount));
  if (!Number.isFinite(pages) || pages < 1) {
    const err = new Error("pages must be a positive number");
    err.statusCode = 400;
    throw err;
  }
  const textractUsd = roundUsd(pages * TEXTRACT_USD_PER_PAGE);
  const inputTokens = novaInputTokens();
  const novaUsd = roundUsd(
    (inputTokens * NOVA_INPUT_USD_PER_MILLION) / 1e6
    + (NOVA_MAX_OUTPUT_TOKENS * NOVA_OUTPUT_USD_PER_MILLION) / 1e6
  );
  return {
    pages,
    textractUsd,
    novaUsd,
    totalUsd: roundUsd(textractUsd + novaUsd),
    novaInputTokens: inputTokens,
    novaOutputTokens: NOVA_MAX_OUTPUT_TOKENS,
  };
}

export function estimateIngestBatch(items) {
  const rows = (items || []).map((item) => ({
    key: item.key,
    ...estimateIngestCost(item.pages),
  }));
  const pages = rows.reduce((sum, row) => sum + row.pages, 0);
  const textractUsd = roundUsd(rows.reduce((sum, row) => sum + row.textractUsd, 0));
  const novaUsd = roundUsd(rows.reduce((sum, row) => sum + row.novaUsd, 0));
  return {
    items: rows,
    pages,
    textractUsd,
    novaUsd,
    totalUsd: roundUsd(textractUsd + novaUsd),
    rates: {
      textractUsdPerPage: TEXTRACT_USD_PER_PAGE,
      novaInputUsdPerMillion: NOVA_INPUT_USD_PER_MILLION,
      novaOutputUsdPerMillion: NOVA_OUTPUT_USD_PER_MILLION,
      novaInputTokens: NOVA_INPUT_TOKENS,
      novaOutputTokens: NOVA_MAX_OUTPUT_TOKENS,
      novaExcerptChars: NOVA_MAX_EXCERPT_CHARS,
    },
  };
}
