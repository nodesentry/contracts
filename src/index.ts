import { z } from "zod";

const MAX_PACKAGES = 100;
const MAX_AUDIT_SECTIONS = 200;
const MAX_PROBLEMS = 100;
const PACKAGE_NAME = /^(?:@[^/]+\/)?[^/@.][^/]*$/;
const EXACT_VERSION =
  /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/;

export const exactPackage = z.object({
  name: z.string().regex(PACKAGE_NAME, "not an npm package name"),
  version: z.string().regex(EXACT_VERSION, "not an exact version"),
});

const exactPackages = z
  .array(exactPackage)
  .max(MAX_PACKAGES)
  .refine(
    (packages) =>
      new Set(packages.map(({ name }) => name)).size === packages.length,
    "each package name at most once",
  );

export const auditSummary = z.array(
  z.object({ risk: z.string(), title: z.string(), count: z.number().int() }),
);

const auditReport = z.object({
  risk: z.string().max(50),
  sections: z
    .array(
      z.object({
        title: z.string().max(200),
        location: z.array(z.unknown()).optional(),
      }),
    )
    .max(MAX_AUDIT_SECTIONS),
});

const n8nAudit = z
  .union([z.array(z.never()).max(0), z.record(z.string(), auditReport)])
  .transform((audit): z.infer<typeof auditSummary> =>
    Object.values(audit).flatMap(({ risk, sections }) =>
      sections.map(({ title, location }) => ({
        risk,
        title,
        count: location?.length ?? 1,
      })),
    ),
  );

export const registerInstanceRequest = z.object({
  name: z.string().trim().min(1).max(100),
});

export const registerInstanceResponse = z.object({
  id: z.string(),
  token: z.string(),
});

export const LEFT_OUT_REASONS = [
  "no_checksum",
  "checksum_mismatch",
  "registry_unreachable",
  "not_installed",
] as const;

const problemTime = z.iso.datetime({ offset: true });

export const agentProblem = z.discriminatedUnion("kind", [
  exactPackage.extend({
    kind: z.literal("pin_left_out"),
    reason: z.enum(LEFT_OUT_REASONS),
    at: problemTime,
  }),
  z.object({ kind: z.literal("start_failed"), at: problemTime }),
  z.object({ kind: z.literal("install_unverified"), at: problemTime }),
]);

export const inventoryRequest = z.object({
  packages: exactPackages,
  audit: n8nAudit.optional(),
  problems: z.array(agentProblem).max(MAX_PROBLEMS).optional(),
});

export const unpinnedPackage = z.discriminatedUnion("status", [
  z.object({
    status: z.literal("not_tracked"),
    name: z.string(),
    version: z.string().nullable(),
  }),
  z.object({
    status: z.literal("no_integrity"),
    name: z.string(),
    version: z.string(),
  }),
  z.object({
    status: z.literal("unpublished"),
    name: z.string(),
    version: z.string(),
  }),
]);

export const policyResponse = z.object({
  pins: z.array(
    z.object({ name: z.string(), version: z.string(), checksum: z.string() }),
  ),
  unpinned: z.array(unpinnedPackage),
});

export const approvalsRequest = z.object({
  packages: exactPackages.min(1),
});

export const errorResponse = z.object({
  error: z.enum([
    'not_found',
    'invalid_request',
    'unauthorized',
    'license_inactive',
    'instance_limit',
  ]),
});

const versionStatus = z.enum(["pending", "scanned", "skipped", "failed"]);

export const finding = z.object({
  ruleId: z.string().min(1),
  category: z.enum(["risk-indicator", "vulnerable", "hygiene", "info"]),
  severity: z.union([
    z.literal(1),
    z.literal(2),
    z.literal(3),
    z.literal(4),
    z.literal(5),
  ]),
  file: z.string().nullable(),
  line: z.number().int().positive().nullable(),
  evidence: z.string().nullable(),
  details: z.record(z.string(), z.unknown()).optional(),
});

export const archiveSummary = z.object({
  complete: z.boolean(),
  entries: z.number().int().nonnegative(),
  unpackedBytes: z.number().int().nonnegative(),
  retainedBytes: z.number().int().nonnegative(),
  skipped: z.array(
    z.object({
      path: z.string(),
      reason: z.enum([
        "symlink",
        "hardlink",
        "special",
        "unsafe_path",
        "duplicate",
        "oversize_file",
        "retain_budget",
      ]),
    }),
  ),
});

const unpublishedAt = z.string().nullable().default(null);

export const packageResponse = z.object({
  name: z.string(),
  latestVersion: z.string(),
  versions: z.array(
    z.object({
      version: z.string(),
      firstSeenAt: z.string(),
      status: versionStatus,
      scannedAt: z.string().nullable(),
      unpublishedAt,
    }),
  ),
});

const versionBase = z.object({
  name: z.string(),
  version: z.string(),
  integrity: z.string().nullable(),
  firstSeenAt: z.string(),
  unpublishedAt,
});

export const versionResponse = z.discriminatedUnion("status", [
  versionBase.extend({ status: z.literal("pending") }),
  versionBase.extend({
    status: z.enum(["skipped", "failed"]),
    reason: z.string(),
    scannedAt: z.string(),
  }),
  versionBase.extend({
    status: z.literal("scanned"),
    scannedAt: z.string(),
    analyzerVersion: z.number().int().positive(),
    publisher: z.string().nullable(),
    hosts: z.array(z.string()),
    credentialTypes: z.array(z.string()),
    installScriptHooks: z.array(z.string()),
    archive: archiveSummary,
  }),
]);

export const findingsResponse = z.object({
  name: z.string(),
  version: z.string(),
  status: versionStatus,
  analyzerVersion: z.number().int().positive().nullable(),
  findings: z.array(finding),
});

export const pinsRequest = z.object({
  packages: z
    .array(
      exactPackage.extend({
        version: exactPackage.shape.version.nullable(),
      }),
    )
    .min(1)
    .max(MAX_PACKAGES),
});

export const pinsResponse = z.object({
  pins: z.array(
    z.discriminatedUnion("status", [
      z.object({
        status: z.literal("found"),
        name: z.string(),
        version: z.string(),
        integrity: z.string(),
        analysis: versionStatus,
        pickedLatest: z.boolean(),
        vetted: z.boolean(),
      }),
      ...unpinnedPackage.options,
    ]),
  ),
});

export type ExactPackage = z.infer<typeof exactPackage>;
export type AuditSummary = z.infer<typeof auditSummary>;
export type RegisterInstanceRequest = z.infer<typeof registerInstanceRequest>;
export type RegisterInstanceResponse = z.infer<typeof registerInstanceResponse>;
export type InventoryRequest = z.input<typeof inventoryRequest>;
export type AgentProblem = z.infer<typeof agentProblem>;
export type LeftOutReason = (typeof LEFT_OUT_REASONS)[number];
export type UnpinnedPackage = z.infer<typeof unpinnedPackage>;
export type PolicyResponse = z.infer<typeof policyResponse>;
export type ApprovalsRequest = z.infer<typeof approvalsRequest>;
export type ErrorResponse = z.infer<typeof errorResponse>;
export type Finding = z.infer<typeof finding>;
export type PackageResponse = z.infer<typeof packageResponse>;
export type VersionResponse = z.infer<typeof versionResponse>;
export type FindingsResponse = z.infer<typeof findingsResponse>;
export type PinsRequest = z.infer<typeof pinsRequest>;
export type PinsResponse = z.infer<typeof pinsResponse>;
