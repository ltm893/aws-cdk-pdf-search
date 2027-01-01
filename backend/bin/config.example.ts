// backend/bin/config.example.ts
// Copy to config.ts and fill in your values. config.ts is gitignored.
//
//   cp backend/bin/config.example.ts backend/bin/config.ts

export const config = {
  // id is read from the sibling aws-cdk-cognito-s3-base/base/bin/config.ts.
  // Set id here only to keep an already-deployed stack name.

  awsRegion: "us-east-1",

  // Cognito User Pool ID — from aws-cdk-cognito-s3-base base_outputs.json
  userPoolId: "us-east-1_XXXXXXXXX",

  // Archive PDFs (BOX001/file.pdf). deploy.sh creates {id}-pdf-docs when it is missing.
  // The stack imports this bucket and does not delete it. Dropbox lists {id}-private.
  docsBucket: "your-id-here-pdf-docs",

  // Page extracts. Set this before the first deploy. A bucket name cannot change later.
  // An existing stack that already created {id}-ancestry-extracts must keep that name.
  extractsBucket: "your-id-here-pdf-extracts",

  // Bedrock prompt for the short description stored after OCR.
  describePrompt: "Write a 1-2 sentence description of this scanned document. Mention names, places, and dates when they appear. No preamble, labels, or quotation marks.",
};
