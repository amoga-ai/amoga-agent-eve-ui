import { NextResponse } from "next/server";
import { listChatsPageByUser } from "@core/storage/db/queries";
import { getServerViewer } from "@core/auth/session";
import { getSetupStatus } from "@core/auth/setup";

export async function GET() {
  const setupStatus = await getSetupStatus();
  const viewer = await getServerViewer(setupStatus);
  const initialChatsPage =
    viewer && setupStatus.appReady && setupStatus.storageMode === "database"
      ? await listChatsPageByUser(viewer.id)
      : { items: [], nextCursor: null };

  return NextResponse.json({
    chats: initialChatsPage.items,
    nextCursor: initialChatsPage.nextCursor,
    setupStatus,
    viewer,
  });
}
