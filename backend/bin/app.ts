#!/usr/bin/env node
import "source-map-support/register";
import * as cdk from "aws-cdk-lib";
import { PdfSearchStack } from "../lib/pdf-search-stack";
import { resolveDescribePrompt, resolveExtractsBucket } from "../lib/baseId.cjs";
import { withBaseId } from "./baseConfig";
import { config as localConfig } from "./config";

const withId = withBaseId(localConfig);
const local = localConfig as typeof localConfig & {
  extractsBucket?: string;
  describePrompt?: string;
};
const config = {
  ...withId,
  extractsBucket: resolveExtractsBucket(withId.id, local.extractsBucket),
  describePrompt: resolveDescribePrompt(local.describePrompt),
};

const app = new cdk.App();
const stackName = `PdfSearchStack-${config.id}`;

const pdfSearchClientId = process.env.PDF_SEARCH_CLIENT_ID || undefined;
const pdfSearchApiLogicalId = process.env.PDF_SEARCH_API_LOGICAL_ID || undefined;

new PdfSearchStack(app, stackName, {
  config,
  pdfSearchClientId,
  pdfSearchApiLogicalId,
  env: {
    account: process.env.CDK_DEFAULT_ACCOUNT,
    region: config.awsRegion,
  },
});
