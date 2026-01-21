export type FolderMinimised = {
  id: string;
  name: string;
  iconName: string;
};

export function isFolder(folder: Record<string, unknown>): folder is FolderMinimised {
  if (folder.id === undefined || typeof folder.id !== "string") {
    return false;
  }

  return folder.name !== undefined && typeof folder.name === "string";
}
