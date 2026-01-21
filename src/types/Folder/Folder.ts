import type { EditorFields } from "src/types/EditorFields";
import type { FolderMinimised } from "src/types/Folder/FolderMinimised";

export type Folder = FolderMinimised &
  EditorFields & {
    externalId: string | null;
    description: string | null;
  };
