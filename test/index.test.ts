import { describe, expect, it } from "vitest";

import * as contracts from "../src/index";

const { approvalsRequest, inventoryRequest } = contracts;

describe("the agent contracts", () => {
  it("exports only the agent schemas", () => {
    expect(Object.keys(contracts).sort()).toEqual([
      "approvalsRequest",
      "auditSummary",
      "errorResponse",
      "exactPackage",
      "inventoryRequest",
      "policyResponse",
      "registerInstanceRequest",
      "registerInstanceResponse",
      "unpinnedPackage",
    ]);
  });

  it("turns a raw n8n audit into a summary of risk, title and count", () => {
    const request = inventoryRequest.parse({
      packages: [{ name: "@acme/n8n-nodes-a", version: "1.4.2" }],
      audit: {
        "Credentials Risk Report": {
          risk: "credentials",
          sections: [
            {
              title: "Credentials not used in any workflow",
              location: [{}, {}],
            },
            { title: "Credentials not used recently" },
          ],
        },
      },
    });

    expect(request.audit).toEqual([
      {
        risk: "credentials",
        title: "Credentials not used in any workflow",
        count: 2,
      },
      { risk: "credentials", title: "Credentials not used recently", count: 1 },
    ]);
  });

  it("accepts the empty array n8n prints when the audit finds nothing", () => {
    expect(inventoryRequest.parse({ packages: [], audit: [] }).audit).toEqual(
      [],
    );
  });

  it("rejects a version range, a repeated package and an empty approval", () => {
    expect(
      inventoryRequest.safeParse({
        packages: [{ name: "n8n-nodes-a", version: "^1.0.0" }],
      }).success,
    ).toBe(false);
    expect(
      inventoryRequest.safeParse({
        packages: [
          { name: "n8n-nodes-a", version: "1.0.0" },
          { name: "n8n-nodes-a", version: "1.1.0" },
        ],
      }).success,
    ).toBe(false);
    expect(approvalsRequest.safeParse({ packages: [] }).success).toBe(false);
  });
});
