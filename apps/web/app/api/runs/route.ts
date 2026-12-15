import { NextResponse } from "next/server";
import { isAdminSession } from "@/lib/agents/require-session";
import { getAgentSettings } from "@plugins/agents/registry/settings";
import { listRuns } from "@/lib/runs/workflow-db";

export async function GET() {
    if (!(await isAdminSession())) {
        return NextResponse.json({ error: "Admins only." }, { status: 403 });
    }

    const agents = getAgentSettings().agents.filter((agent) => agent.workflowDbEnv);

    const results = await Promise.all(
        agents.map(async (agent) => {
            try {
                return { agentId: agent.id, agentName: agent.name, runs: await listRuns(agent) };
            } catch (error) {
                console.error(`[runs] ${agent.id} failed:`, error);
                return { agentId: agent.id, agentName: agent.name, runs: [], error: "Could not read runs." };
            }
        }),
    );

    return NextResponse.json(results);
}