import Workspace from "@/components/workspace";
export const dynamic = "force-dynamic";
export default function Home() {
  return (
    <Workspace
      liveEnabled={Boolean(
        process.env.OPENAI_API_KEY &&
        process.env.ENABLE_LIVE_AI === "true" &&
        process.env.AI_ACCESS_TOKEN,
      )}
    />
  );
}
