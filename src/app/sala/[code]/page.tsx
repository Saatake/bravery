import { Suspense } from "react";
import { SessionRoomPage } from "@/views/session-room";

interface RoomRouteProps {
  params: Promise<{ code: string }>;
  searchParams: Promise<{ nome?: string }>;
}

async function RoomContent({ params, searchParams }: RoomRouteProps) {
  const { code } = await params;
  const { nome } = await searchParams;
  return <SessionRoomPage code={code} initialName={nome} />;
}

export default function RoomRoutePage(props: RoomRouteProps) {
  return (
    <Suspense fallback={null}>
      <RoomContent {...props} />
    </Suspense>
  );
}
