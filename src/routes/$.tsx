import { createFileRoute, notFound } from "@tanstack/react-router";
import { Receiver } from "@/components/receiver";

export const Route = createFileRoute("/$")({
  loader: () => {
    throw notFound();
  },
  notFoundComponent: Lost,
});

function Lost() {
  return <Receiver mode="lost" />;
}
