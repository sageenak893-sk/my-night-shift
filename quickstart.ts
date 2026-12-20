import {
  createProviderFromModel,
  OmegaRuntime,
  ProviderRegistry,
  SkillRegistry,
  ToolRegistry,
  type AgentSpec
} from "@future-agi/omega-core";

import agentJson from "./omega.agent.json" with { type: "json" };
import { scaffoldTools } from "./tools.js";
import { scaffoldSkills } from "./skills.js";

if (!process.env.GROQ_API_KEY) {
  throw new Error("GROQ_API_KEY is missing.");
}

const agent = agentJson as AgentSpec;

const providers = new ProviderRegistry().register(
  createProviderFromModel("groq:openai/gpt-oss-120b")
);

const tools = new ToolRegistry();
for (const tool of scaffoldTools) tools.register(tool);

const skills = new SkillRegistry();
for (const skill of scaffoldSkills) skills.register(skill);

const runtime = new OmegaRuntime({ providers, tools, skills });

const output = await runtime.run(agent, {
  input: "Run darkforge_night_shift to execute the complete autonomous DARKFORGE cycle.",
  sessionId: "init-session",
  userId: "local-user",
  workspaceId: "local-workspace"
});

console.log(output.content);
console.error("DARKFORGE Groq runtime finished.");
