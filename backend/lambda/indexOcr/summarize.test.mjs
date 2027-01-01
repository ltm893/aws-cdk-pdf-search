import { test } from "node:test";
import assert from "node:assert/strict";
import { mockClient } from "aws-sdk-client-mock";
import { BedrockRuntimeClient, ConverseCommand } from "@aws-sdk/client-bedrock-runtime";
import { EMPTY_OCR_DESCRIPTION } from "./vocab.mjs";

process.env.AWS_REGION = "us-east-1";
process.env.AWS_ACCESS_KEY_ID = "AKIATEST";
process.env.AWS_SECRET_ACCESS_KEY = "wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY";
delete process.env.AWS_PROFILE;
delete process.env.AWS_SESSION_TOKEN;
process.env.AWS_EC2_METADATA_DISABLED = "true";

const bedrockMock = mockClient(BedrockRuntimeClient);
const { summarizeText } = await import("./summarize.mjs");

test("short OCR text keeps the empty description and does not call Bedrock", async () => {
  bedrockMock.reset();
  const description = await summarizeText("  baptism  ");
  assert.equal(description, EMPTY_OCR_DESCRIPTION);
  assert.equal(await summarizeText(""), EMPTY_OCR_DESCRIPTION);
  assert.equal(bedrockMock.commandCalls(ConverseCommand).length, 0);
});

test("BEDROCK_PROMPT is sent with the OCR excerpt", async () => {
  bedrockMock.reset();
  process.env.BEDROCK_PROMPT = "Write a 1-2 sentence description of this scanned document.";
  bedrockMock.on(ConverseCommand).resolves({
    output: { message: { content: [{ text: "A scanned page of names and dates." }] } },
  });
  const text = "Baptism of John Smith at Chester in 1892, recorded in the parish register with the parents named.";
  const description = await summarizeText(text);
  assert.equal(description, "A scanned page of names and dates.");
  const sent = bedrockMock.commandCalls(ConverseCommand)[0].args[0].input.messages[0].content[0].text;
  assert.match(sent, /^Write a 1-2 sentence description of this scanned document\./);
  assert.match(sent, /Baptism of John Smith/);
  delete process.env.BEDROCK_PROMPT;
});
