import { describe, expect, it } from "vitest";

import * as contracts from "../src/index";

const { approvalsRequest, inventoryRequest } = contracts;

describe("the agent contracts", () => {
  it("exports only the agent schemas", () => {
    expect(Object.keys(contracts).sort()).toEqual([
      "LEFT_OUT_REASONS",
      "agentProblem",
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

  it("accepts an inventory from an agent that reports no problems", () => {
    expect(
      inventoryRequest.parse({
        packages: [{ name: "n8n-nodes-a", version: "1.0.0" }],
      }).problems,
    ).toBeUndefined();
  });

  it("accepts each kind of agent problem", () => {
    const problems = [
      {
        kind: "pin_left_out",
        name: "n8n-nodes-a",
        version: "1.0.0",
        reason: "checksum_mismatch",
        at: "2026-12-18T10:00:00.000Z",
      },
      { kind: "start_failed", at: "2026-12-18T10:00:00Z" },
      { kind: "install_unverified", at: "2026-12-18T12:00:00+02:00" },
    ];

    expect(inventoryRequest.parse({ packages: [], problems }).problems).toEqual(
      problems,
    );
  });

  it("rejects an unknown problem, a left-out pin without a reason or with a version range, and a time that is not ISO 8601", () => {
    for (const problem of [
      {
        kind: "pin_left_out",
        name: "n8n-nodes-a",
        version: "^1.0.0",
        reason: "not_installed",
        at: "2026-12-18T10:00:00Z",
      },
      { kind: "disk_full", at: "2026-12-18T10:00:00Z" },
      {
        kind: "pin_left_out",
        name: "n8n-nodes-a",
        version: "1.0.0",
        at: "2026-12-18T10:00:00Z",
      },
      { kind: "start_failed", at: "yesterday" },
    ]) {
      expect(
        inventoryRequest.safeParse({ packages: [], problems: [problem] })
          .success,
      ).toBe(false);
    }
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
