import { type FolderMinimised, isFolder } from "src/types/Folder/FolderMinimised";

export type FolderStructure = FolderMinimised & {
  parentId: string | null;
};

export function isFolderStructure(folderStructure: Record<string, unknown>): folderStructure is FolderStructure {
  const folder = { ...folderStructure };
  if (!isFolder(folder)) {
    return false;
  }

  return (
    folderStructure.parentId !== undefined &&
    (typeof folderStructure.parentId === "string" || folderStructure.parentId === null)
  );
}
