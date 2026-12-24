# @nodesentry/agent-contracts

The request and response schemas for the [NodeSentry](https://nodesentry.io) API, as [zod](https://zod.dev) schemas with TypeScript types. NodeSentry looks for risk indicators in n8n community packages.

Use this package to call the API from your own code. To check an n8n from the command line, use the [NodeSentry CLI](https://github.com/nodesentry/cli).

## Install

```sh
npm install @nodesentry/agent-contracts
```

It needs Node.js 22 or later, and zod 4 comes with it.

## Example

Look up a package. This needs no account:

```js
import { packageResponse } from "@nodesentry/agent-contracts";

const response = await fetch(
  "https://api.nodesentry.io/v1/packages/n8n-nodes-globals",
);
if (!response.ok) throw new Error(`The API returned ${response.status}`);

const { name, latestVersion } = packageResponse.parse(await response.json());
console.log(name, latestVersion);
```

```text
n8n-nodes-globals 1.1.0
```

## Schemas

These need no account:

| Route                                               | Schemas                       |
| --------------------------------------------------- | ----------------------------- |
| `GET /v1/packages/:name`                            | `packageResponse`             |
| `GET /v1/packages/:name/versions/:version`          | `versionResponse`             |
| `GET /v1/packages/:name/versions/:version/findings` | `findingsResponse`            |
| `POST /v1/pins`                                     | `pinsRequest`, `pinsResponse` |

These are for a registered n8n instance:

| Route                                      | Schemas                                               |
| ------------------------------------------ | ----------------------------------------------------- |
| `GET /v1/instances/:id/policy`             | `policyResponse`                                      |
| `PUT /v1/instances/:id/inventory`          | `inventoryRequest`                                    |
| `POST /v1/account/instances`               | `registerInstanceRequest`, `registerInstanceResponse` |
| `POST /v1/account/instances/:id/approvals` | `approvalsRequest`                                    |

`errorResponse` covers the errors of the instance routes.

A finding is a signal worth a look, not a verdict. An empty list of findings does not prove that a package is safe. Check `status` first: a version that is not `scanned` has not been analyzed.

## Limits

- This package has schemas only, no API client.
- It is before 1.0, so a minor version can contain a breaking change.

## Contributing and security

See [CONTRIBUTING.md](CONTRIBUTING.md). Report a vulnerability privately, as described in [SECURITY.md](SECURITY.md).

## License

MIT
