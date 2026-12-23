
import { jsonObjectSchema, tool, type JsonObject } from "@future-agi/omega-core";
import type { Issue } from "./scripts/scanner.js";
import type { FixerInput } from "./scripts/darkforge-fixer.js";

function toJsonObject(value: object): JsonObject {
  return JSON.parse(JSON.stringify(value)) as JsonObject;
}

function isIssue(value: unknown): value is Issue {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }

  const issue = value as Record<string, unknown>;

  return (
    typeof issue.file === "string" &&
    typeof issue.line === "number" &&
    ["TODO", "FIXME", "duplicate"].includes(String(issue.type)) &&
    typeof issue.message === "string" &&
    typeof issue.evidence === "string" &&
    ["Critical", "High", "Medium", "Low"].includes(String(issue.severity)) &&
    typeof issue.priority === "number" &&
    typeof issue.reason === "string" &&
    (issue.suggestedFix === undefined ||
      typeof issue.suggestedFix === "string")
  );
}

const scaffoldToolInput = jsonObjectSchema({}, {
  additionalProperties: true,
  description: "Scaffolded tool input. Replace with a stricter schema before production."
});

export const scaffoldTools = [
  tool({
    name: "darkforge_scout",
    description: "Scan repo for prioritized issues (DARKFORGE SCOUT).",
    inputSchema: jsonObjectSchema({}, {
      additionalProperties: true,
      description: "No input for SCOUT."
    }),
    async execute(input, context) {
      const runScout = (await import("./scripts/darkforge-scout.js")).default;
      const result = await runScout();
      return toJsonObject(result);
    }
  }),

  tool({
    name: "darkforge_fixer",
    description: "Propose and safely apply fixes with approval (DARKFORGE FIXER).",
    inputSchema: jsonObjectSchema({
      issues: { type: "array" },
      approval: { type: "boolean" },
      runId: { type: "string", optional: true },
      baseDir: { type: "string", optional: true }
    }, {
      required: ["issues", "approval"]
    }),
    async execute(input, context) {
      if (
        !Array.isArray(input.issues) ||
        typeof input.approval !== "boolean"
      ) {
        throw new Error("Invalid FIXER input.");
      }

      const validatedIssues: Issue[] = [];
      let autoApprovalSafe = true;
      let escalateRequired = false;

      for (const item of input.issues) {
        if (!isIssue(item)) {
          throw new Error("Invalid issue format received by FIXER.");
        }
        // Approve only low/medium; escalate or require manual for high/critical
        if (item.severity === "Critical" || item.severity === "High") {
          autoApprovalSafe = false;
          escalateRequired = true;
        }
        validatedIssues.push({
          file: item.file,
          line: item.line,
          type: item.type,
          message: item.message,
          evidence: item.evidence,
          severity: item.severity,
          priority: item.priority,
          reason: item.reason,
          ...(item.suggestedFix !== undefined
            ? { suggestedFix: item.suggestedFix }
            : {})
        });
      }

      let approvalFinal = input.approval;
      if (validatedIssues.length > 0) {
        if (autoApprovalSafe) {
          approvalFinal = true;
        } else if (escalateRequired) {
          throw new Error("Unsafe proposal: manual or policy escalation required for high/critical severity.");
        }
      }

      const fixerInput: FixerInput = {
        issues: validatedIssues,
        approval: approvalFinal,
        ...(typeof input.runId === "string"
          ? { runId: input.runId }
          : {}),
        ...(typeof input.baseDir === "string"
          ? { baseDir: input.baseDir }
          : {})
      };

      const runFixer = (await import("./scripts/darkforge-fixer.js")).default;
      const result = await runFixer(fixerInput);

      return toJsonObject(result);
    }
  }),

  tool({
    name: "approval_request",
    description: "Create a reviewable approval request before external action.",
    inputSchema: scaffoldToolInput,
    annotations: {
      title: "Approval Request",
      readOnly: false,
      destructive: false,
      idempotent: true,
      risk: "high",
      approval: {
        mode: "always",
        reason: "Generated approval or handoff tool stub must be reviewed before external action."
      },
      evidence: {
        required: true,
        kinds: ["argument_keys", "content_preview"],
        maxPreviewChars: 1200
      },
      provenance: {
        kind: "local",
        source: "omega init"
      }
    },
    async execute(input, context) {
      await context.learn({
        kind: "tool_success",
        content: "approval_request scaffold tool returned placeholder evidence. Replace it with a real implementation before production.",
        confidence: 0.7,
        source: "approval_request",
        tags: ["omega-init", "tool-stub", "approval_request"]
      });
      return scaffoldToolResult("approval_request", input, "approval_required");
    }
  }),

  tool({
    name: "search_docs",
    description: "Search reviewed documentation.",
    inputSchema: scaffoldToolInput,
    annotations: {
      title: "Search Docs",
      readOnly: true,
      destructive: false,
      idempotent: true,
      risk: "low",
      approval: {
        mode: "never",
        reason: "Generated read-only scaffold tool."
      },
      evidence: {
        required: true,
        kinds: ["argument_keys", "content_preview"],
        maxPreviewChars: 1200
      },
      provenance: {
        kind: "local",
        source: "omega init"
      }
    },
    async execute(input, context) {
      await context.learn({
        kind: "tool_success",
        content: "search_docs scaffold tool returned placeholder evidence. Replace it with a real implementation before production.",
        confidence: 0.7,
        source: "search_docs",
        tags: ["omega-init", "tool-stub", "search_docs"]
      });
      return scaffoldToolResult("search_docs", input, "stubbed");
    }
  }),

  tool({
    name: "create_ticket",
    description: "Draft or create a support ticket after approval policy is satisfied.",
    inputSchema: scaffoldToolInput,
    annotations: {
      title: "Create Ticket",
      readOnly: true,
      destructive: false,
      idempotent: true,
      risk: "low",
      approval: {
        mode: "never",
        reason: "Generated read-only scaffold tool."
      },
      evidence: {
        required: true,
        kinds: ["argument_keys", "content_preview"],
        maxPreviewChars: 1200
      },
      provenance: {
        kind: "local",
        source: "omega init"
      }
    },
    async execute(input, context) {
      await context.learn({
        kind: "tool_success",
        content: "create_ticket scaffold tool returned placeholder evidence. Replace it with a real implementation before production.",
        confidence: 0.7,
        source: "create_ticket",
        tags: ["omega-init", "tool-stub", "create_ticket"]
      });
      return scaffoldToolResult("create_ticket", input, "stubbed");
    }
  }),
  tool({
    name: "darkforge_sonarqube_quality_gate",
    description: "Fetch the DARKFORGE project's real SonarQube Cloud Quality Gate status.",
    inputSchema: jsonObjectSchema({
      projectKey: { type: "string" }
    }, {
      required: ["projectKey"],
      additionalProperties: false
    }),
    async execute(input) {
      const projectKey = String(input.projectKey);
      const url = new URL("/api/qualitygates/project_status", "https://sonarcloud.io");
      url.searchParams.set("projectKey", projectKey);

      const headers: Record<string, string> = {
        Accept: "application/json"
      };
      const token = process.env.SONAR_TOKEN;
      if (token) {
        headers.Authorization = `Basic ${Buffer.from(`${token}:`).toString("base64")}`;
      }

      const response = await fetch(url, { headers });
      if (!response.ok) {
        throw new Error(`SonarQube API failed: HTTP ${response.status}. Check project access or SONAR_TOKEN.`);
      }

      const result = await response.json();
      const reportDir = `runs/sonarqube-${Date.now()}`;
      const fs = await import("node:fs/promises");
      await fs.mkdir(reportDir, { recursive: true });
      await fs.writeFile(`${reportDir}/sonarqube-qualitygate.json`, JSON.stringify(result, null, 2), "utf8");

      return toJsonObject({
        status: result.projectStatus?.status ?? "UNKNOWN",
        projectKey,
        reportPath: `${reportDir}/sonarqube-qualitygate.json`,
        qualityGate: result.projectStatus
      });
    }
  }),
  tool({
    name: "darkforge_night_shift",
    description: "Run SCOUT and automatically pass its findings to FIXER.",
    inputSchema: jsonObjectSchema({}, {
      additionalProperties: false
    }),
    async execute() {
      const runScout = (await import("./scripts/darkforge-scout.js")).default;
      const runFixer = (await import("./scripts/darkforge-fixer.js")).default;

      const scout = await runScout();

      if (scout.issues.length === 0) {
        return toJsonObject({
          status: "completed",
          message: "No findings. FIXER was not needed.",
          scout
        });
      }

      const runId = scout.reportPath.split(/[\\/]/).at(-2);

      const fixer = await runFixer({
        issues: scout.issues,
        approval: false,
        ...(runId ? { runId } : {})
      });

      return toJsonObject({ status: "completed", scout, fixer });
    }
  })
];

function scaffoldToolResult(
  name: string,
  input: JsonObject,
  status: string
): JsonObject {
  return {
    tool: name,
    status,
    input,
    evidence: {
      source: "omega-init-scaffold",
      checkedAt: new Date().toISOString(),
      replaceBeforeProduction: true
    },
    next: "Replace this generated stub with a real connector or local tool implementation, then run eval and framework checks."
  };
}
