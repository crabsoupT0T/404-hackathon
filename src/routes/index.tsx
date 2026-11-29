import { createFileRoute } from "@tanstack/react-router";
import { Receiver } from "@/components/receiver";

export const Route = createFileRoute("/")({
  component: Home,
});

function Home() {
  return <Receiver mode="home" />;
}
